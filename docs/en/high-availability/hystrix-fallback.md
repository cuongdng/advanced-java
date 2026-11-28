# Fallback Degradation Mechanism Based on Local Cache

Hystrix triggers the fallback degradation mechanism whenever any of the following four situations occur:

- The circuit breaker is in the `OPEN` state.
- The resource pool is full (thread pool + queue / semaphore).
- Calling an API or accessing any external dependency—such as MySQL, Redis, ZooKeeper, Kafka, etc.—throws any exception.
- Accessing an external dependency takes too long and throws a `TimeoutException`.

## Two Classic Fallback Strategies

- **In-Memory Data**<br>
  Inside your fallback logic, you can maintain an Ehcache instance in memory as a pure in-memory, LRU-evicted cache holding recent data. If an external dependency fails, the fallback tries reading directly from Ehcache.

- **Default Value**<br>
  Alternatively, the fallback logic can simply return a sensible default value.

In `HystrixCommand`, you implement fallback logic by overriding `getFallback()`; in `HystrixObservableCommand`, you override `resumeWithFallback()`.

Let's walk through a simple example to see how fallback degradation works in practice.

Suppose we have a **scenario** like this: we have product data containing a `brandId`. Normally, after fetching the product data, we call the Brand Service API with `brandId` to fetch the latest `brandName`.

If the Brand Service API goes down, we can try grabbing slightly stale data from local JVM memory to get by in the meantime.

## Step 1: Fetch Data from Local Cache

The code for fetching a brand name from local cache looks roughly like this:

```java
/**
 * Local cache for brand names
 *
 */
public class BrandCache {

    private static Map<Long, String> brandMap = new HashMap<>();

    static {
        brandMap.put(1L, "Nike");
    }

    /**
     * Get brandName by brandId
     *
     * @param brandId brand ID
     * @return brand name
     */
    public static String getBrandName(Long brandId) {
        return brandMap.get(brandId);
    }
```

## Step 2: Implement GetBrandNameCommand

In `GetBrandNameCommand`, the normal logic inside `run()` would call the Brand Service API to get the brand name; if the call fails and throws an error, Hystrix invokes the fallback mechanism.

Here, let's **simulate an API failure** by throwing an exception directly.

Inside `getFallback()`, we put our **degradation logic**: reading the **brand name** straight from our local cache.

```java
/**
 * Command for fetching brand name
 *
 */
public class GetBrandNameCommand extends HystrixCommand<String> {

    private Long brandId;

    public GetBrandNameCommand(Long brandId) {
        super(Setter.withGroupKey(HystrixCommandGroupKey.Factory.asKey("BrandService"))
                .andCommandKey(HystrixCommandKey.Factory.asKey("GetBrandNameCommand"))
                .andCommandPropertiesDefaults(HystrixCommandProperties.Setter()
                        // Set max concurrent requests allowed for fallback execution
                        .withFallbackIsolationSemaphoreMaxConcurrentRequests(15)));
        this.brandId = brandId;
    }

    @Override
    protected String run() throws Exception {
        // Normal logic here would call the Brand Service API to fetch the name
        // If that call fails with an error, Hystrix triggers fallback degradation

        // Here we simulate a call failure by throwing an exception directly
        throw new Exception();
    }

    @Override
    protected String getFallback() {
        return BrandCache.getBrandName(brandId);
    }
}
```

`FallbackIsolationSemaphoreMaxConcurrentRequests` sets the maximum concurrency allowed for fallback execution. Its default value is 10, enforced via a semaphore rate limiter. If concurrent fallback calls exceed this limit, Hystrix rejects them directly.

## Step 3: CacheController Calls the Command

In `CacheController`, we extract `brandId` from `productInfo`, create a `GetBrandNameCommand`, and execute it to fetch `brandName`. Because `run()` throws an exception directly, execution fails and Hystrix invokes `getFallback()` to execute the degradation logic.

```java
@Controller
public class CacheController {

    @RequestMapping("/getProductInfo")
    @ResponseBody
    public String getProductInfo(Long productId) {
        HystrixCommand<ProductInfo> getProductInfoCommand = new GetProductInfoCommand(productId);

        ProductInfo productInfo = getProductInfoCommand.execute();
        Long brandId = productInfo.getBrandId();

        HystrixCommand<String> getBrandNameCommand = new GetBrandNameCommand(brandId);

        // Execution throws an exception and triggers fallback degradation
        String brandName = getBrandNameCommand.execute();
        productInfo.setBrandName(brandName);

        System.out.println(productInfo);
        return "success";
    }
}
```

And that wraps up our walkthrough of fallback degradation logic.
