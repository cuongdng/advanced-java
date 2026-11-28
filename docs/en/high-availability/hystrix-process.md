# Deep Dive into Hystrix's Internal Execution Flow

Earlier we learned the most fundamental high-availability techniques in Hystrix: **Resource Isolation** + **Rate Limiting**:

- Creating a command;
- Executing that command;
- Configuring the command's group and thread pool.

Now let's walk through what actually happens under the hood once you start executing a command by calling `execute()`—what are the underlying execution steps and principles inside Hystrix?

Along the way, we'll also uncover several other core and important features of Hystrix.

Here is the complete 8-step flowchart, and I'll break down each step in detail. Following along with this diagram will make the whole flow crystal clear.

![hystrix-process](../../high-availability/images/new-hystrix-process.jpg)

## Step 1: Create a Command

A `HystrixCommand` or `HystrixObservableCommand` object represents a single request or call to a dependent service. When creating it, you can pass any required arguments into the constructor.

- `HystrixCommand` is mainly used for calls that return a single result.
- `HystrixObservableCommand` is mainly used for calls that may return multiple results.

```java
// Create a HystrixCommand
HystrixCommand hystrixCommand = new HystrixCommand(arg1, arg2);

// Create a HystrixObservableCommand
HystrixObservableCommand hystrixObservableCommand = new HystrixObservableCommand(arg1, arg2);
```

## Step 2: Invoke the Command Execution Method

Executing a command triggers a call to the dependent service.

To execute a command, you choose one of four methods: `execute()`, `queue()`, `observe()`, or `toObservable()`.

Among them, `execute()` and `queue()` apply only to `HystrixCommand`.

- `execute()`: Blocks immediately upon invocation (synchronous call) until the dependent service returns a single result or throws an exception.
- `queue()`: Returns a `Future` (asynchronous call), from which you can retrieve the single result later.
- `observe()`: Subscribes to an `Observable` representing the result returned by the dependent service, returning a copy of that `Observable`.
- `toObservable()`: Returns an `Observable` object; only when you subscribe to it will the command actually execute and emit the return result.

```java
K             value    = hystrixCommand.execute();
Future<K>     fValue   = hystrixCommand.queue();
Observable<K> oValue   = hystrixObservableCommand.observe();
Observable<K> toOValue = hystrixObservableCommand.toObservable();
```

Under the hood, `execute()` simply calls `queue().get()`. We can verify this in the Hystrix source code:

```java
public R execute() {
    try {
        return queue().get();
    } catch (Exception e) {
        throw Exceptions.sneakyThrow(decomposeException(e));
    }
}
```

And inside `queue()`, it calls `toObservable().toBlocking().toFuture()`:

```java
final Future<R> delegate = toObservable().toBlocking().toFuture();
```

In other words, it first obtains a `Future` via `toObservable()` and then calls `Future.get()`. That means regardless of which method you use to execute a command, everything ultimately goes through `toObservable()` under the hood.

## Step 3: Check Whether Request Cache Is Enabled (Less Commonly Used)

Starting from this step, we get into Hystrix's internal runtime mechanics and some of its more advanced features.

If Request Cache is enabled for this command and the result for this call already exists in the cache, Hystrix returns the cached result directly. Otherwise, it proceeds to the next step.

## Step 4: Check Whether the Circuit Breaker Is Open

Hystrix checks whether the circuit breaker for this command's dependent service is open. If the circuit breaker is open, Hystrix will not execute the command at all—instead, it goes straight to the fallback degradation mechanism and returns the fallback result.

## Step 5: Check Whether the Thread Pool / Queue / Semaphore Is Full

If the command's thread pool and queue are full, or its semaphore permits are exhausted, Hystrix again skips executing the command, jumps directly to the fallback degradation mechanism, and emits a rejection event to the circuit breaker's metrics.

## Step 6: Execute the Command

Hystrix invokes `HystrixObservableCommand.construct()` or `HystrixCommand.run()` to actually execute the command.

- `HystrixCommand.run()` returns a single result or throws an exception.

```java
// Execute the command to fetch the latest single product record
ProductInfo productInfo = getProductInfoCommand.execute();
```

- `HystrixObservableCommand.construct()` returns an `Observable` that can emit multiple results.

```java
Observable<ProductInfo> observable = getProductInfosCommand.observe();

// Subscribe to receive multiple results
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
     *
     * @param productInfo product information
     */
    @Override
    public void onNext(ProductInfo productInfo) {
        System.out.println(productInfo);
    }
});
```

If thread pool isolation is used and `HystrixCommand.run()` or `HystrixObservableCommand.construct()` runs longer than the configured timeout, the command's thread throws a `TimeoutException`. Hystrix then invokes the fallback mechanism and discards whatever `run()` or `construct()` eventually returns. Similarly, if the command throws any other exception during execution, it also triggers the fallback. In both cases, Hystrix reports the failure event to the circuit breaker for metrics tracking.

**Note**: You cannot forcibly kill a thread blocked on a severely slow dependent service call—all Hystrix can do is throw a `TimeoutException` back to the caller.

If there is no timeout and execution succeeds normally, the calling thread receives the result from the dependent service, and Hystrix records logging and metric statistics.

## Step 7: Circuit Health Check

Hystrix feeds every dependency call outcome—success, failure, rejection, timeout, etc.—into the circuit breaker. The circuit breaker aggregates these counts and decides whether to trip (open) the circuit based on the error percentage. Once opened, all calls will be short-circuited directly to the fallback result for a period of time.

Later, when the circuit breaker lets a trial command through and that call succeeds without errors, Hystrix closes the circuit breaker again.

## Step 8: Invoke the Fallback Degradation Mechanism

Hystrix triggers the fallback mechanism in any of the following four scenarios:

- The circuit breaker is open;
- The thread pool / queue / semaphore is full;
- Command execution times out;
- `run()` or `construct()` throws an exception.

In your fallback logic, it's generally recommended to return some default value—using static code logic or pulling data from an in-memory cache—and avoid making further network requests as much as possible.

If you absolutely must make a network call inside your fallback, that call itself should also be wrapped in its own `HystrixCommand` for isolation.

- In `HystrixCommand`, implement `getFallback()` to provide fallback behavior.
- In `HystrixObservableCommand`, implement `resumeWithFallback()`, returning an `Observable` that emits fallback results.

If no fallback is implemented—or if the fallback itself throws an exception—Hystrix returns an `Observable` that emits no items.

Depending on how you executed the command, an empty or failing fallback behaves differently:

- For `execute()`: throws an exception directly.
- For `queue()`: returns a `Future`, which throws an exception when `get()` is called.
- For `observe()`: returns an `Observable`, and when you call `subscribe()`, it immediately invokes the subscriber's `onError()` method.
- For `toObservable()`: returns an `Observable`, and when you call `subscribe()`, it immediately invokes the subscriber's `onError()` method.

## Different Execution Methods Compared

- `execute()`: Calls `Future.get()` under the hood to synchronously obtain a single result.
- `queue()`: Returns a `Future`.
- `observe()`: Subscribes to the `Observable` immediately, kicks off the 8 execution steps, and returns a copied `Observable` that replays results to subscribers immediately.
- `toObservable()`: Returns the raw `Observable`; the 8 execution steps only run once you manually subscribe to it.
