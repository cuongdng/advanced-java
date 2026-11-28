# Deep Dive into Hystrix Thread Pool Isolation and Endpoint Rate Limiting

Earlier we covered Hystrix's Request Cache, graceful fallback degradation, and fast circuit breaking. In this section, let's take a closer look at Hystrix thread pool isolation and endpoint rate limiting.

![hystrix-process](../../high-availability/images/hystrix-process.png)

By checking whether the thread pool or semaphore is full, Hystrix immediately rejects any request exceeding capacity and sends it to the fallback—thereby achieving rate limiting.

Rate limiting restricts the traffic volume hitting backend services—for example, capping access to MySQL, Redis, ZooKeeper, or other backend middleware—so that excessive traffic surges don't crush your backend systems.

## Design of Thread Pool Isolation

Hystrix applies the **Bulkhead Partition** pattern to isolate external dependencies into separate resource pools, preventing a failure in any external dependency from crashing the current service.

**Bulkhead Partition** comes from ship design: dividing a ship's hull into multiple watertight compartments so that if a few compartments are breached and flood, water cannot flow between them. The ship retains enough buoyancy and stability to avoid sinking immediately.

![bulkhead-partition](../../high-availability/images/bulkhead-partition.jpg)

Hystrix assigns a dedicated thread pool to each external dependency. That way, if calls to one dependency suffer severe latency, at worst only that dependency's own thread pool gets exhausted—other dependency calls remain completely unaffected.

## Scenarios Where Hystrix Thread Pool Isolation Shines

- Every service calls dozens of backend dependent services, which are typically built and maintained by many different teams.
- Each backend dependent service provides its own client library (for instance, a Thrift-based service provides a Thrift client dependency).
- Client libraries can change at any time.
- Client libraries can introduce new network call logic at any time.
- Client libraries may embed internal behaviors like automatic retries, data parsing, in-memory caching, etc.
- To the caller, a client library is usually a black box—its implementation details, network behavior, and default configs are hidden.
- In real production environments, callers are frequently caught off guard when a client library silently changes behavior.
- Even if the client library doesn't change, the dependent service itself may change its behavior.
- Some client libraries pull in transitive dependencies that might even be misconfigured.
- Most network requests are synchronous calls.
- Failures and latency can happen inside the client library code itself, not just over the network wire.

Put simply, you have to assume every client library is untrustworthy and could change under your feet at any moment—so you enforce strict isolation to guarantee that no dependency failure can take down your service.

## Advantages of the Thread Pool Mechanism

- Any dependent service is isolated inside its own thread pool; even if its pool fills up completely, it cannot affect any other service calls.
- Services can onboard a new dependency anytime, knowing that even if the new dependency misbehaves, it won't jeopardize any existing calls.
- When a broken dependency recovers, you can simply clear/reset its thread pool to restore calls instantaneously—whereas recovering an exhausted Tomcat thread pool is far messier.
- If a client library is misconfigured, the thread pool's health metrics (counts of successes, failures, rejections, timeouts) are reported continuously in real time, and you can hot-reload dependency call settings without restarting the service.
- Because thread pools are asynchronous by nature, you can build an async execution layer on top of synchronous calls.

In short, the biggest win is resource isolation: making sure no single dependency failure can drag down the current service.

## Disadvantages of the Thread Pool Mechanism

- The biggest downside of thread pools is the extra CPU overhead.<br>
  Beyond Tomcat's own request threads, Hystrix has to manage its own thread pools.

- Every command runs on a separate thread, incurring queuing, scheduling, and thread context-switching costs.
- Hystrix's own team benchmarked the overhead of multi-threaded async execution versus synchronous execution (Netflix's API tier runs 1 billion Hystrix calls per day, with 40+ thread pools per service instance and ~10 threads per pool). They found that Hystrix added roughly 3 ms of latency—and at most under 10 ms—which is well worth the massive gains in availability and stability.

We can also use Hystrix's semaphore mechanism to cap concurrent access to a dependent service rather than limiting via thread pool and queue sizes.

Semaphores can handle rate limiting and peak shaving, **but** they cannot enforce timeouts or isolate slow calls.

When `execution.isolation.strategy` is set to `SEMAPHORE`, Hystrix replaces thread pools with semaphores to limit concurrency to the dependency. If the underlying network call blocks due to severe latency under semaphore mode, it cannot time out and will block until it finishes. Once concurrent requests exceed the semaphore limit, rate limiting kicks in immediately.

## Endpoint Rate Limiting Demo

Suppose we configure a thread pool of size 8 and a wait queue of size 10, with a generous timeout of 20 seconds.

Inside the command, we hardcode a `sleep`—say, sleeping for 3 seconds.

- `withCoreSize`: Sets the thread pool size.
- `withMaxQueueSize`: Sets the max wait queue capacity.
- `withQueueSizeRejectionThreshold`: Works alongside `withMaxQueueSize`; the effective queue size is the smaller of the two values.

If you only configure the thread pool size without configuring these two queue parameters, the wait queue is disabled by default.

```java
public class GetProductInfoCommand extends HystrixCommand<ProductInfo> {

    private Long productId;

    private static final HystrixCommandKey KEY = HystrixCommandKey.Factory.asKey("GetProductInfoCommand");

    public GetProductInfoCommand(Long productId) {
        super(Setter.withGroupKey(HystrixCommandGroupKey.Factory.asKey("ProductInfoService"))
                .andCommandKey(KEY)
                // Thread pool configuration
                .andThreadPoolPropertiesDefaults(HystrixThreadPoolProperties.Setter()
                        // Set thread pool size to 8
                        .withCoreSize(8)
                        // Set wait queue size to 10
                        .withMaxQueueSize(10)
                        .withQueueSizeRejectionThreshold(12))
                .andCommandPropertiesDefaults(HystrixCommandProperties.Setter()
                        .withCircuitBreakerEnabled(true)
                        .withCircuitBreakerRequestVolumeThreshold(20)
                        .withCircuitBreakerErrorThresholdPercentage(40)
                        .withCircuitBreakerSleepWindowInMilliseconds(3000)
                        // Set timeout duration
                        .withExecutionTimeoutInMilliseconds(20000)
                        // Set max concurrent requests for fallback
                        .withFallbackIsolationSemaphoreMaxConcurrentRequests(30)));
        this.productId = productId;
    }

    @Override
    protected ProductInfo run() throws Exception {
        System.out.println("Calling API to query product data, productId=" + productId);

        if (productId == -1L) {
            throw new Exception();
        }

        // Requests hang here for 3 seconds
        if (productId == -2L) {
            TimeUtils.sleep(3);
        }

        String url = "http://localhost:8081/getProductInfo?productId=" + productId;
        String response = HttpClientUtils.sendGetRequest(url);
        System.out.println(response);
        return JSONObject.parseObject(response, ProductInfo.class);
    }

    @Override
    protected ProductInfo getFallback() {
        ProductInfo productInfo = new ProductInfo();
        productInfo.setName("Degraded Product");
        return productInfo;
    }
}
```

We simulate 25 concurrent requests. The first 8 requests occupy the 8 threads and hang for 3 seconds; the next 10 requests enter the wait queue to wait for those threads to finish; and the last 7 requests are rejected immediately and routed to fallback degradation.

```java
@SpringBootTest
@RunWith(SpringRunner.class)
public class RejectTest {

    @Test
    public void testReject() {
        for (int i = 0; i < 25; ++i) {
            new Thread(() -> HttpClientUtils.sendGetRequest("http://localhost:8080/getProductInfo?productId=-2")).start();
        }
        // Prevent the main thread from exiting early
        TimeUtils.sleep(50);
    }
}
```

Looking at the output, we can clearly see 7 degraded product responses printed—the exact requests rejected for exceeding `thread pool (8) + queue (10)`:

```c
ProductInfo(id=null, name=Degraded Product, price=null, pictureList=null, specification=null, service=null, color=null, size=null, shopId=null, modifiedTime=null, cityId=null, cityName=null, brandId=null, brandName=null)
ProductInfo(id=null, name=Degraded Product, price=null, pictureList=null, specification=null, service=null, color=null, size=null, shopId=null, modifiedTime=null, cityId=null, cityName=null, brandId=null, brandName=null)
ProductInfo(id=null, name=Degraded Product, price=null, pictureList=null, specification=null, service=null, color=null, size=null, shopId=null, modifiedTime=null, cityId=null, cityName=null, brandId=null, brandName=null)
ProductInfo(id=null, name=Degraded Product, price=null, pictureList=null, specification=null, service=null, color=null, size=null, shopId=null, modifiedTime=null, cityId=null, cityName=null, brandId=null, brandName=null)
ProductInfo(id=null, name=Degraded Product, price=null, pictureList=null, specification=null, service=null, color=null, size=null, shopId=null, modifiedTime=null, cityId=null, cityName=null, brandId=null, brandName=null)
ProductInfo(id=null, name=Degraded Product, price=null, pictureList=null, specification=null, service=null, color=null, size=null, shopId=null, modifiedTime=null, cityId=null, cityName=null, brandId=null, brandName=null)
Calling API to query product data, productId=-2
Calling API to query product data, productId=-2
Calling API to query product data, productId=-2
Calling API to query product data, productId=-2
Calling API to query product data, productId=-2
Calling API to query product data, productId=-2
Calling API to query product data, productId=-2
Calling API to query product data, productId=-2
ProductInfo(id=null, name=Degraded Product, price=null, pictureList=null, specification=null, service=null, color=null, size=null, shopId=null, modifiedTime=null, cityId=null, cityName=null, brandId=null, brandName=null)
{"id": -2, "name": "iPhone 7", "price": 5599, "pictureList":"a.jpg,b.jpg", "specification": "iPhone 7 specs", "service": "iPhone 7 after-sales service", "color": "Red,White,Black", "size": "5.5", "shopId": 1, "modifiedTime": "2017-01-01 12:00:00", "cityId": 1, "brandId": 1}
// Normal product info follows for the remaining requests, omitted here
// ...
```
