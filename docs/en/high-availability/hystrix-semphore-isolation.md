# Resource Isolation Based on Hystrix Semaphore Mechanism

One of the core capabilities inside Hystrix is **resource isolation**. The central problem it solves is isolating calls to different dependent services into their own separate resource pools. This prevents high latency or failure in one dependent service's API from consuming all thread resources on calls to that single service. Once all thread resources of a service are exhausted, the service itself can crash, and that failure can cascade further upstream.

Hystrix offers two main techniques for resource isolation:

- Thread Pool
- Semaphore

By default, Hystrix uses Thread Pool mode.

We already covered thread pool isolation; in this section, let's talk about using the semaphore mechanism for resource isolation, the differences between the two techniques, and when to use each.

## Semaphore Mechanism

Semaphore-based resource isolation acts purely like a gatekeeper switch. For example, if the semaphore limit for Service A is set to 10, it means at most 10 Tomcat threads are allowed to access Service A simultaneously; any additional requests are rejected immediately, achieving both resource isolation and rate-limiting protection.

![hystrix-semphore](../../high-availability/images/hystrix-semphore.png)

## Differences Between Thread Pools and Semaphores

Thread pool isolation does not directly manage the threads of a web container like Tomcat. Strictly speaking, Hystrix thread pool isolation controls the execution triggered by Tomcat threads. Once the Hystrix thread pool is full, it ensures that Tomcat threads won't hang due to latency or failure in a dependent service's API—the rest of the Tomcat threads won't get blocked, can return fast, and can keep serving other work.

With thread pool isolation, Hystrix uses its own dedicated threads to execute the downstream call; with semaphore isolation, the Tomcat request thread itself directly invokes the dependent service. The semaphore is just a checkpoint: however many permits the semaphore has, that's how many Tomcat threads are allowed through to execute.

![hystrix-semphore-thread-pool](../../high-availability/images/hystrix-semphore-thread-pool.png)

**Use Cases**:

- **Thread Pool Isolation** fits the vast majority of scenarios—such as network calls to external dependent services—and whenever you need timeout control over calls (catching timeout exceptions).
- **Semaphore Isolation** fits scenarios where the call is not going out to an external dependency, but rather executing some complex internal business logic in-process without any network I/O. In that case, simple semaphore-based concurrency limiting is all you need, since you don't need to handle network timeout issues.

## Simple Semaphore Demo

In real business scenarios, where does a semaphore make the most sense?

For instance, a Cache Service often keeps a small amount of ultra-hot data directly in local JVM memory.

Take this example: after fetching product data, we often need to look up the product's geographic region, province, city, seller, etc., which might just live in an in-memory `Map` locally. For logic that accesses local memory directly like this, semaphore isolation is a great fit.

The advantages are clear: no thread pool to manage, no timeout handling to worry about, and no thread context switching overhead. Consequently, semaphore isolation offers higher performance.

Suppose we have a local cache where we look up `cityName` by `cityId`:

```java
public class LocationCache {
    private static Map<Long, String> cityMap = new HashMap<>();

    static {
        cityMap.put(1L, "Beijing");
    }

    /**
     * Get cityName by cityId
     *
     * @param cityId city ID
     * @return city name
     */
    public static String getCityName(Long cityId) {
        return cityMap.get(cityId);
    }
}
```

Write a `GetCityNameCommand` and set its isolation strategy to **Semaphore**. Inside `run()`, fetch from the local cache. Our goal is to apply resource isolation to the local-cache lookup code.

```java
public class GetCityNameCommand extends HystrixCommand<String> {

    private Long cityId;

    public GetCityNameCommand(Long cityId) {
        // Configure semaphore isolation strategy
        super(Setter.withGroupKey(HystrixCommandGroupKey.Factory.asKey("GetCityNameGroup"))
                .andCommandPropertiesDefaults(HystrixCommandProperties.Setter()
                        .withExecutionIsolationStrategy(HystrixCommandProperties.ExecutionIsolationStrategy.SEMAPHORE)));

        this.cityId = cityId;
    }

    @Override
    protected String run() {
        // Code to be isolated with a semaphore
        return LocationCache.getCityName(cityId);
    }
}
```

At the controller/API layer, create `GetCityNameCommand`, pass in `cityId`, and call `execute()`. That way, the code accessing the in-memory `cityName` cache is isolated via the semaphore.

```java
@RequestMapping("/getProductInfo")
@ResponseBody
public String getProductInfo(Long productId) {
    HystrixCommand<ProductInfo> getProductInfoCommand = new GetProductInfoCommand(productId);

    // Execute command to fetch the latest product data
    ProductInfo productInfo = getProductInfoCommand.execute();

    Long cityId = productInfo.getCityId();

    GetCityNameCommand getCityNameCommand = new GetCityNameCommand(cityId);
    // Code accessing local memory (cityName) will be resource-isolated by the semaphore
    String cityName = getCityNameCommand.execute();

    productInfo.setCityName(cityName);

    System.out.println(productInfo);
    return "success";
}
```
