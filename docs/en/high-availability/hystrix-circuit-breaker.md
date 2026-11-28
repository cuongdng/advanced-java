# Deep Dive into Hystrix Circuit Breaker Execution Principles

### State Machine

The Hystrix circuit breaker has three states: `Closed`, `Open`, and `Half-Open`. The transitions between these three states work as follows:

![image-20191104211642271](../../high-availability/images/hystrix-circuit-breaker-state-machine.png)

1. `Closed` (circuit breaker closed): Downstream requests pass through normally.
1. `Open` (circuit breaker open): Blocks calls to the downstream service and routes directly to fallback logic.
1. `Half-Open` (circuit breaker half-open): [SleepWindowInMilliseconds](#circuitbreakersleepwindowinmilliseconds)

### [Enabled](https://github.com/Netflix/Hystrix/wiki/Configuration#circuitbreakerenabled)

```java
HystrixCommandProperties.Setter()
    .withCircuitBreakerEnabled(boolean)
```

Controls whether the circuit breaker is active, including tracking the health of dependency calls and allowing the circuit to trip when error counts grow too high. Default value: `true`.

### [circuitBreaker.requestVolumeThreshold](https://github.com/Netflix/Hystrix/wiki/Configuration#circuitbreakerrequestvolumethreshold)

```java
HystrixCommandProperties.Setter()
    .withCircuitBreakerRequestVolumeThreshold(int)
```

Specifies the minimum number of requests that must pass through within a **rolling time window (another crucial parameter, explained below)** before the circuit breaker can possibly trip. Default value: `20`. **Traffic passing through a Hystrix circuit breaker must exceed this threshold before circuit breaking is even considered.** For instance, if the threshold requires at least 20 requests within 10 seconds, and only 19 requests arrive—even if all 19 fail—the circuit breaker will not evaluate tripping the circuit.

### [circuitBreaker.errorThresholdPercentage](https://github.com/Netflix/Hystrix/wiki/Configuration#circuitBreaker.errorThresholdPercentage)

```java
HystrixCommandProperties.Setter()
    .withCircuitBreakerErrorThresholdPercentage(int)
```

Specifies the error percentage at or above which the circuit breaker will trip. Default value: `50` (%).

#### [circuitBreaker.sleepWindowInMilliseconds](https://github.com/Netflix/Hystrix/wiki/Configuration#circuitbreakersleepwindowinmilliseconds)

```java
HystrixCommandProperties.Setter()
    .withCircuitBreakerSleepWindowInMilliseconds(int)
```

After the circuit breaker transitions from `Closed` to `Open`, all requests hitting the circuit breaker during the `SleepWindowInMilliseconds` period are short-circuited—skipping the backend service and going straight to fallback degradation. Default value: `5000` (ms).

Once this sleep window elapses, the circuit breaker transitions to `Half-Open` and allows a single probe request through to see if the downstream call succeeds. If it succeeds, the circuit automatically recovers and transitions back to `Closed`.

### [ForceOpen](https://github.com/Netflix/Hystrix/wiki/Configuration#circuitbreakerforceopen)

```java
HystrixCommandProperties.Setter()
    .withCircuitBreakerForceOpen(boolean)
```

If set to `true`, forces the circuit breaker to stay open—essentially manual circuit breaking / manual degradation. Default value: `false`.

### [ForceClosed](https://github.com/Netflix/Hystrix/wiki/Configuration#circuitbreakerforceclosed)

```java
HystrixCommandProperties.Setter()
    .withCircuitBreakerForceClosed(boolean)
```

If set to `true`, forces the circuit breaker to stay closed—essentially manually disabling circuit breaking / manual recovery. Default value: `false`.

### Metrics Collector

Working hand-in-hand with the Hystrix circuit breaker is another vital component: the **Metrics** collector. Its most important parameters are the rolling window ([metrics.rollingStats.timeInMilliseconds](https://github.com/Netflix/Hystrix/wiki/Configuration#metricsrollingstatstimeinmilliseconds)) and the number of buckets ([metrics.rollingStats.numBuckets](https://github.com/Netflix/Hystrix/wiki/Configuration#metricsrollingstatsnumbuckets)). Let's borrow an analogy from [a blog post](https://zhenbianshu.github.io/2018/09/hystrix_configuration_analysis.html) to explain how the rolling window (default: 10000 ms) works:

> Picture a passenger sitting by the window of a moving train. Along both sides of the track stands a row of tall poplar trees. As the train moves forward, the trees outside flash past the window. If each tree represents a request and the train's motion represents the passage of time, then the train's window is a classic rolling window, and the poplar trees visible through that window at any moment are the metrics data Hystrix is tracking.

Hystrix doesn't recalculate statistics on every single request; instead, it divides the rolling window evenly into `numBuckets` buckets and updates the stats once per bucket interval. **Only after a full time window has elapsed does it evaluate whether the circuit breaker should open—let's see this in the example below.**

## Hands-On Demo

### HystrixCommand Configuration

In `GetProductInfoCommand`, we configure the circuit breaker parameters via `Setter`:

- At least 20 requests in the rolling window before circuit breaking can trigger.
- Trip the circuit when the error percentage reaches 40%.
- Once tripped, reject all requests directly to fallback for 3000 ms without calling `run()`. After 3000 ms, transition to `Half-Open`.

Inside `run()`, we check if `productId == -1`; if so, we throw an exception directly. That way, during testing we can pass `productId=-1` to **simulate a service execution error**.

In the fallback logic, we simply return a degraded dummy product.

```java
public class GetProductInfoCommand extends HystrixCommand<ProductInfo> {

    private Long productId;

    private static final HystrixCommandKey KEY = HystrixCommandKey.Factory.asKey("GetProductInfoCommand");

    public GetProductInfoCommand(Long productId) {
        super(Setter.withGroupKey(HystrixCommandGroupKey.Factory.asKey("ProductInfoService"))
                .andCommandKey(KEY)
                .andCommandPropertiesDefaults(HystrixCommandProperties.Setter()
                        // Enable the circuit breaker
                        .withCircuitBreakerEnabled(true)
                        // Minimum requests in the rolling window to consider tripping
                        .withCircuitBreakerRequestVolumeThreshold(20)
                        // Error percentage threshold to trip the circuit, default 50%
                        .withCircuitBreakerErrorThresholdPercentage(40)
                        // Time window to short-circuit requests directly before entering half-open, default 5000ms
                        .withCircuitBreakerSleepWindowInMilliseconds(3000)));
        this.productId = productId;
    }

    @Override
    protected ProductInfo run() throws Exception {
        System.out.println("Calling API to query product data, productId=" + productId);

        if (productId == -1L) {
            throw new Exception();
        }

        String url = "http://localhost:8081/getProductInfo?productId=" + productId;
        String response = HttpClientUtils.sendGetRequest(url);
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

### Circuit Breaker Test Class

In our test class, we send 30 requests with `productId=-1`, sleep for 3 seconds, and then send 70 requests with `productId=1`.

```java
@SpringBootTest
@RunWith(SpringRunner.class)
public class CircuitBreakerTest {

    @Test
    public void testCircuitBreaker() {
        String baseURL = "http://localhost:8080/getProductInfo?productId=";

        for (int i = 0; i < 30; ++i) {
            // Passing -1 throws an exception and triggers fallback logic
            HttpClientUtils.sendGetRequest(baseURL + "-1");
        }

        TimeUtils.sleep(3);
        System.out.println("After sleeping...");

        for (int i = 31; i < 100; ++i) {
            // Passing 1 triggers normal service invocation
            HttpClientUtils.sendGetRequest(baseURL + "1");
        }
    }
}
```

### Test Results

From the test output, we can clearly observe the entire process of the circuit tripping and recovering:

```java
Calling API to query product data, productId=-1
ProductInfo(id=null, name=Degraded Product, price=null, pictureList=null, specification=null, service=null, color=null, size=null, shopId=null, modifiedTime=null, cityId=null, cityName=null, brandId=null, brandName=null)
// ...
// The above output repeats 20 times


ProductInfo(id=null, name=Degraded Product, price=null, pictureList=null, specification=null, service=null, color=null, size=null, shopId=null, modifiedTime=null, cityId=null, cityName=null, brandId=null, brandName=null)
// ...
// The above output repeats 8 times


// After sleeping 3s
Calling API to query product data, productId=1
ProductInfo(id=1, name=iPhone 7, price=5599.0, pictureList=a.jpg,b.jpg, specification=iPhone 7 specs, service=iPhone 7 after-sales service, color=Red,White,Black, size=5.5, shopId=1, modifiedTime=2017-01-01 12:00:00, cityId=1, cityName=null, brandId=1, brandName=null)
// ...
// The above output repeats 69 times
```

For the first 30 requests, we passed `productId=-1`, causing service execution to throw exceptions. Because we configured a minimum of 20 requests and an error threshold above 40%, Hystrix executed the call 21 times—each failing and falling back—and after the 21st request, the circuit breaker tripped to `Open`.

For the remaining 9 requests, `run()` was never invoked, so the following log line was no longer printed:

```c
Calling API to query product data, productId=-1
```

Instead, they went straight to `getFallback()`.

After sleeping for 3 seconds, we sent 70 requests with `productId=1`. Since we configured `3000ms` as the sleep window before entering `Half-Open`, Hystrix let a probe request execute, saw that it succeeded, closed the circuit breaker, and allowed all subsequent requests to execute normally.

### References

1. [Hystrix issue 1459](https://github.com/Netflix/Hystrix/issues/1459)
1. [Hystrix Metrics](https://github.com/Netflix/Hystrix/wiki/Configuration#metrics)
