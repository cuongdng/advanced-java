# Optimizing Batch Product Data Query Endpoints with Request Cache

Step 3 of Hystrix's 8-step command execution flow is checking whether a cached result exists in the Request Cache.

First, let's introduce a concept called `Request Context`. Normally, in a web application using Hystrix, we configure a servlet filter to initialize a request context for every incoming HTTP request. In other words, one HTTP request equals one `Request Context`. Within that single request context, our code may execute tons of logic and call multiple dependent services—some of which might even be called several times.

If multiple commands execute within the same request context with the same parameters against the same endpoint—meaning their results can be assumed to be identical—we can cache the result of the first command execution in memory, so that all subsequent calls to that dependency within the same request context simply read the cached result from memory.

The benefit is clear: we avoid executing the exact same command repeatedly within a single request context, **eliminating redundant network requests and improving overall request latency**.

For example, suppose within one request context we query data for `productId = 1`. The first time, it misses the cache, calls the Product Service to fetch the latest data, returns it, and caches it in memory. Any subsequent request for `productId = 1` within that same request context grabs it straight from the cache.

![hystrix-request-cache](../../high-availability/images/hystrix-request-cache.png)

Both `HystrixCommand` and `HystrixObservableCommand` allow you to specify a cache key. Hystrix will then automatically cache the result, and subsequent calls with the same key inside the same request context will hit that cache directly.

Below, let's walk through a concrete **business scenario** to see how Request Cache works in practice. Of course, the code below is just a basic demo.

Suppose we are building a **batch product query** endpoint where we use `HystrixCommand` to fetch data for multiple product IDs at once. Now here's a catch: if Nginx's local cache expires and it sends a batch request to refresh the cache, the `productIds` passed in might not be deduplicated—for instance, `productIds=1,1,1,2,2`. With our previous logic, we would end up querying `productId=1` three times and `productId=2` twice!

We can optimize this batch query endpoint using Request Cache: one HTTP request equals one `Request Context`, so each distinct product is queried only once, and all duplicates hit the Request Cache.

## Implement and Register the Hystrix Request Context Filter

Define a `HystrixRequestContextFilter` class implementing `Filter`:

```java
/**
 * Hystrix Request Context Filter
 */
public class HystrixRequestContextFilter implements Filter {

    @Override
    public void init(FilterConfig filterConfig) throws ServletException {

    }

    @Override
    public void doFilter(ServletRequest servletRequest, ServletResponse servletResponse, FilterChain filterChain) {
        HystrixRequestContext context = HystrixRequestContext.initializeContext();
        try {
            filterChain.doFilter(servletRequest, servletResponse);
        } catch (IOException | ServletException e) {
            e.printStackTrace();
        } finally {
            context.shutdown();
        }
    }

    @Override
    public void destroy() {

    }
}
```

Then register this filter bean in your Spring Boot Application:

```java
@SpringBootApplication
public class EshopApplication {

    public static void main(String[] args) {
        SpringApplication.run(EshopApplication.class, args);
    }

    @Bean
    public FilterRegistrationBean filterRegistrationBean() {
        FilterRegistrationBean filterRegistrationBean = new FilterRegistrationBean(new HystrixRequestContextFilter());
        filterRegistrationBean.addUrlPatterns("/*");
        return filterRegistrationBean;
    }
}
```

## Override `getCacheKey()` in the Command

In `GetProductInfoCommand`, override `getCacheKey()`. That way, each command execution result is stored in the Hystrix Request Context, and any subsequent request for the same `productId` reads directly from the cache without calling `run()` again.

```java
public class GetProductInfoCommand extends HystrixCommand<ProductInfo> {

    private Long productId;

    private static final HystrixCommandKey KEY = HystrixCommandKey.Factory.asKey("GetProductInfoCommand");

    public GetProductInfoCommand(Long productId) {
        super(Setter.withGroupKey(HystrixCommandGroupKey.Factory.asKey("ProductInfoService"))
                .andCommandKey(KEY));
        this.productId = productId;
    }

    @Override
    protected ProductInfo run() {
        String url = "http://localhost:8081/getProductInfo?productId=" + productId;
        String response = HttpClientUtils.sendGetRequest(url);
        System.out.println("Calling API to query product data, productId=" + productId);
        return JSONObject.parseObject(response, ProductInfo.class);
    }

    /**
     * Each execution result is stored in the bound Hystrix Request Context
     *
     * @return cacheKey
     */
    @Override
    public String getCacheKey() {
        return "product_info_" + productId;
    }

    /**
     * Clear the cache for a specific product ID
     *
     * @param productId product ID
     */
    public static void flushCache(Long productId) {
        HystrixRequestCache.getInstance(KEY,
                HystrixConcurrencyStrategyDefault.getInstance()).clear("product_info_" + productId);
    }
}
```

We also wrote a `flushCache()` helper method here so developers can manually evict a cache entry when needed.

## Controller Invokes the Command to Query Product Info

Inside a single web request context, we accept a list of product IDs and query multiple product records, creating a command for each `productId`.

If the ID list contains duplicates, the second and subsequent lookups for any repeated ID will hit the cache directly.

```java
@Controller
public class CacheController {

    /**
     * Request to batch-query multiple product records at once
     *
     * @param productIds comma-separated list of product IDs
     * @return response status
     */
    @RequestMapping("/getProductInfos")
    @ResponseBody
    public String getProductInfos(String productIds) {
        for (String productId : productIds.split(",")) {
            // Create a command for each productId
            GetProductInfoCommand getProductInfoCommand = new GetProductInfoCommand(Long.valueOf(productId));
            ProductInfo productInfo = getProductInfoCommand.execute();
            System.out.println("Response served from cache: " + getProductInfoCommand.isResponseFromCache());
        }

        return "success";
    }
}
```

## Send a Request

Invoke the endpoint to query multiple products:

```
http://localhost:8080/getProductInfos?productIds=1,1,1,2,2,5
```

In the console output, we see the following:

```
Calling API to query product data, productId=1
Response served from cache: false
Response served from cache: true
Response served from cache: true
Calling API to query product data, productId=2
Response served from cache: false
Response served from cache: true
Calling API to query product data, productId=5
Response served from cache: false
```

The first lookup for `productId=1` calls the downstream endpoint and is not served from cache. Every subsequent lookup for `productId=1` hits the cache directly, making execution dramatically faster.

## Evicting the Cache

We can write an `UpdateProductInfoCommand` that manually calls our `flushCache()` method right after updating product information to invalidate the stale cache entry:

```java
public class UpdateProductInfoCommand extends HystrixCommand<Boolean> {

    private Long productId;

    public UpdateProductInfoCommand(Long productId) {
        super(HystrixCommandGroupKey.Factory.asKey("UpdateProductInfoGroup"));
        this.productId = productId;
    }

    @Override
    protected Boolean run() throws Exception {
        // Perform product info update here
        // ...

        // Then flush the cache
        GetProductInfoCommand.flushCache(productId);
        return true;
    }
}
```

Afterward, the next query for that product will call the downstream API again to fetch the fresh product info.
