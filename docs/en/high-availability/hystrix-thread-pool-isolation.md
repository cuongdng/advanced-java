# Resource Isolation Based on Hystrix Thread Pool Technology

As mentioned in the [previous section](./e-commerce-website-detail-page-architecture.md), if caches starting from Nginx onward all expire or miss, Nginx will go through the Cache Service to call the Product Service to fetch the latest product data (we'll use this e-commerce scenario for our discussion). If that call suffers from high latency, it can exhaust all thread resources of the Cache Service. Here, let's talk about how to implement resource isolation using Hystrix thread pools.

Resource isolation means isolating all requests to a given dependent service into its own dedicated resource pool so they won't touch other resources. Even if 1,000 concurrent calls suddenly hit that dependent service—say, the Product Service—if the thread pool allocated to the Product Service only has 10 threads, at most those 10 threads will be used to execute them. Latency in calling the Product Service will never exhaust all the threads inside Tomcat.

To implement resource isolation, Hystrix provides a core abstraction called `Command`. This is the most fundamental resource isolation mechanism in Hystrix.

## Fetching a Single Record with HystrixCommand

We wrap the call to the Product Service inside a `HystrixCommand` and bind it to a key—for example, `GetProductInfoCommandGroup` below. You can simply think of this as a thread pool: every call to the Product Service will only use threads from this pool and will never consume other thread resources.

```java
public class GetProductInfoCommand extends HystrixCommand<ProductInfo> {

    private Long productId;

    public GetProductInfoCommand(Long productId) {
        super(HystrixCommandGroupKey.Factory.asKey("GetProductInfoCommandGroup"));
        this.productId = productId;
    }

    @Override
    protected ProductInfo run() {
        String url = "http://localhost:8081/getProductInfo?productId=" + productId;
        // Call the Product Service API
        String response = HttpClientUtils.sendGetRequest(url);
        return JSONObject.parseObject(response, ProductInfo.class);
    }
}
```

In the Cache Service API, we instantiate the Command with `productId` and execute it to retrieve the product data.

```java
@RequestMapping("/getProductInfo")
@ResponseBody
public String getProductInfo(Long productId) {
    HystrixCommand<ProductInfo> getProductInfoCommand = new GetProductInfoCommand(productId);

    // Execute the command to fetch the latest product data
    ProductInfo productInfo = getProductInfoCommand.execute();
    System.out.println(productInfo);
    return "success";
}
```

Calling `execute()` above is synchronous. You can also call `queue()` on the command, which simply places the command into the thread pool's wait queue and returns immediately with a `Future` object. You can then go do other work and later call `get()` on the `Future` to obtain the result—that's asynchronous execution.

## Batch-Fetching Records with HystrixObservableCommand

As long as we're fetching product data, everything is bound to the same thread pool. Using `HystrixObservableCommand`, a single thread executes the command and fetches `ProductInfo` for multiple `productId`s in a batch.

```java
public class GetProductInfosCommand extends HystrixObservableCommand<ProductInfo> {

    private String[] productIds;

    public GetProductInfosCommand(String[] productIds) {
        // Still bound to the same thread pool
        super(HystrixCommandGroupKey.Factory.asKey("GetProductInfoGroup"));
        this.productIds = productIds;
    }

    @Override
    protected Observable<ProductInfo> construct() {
        return Observable.unsafeCreate((Observable.OnSubscribe<ProductInfo>) subscriber -> {

            for (String productId : productIds) {
                // Batch-fetch product data
                String url = "http://localhost:8081/getProductInfo?productId=" + productId;
                String response = HttpClientUtils.sendGetRequest(url);
                ProductInfo productInfo = JSONObject.parseObject(response, ProductInfo.class);
                subscriber.onNext(productInfo);
            }
            subscriber.onCompleted();

        }).subscribeOn(Schedulers.io());
    }
}
```

In the Cache Service API, given a comma-separated string of IDs (e.g., `,`-delimited), we use `HystrixObservableCommand` and invoke Hystrix's reactive API methods to obtain all the product data.

```java
public String getProductInfos(String productIds) {
    String[] productIdArray = productIds.split(",");
    HystrixObservableCommand<ProductInfo> getProductInfosCommand = new GetProductInfosCommand(productIdArray);
    Observable<ProductInfo> observable = getProductInfosCommand.observe();

    observable.subscribe(new Observer<ProductInfo>() {
        @Override
        public void onCompleted() {
            System.out.println("Finished fetching all product data");
        }

        @Override
        public void onError(Throwable e) {
            e.printStackTrace();
        }

        /**
         * Invoked as a callback whenever a single record is fetched
         * @param productInfo
         */
        @Override
        public void onNext(ProductInfo productInfo) {
            System.out.println(productInfo);
        }
    });
    return "success";
}
```

Now let's step back and look at how Hystrix's thread pool technology achieves resource isolation.

![hystrix-thread-pool-isolation](../../high-availability/images/hystrix-thread-pool-isolation.png)

When caches starting from Nginx are all invalidated, Nginx goes through the Cache Service to call the Product Service. By default, the thread pool size in the Cache Service is 10, so at most 10 threads will ever call the Product Service API. Even if the Product Service API goes down or hangs, at most those 10 threads get stuck waiting on the Product Service—all the other Tomcat threads in the Cache Service remain free to call other services and handle other requests.
