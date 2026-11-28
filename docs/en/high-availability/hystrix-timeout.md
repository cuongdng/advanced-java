# Protecting Service API Calls Against Timeouts Using the Timeout Mechanism

Generally speaking, one of the most common problems when calling dependent service APIs is **timeouts**. In complex distributed systems, timeouts are a leading cause of instability and jitter. When large numbers of timeouts happen, thread resources get hung, causing throughput to plummet and services to crash.

You end up calling all sorts of dependent services—and especially at big companies, you don't even know the person who wrote a service, let alone their engineering level or how reliable their code is.

As Peter Steiner famously put it, "[On the Internet, nobody knows you're a dog](https://en.wikipedia.org/wiki/On_the_Internet,_nobody_knows_you%27re_a_dog)"—meaning on the other end of the wire, you have no idea who (or what) is sitting behind that service.

![220px-Internet_dog.jpg](../../high-availability/images/220px-Internet_dog.jpg)

In massive distributed systems—especially in large organizations with dozens of teams collaborating—you might not even know who owns a service; for all you know, the person who built it was an intern. The latency of a dependency's endpoint can be wildly unpredictable: 2 ms one moment, 200 ms the next, or even 2 seconds.

If you don't enforce timeout controls on your calls to dependent service APIs to protect your own service, some flaky, poorly performing dependency can easily drag your entire service down with it. Tons of slow calls will tie up tons of threads. Even if you already have resource isolation, the threads in that pool will still stay hung longer than necessary—whereas with timeout control, there's no reason to let them hang indefinitely.

## TimeoutMilliseconds

In Hystrix, you can manually configure a timeout duration. If a command runs longer than that threshold, Hystrix marks the command as timed out and immediately invokes the fallback degradation logic.

The default value of `TimeoutMilliseconds` is `1000` (i.e., 1000 ms).

```java
HystrixCommandProperties.Setter()
    .withExecutionTimeoutInMilliseconds(int)
```

## TimeoutEnabled

This parameter controls whether the timeout mechanism is enabled. Its default value is `true`.

```java
HystrixCommandProperties.Setter()
    .withExecutionTimeoutEnabled(boolean)
```

## Hands-On Demo

In our command, we set the timeout to 500 ms, and inside `run()` we sleep for 1 second. When a request comes in, it immediately sleeps for 1 second, triggering a timeout and executing the fallback logic.

```java
public class GetProductInfoCommand extends HystrixCommand<ProductInfo> {

    private Long productId;

    private static final HystrixCommandKey KEY = HystrixCommandKey.Factory.asKey("GetProductInfoCommand");

    public GetProductInfoCommand(Long productId) {
        super(Setter.withGroupKey(HystrixCommandGroupKey.Factory.asKey("ProductInfoService"))
                .andCommandKey(KEY)
                .andThreadPoolPropertiesDefaults(HystrixThreadPoolProperties.Setter()
                        .withCoreSize(8)
                        .withMaxQueueSize(10)
                        .withQueueSizeRejectionThreshold(8))
                .andCommandPropertiesDefaults(HystrixCommandProperties.Setter()
                        .withCircuitBreakerEnabled(true)
                        .withCircuitBreakerRequestVolumeThreshold(20)
                        .withCircuitBreakerErrorThresholdPercentage(40)
                        .withCircuitBreakerSleepWindowInMilliseconds(3000)
                        // Enable timeout control, default is true
                        .withExecutionTimeoutEnabled(true)
                        // Set timeout duration in ms, default is 1000(ms)
                        .withExecutionTimeoutInMilliseconds(500)
                        .withFallbackIsolationSemaphoreMaxConcurrentRequests(30)));
        this.productId = productId;
    }

    @Override
    protected ProductInfo run() throws Exception {
        System.out.println("Calling API to query product data, productId=" + productId);

        // Sleep for 1s
        TimeUtils.sleep(1);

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

In our test class, we simply fire off a request:

```java
@SpringBootTest
@RunWith(SpringRunner.class)
public class TimeoutTest {

    @Test
    public void testTimeout() {
        HttpClientUtils.sendGetRequest("http://localhost:8080/getProductInfo?productId=1");
    }
}
```

In the output, we can see the degraded product information printed out:

```c
ProductInfo(id=null, name=Degraded Product, price=null, pictureList=null, specification=null, service=null, color=null, size=null, shopId=null, modifiedTime=null, cityId=null, cityName=null, brandId=null, brandName=null)
{"id": 1, "name": "iPhone 7", "price": 5599, "pictureList":"a.jpg,b.jpg", "specification": "iPhone 7 specs", "service": "iPhone 7 after-sales service", "color": "Red,White,Black", "size": "5.5", "shopId": 1, "modifiedTime": "2017-01-01 12:00:00", "cityId": 1, "brandId": 1}
```
