# Fine-Grained Control Over Hystrix Isolation Strategies

Hystrix supports two resource isolation strategies:

- Thread Pool Isolation
- Semaphore Isolation

And you actually have quite a bit of fine-grained control over how resource isolation behaves.

## execution.isolation.strategy

Specifies the resource isolation strategy for `HystrixCommand.run()`: `THREAD` or `SEMAPHORE`—one based on thread pools, the other based on semaphores.

```java
// to use thread isolation
HystrixCommandProperties.Setter().withExecutionIsolationStrategy(ExecutionIsolationStrategy.THREAD)

// to use semaphore isolation
HystrixCommandProperties.Setter().withExecutionIsolationStrategy(ExecutionIsolationStrategy.SEMAPHORE)
```

With the thread pool strategy, each command runs on a dedicated thread, and rate limiting is controlled by the size of the thread pool. With the semaphore strategy, the command runs on the calling thread (i.e., Tomcat's worker thread pool), and concurrency is limited by the semaphore's permit count.

How do you choose between thread pools and semaphores?

The **default strategy** is Thread Pool.

The biggest advantage of **Thread Pool** isolation is that for network calls, if a timeout happens, it prevents the calling thread from blocking indefinitely.

**Semaphore** isolation, on the other hand, is usually used for ultra-high-concurrency scenarios where each service instance handles hundreds of `QPS` or more. In that situation, thread pools typically don't have enough threads to sustain that level of concurrency—and sizing them up enough would burn huge amounts of thread resources—so you use a semaphore for rate-limiting protection instead. Semaphores are typically used for pure in-memory business logic services that don't involve any network requests.

## command key & command group

When using thread pool isolation, how should we organize the relationship between **dependent services**, **dependent service endpoints**, and **thread pools**?

Every command can be assigned its own name (`command key`) as well as its own group (`command group`).

```java
private static final Setter cachedSetter = Setter.withGroupKey(HystrixCommandGroupKey.Factory.asKey("ExampleGroup"))
                                                 .andCommandKey(HystrixCommandKey.Factory.asKey("HelloWorld"));

public CommandHelloWorld(String name) {
    super(cachedSetter);
    this.name = name;
}
```

`command group` is a very important concept. By default, Hystrix uses the `command group` to define a thread pool, and it also aggregates monitoring and alerting metrics by `command group`. Requests sharing the same `command group` all enter the same thread pool.

## command thread pool

`ThreadPoolKey` represents a `HystrixThreadPool`, used for unified monitoring, statistics, and caching. By default, the `ThreadPoolKey` is simply the name of the `command group`. Every command is bound to the `ThreadPool` corresponding to its `ThreadPoolKey`.

If you don't want to use the `command group` directly as the pool key, you can manually specify a `ThreadPool` name:

```java
private static final Setter cachedSetter = Setter.withGroupKey(HystrixCommandGroupKey.Factory.asKey("ExampleGroup"))
                                                 .andCommandKey(HystrixCommandKey.Factory.asKey("HelloWorld"))
                                                 .andThreadPoolKey(HystrixThreadPoolKey.Factory.asKey("HelloWorldPool"));

public CommandHelloWorld(String name) {
    super(cachedSetter);
    this.name = name;
}
```

## command key & command group & command thread pool

**command key** represents a specific type of command—generally corresponding to a single endpoint of a downstream dependent service.

**command group** represents a downstream dependent service as a whole. That makes total sense: one dependent service may expose multiple endpoints, and each endpoint gets its own `command key`. Logically, the `command group` aggregates metrics such as invocation count, success count, timeout count, and failure count across all its `command key`s, giving you a holistic view of traffic to that service. **In general, the recommended practice is to allocate one thread pool per downstream service, so all `command key`s for that service share the same thread pool by default.**

For example, suppose Service A has an estimated total `QPS` of around 100 across all its endpoints, and Service B calls Service A. If Service B is deployed with 10 instances, each instance uses a `command group` representing downstream Service A and configures a thread pool of size ~10. Together, Service B's total throughput against Service A will be around 100 QPS.

However, what if a `command group` maps to one service, and that service exposes several endpoints whose traffic patterns differ dramatically? You might want finer-grained resource isolation across those `command key`s within the same `command group`—**that is, you want different endpoints of the same service to use different thread pools.**

```
command key -> command group

command key -> its own thread pool key
```

Logically, multiple `command key`s still belong to the same `command group`, so their metrics are rolled up together. Meanwhile, each `command key` has its own thread pool, giving each endpoint independent resource isolation and rate limiting.

Put simply, if a `command key` needs its own dedicated thread pool, just define a separate `ThreadPoolKey` for it and you're good to go.

## coreSize

Configures the size of the thread pool. The default is 10. Generally speaking, the default of 10 threads is plenty.

```java
HystrixThreadPoolProperties.Setter().withCoreSize(int value);
```

## queueSizeRejectionThreshold

If all 10 threads in the pool are busy and none are idle to take new work, incoming requests first enter a wait queue. Once that queue fills up, any further requests are immediately rejected and sent to the fallback degradation logic for a fast return.

![hystrix-thread-pool-queue](../../high-availability/images/hystrix-thread-pool-queue.png)

This sets the rejection threshold for when the queue is considered full. Because `maxQueueSize` cannot be hot-reloaded dynamically, Hystrix provides this property so you can change the effective max queue size on the fly.

```java
HystrixThreadPoolProperties.Setter().withQueueSizeRejectionThreshold(int value);
```

## execution.isolation.semaphore.maxConcurrentRequests

Configures the maximum number of concurrent requests allowed when using the `SEMAPHORE` isolation strategy. Requests exceeding this limit are immediately rejected.

Configuring this concurrency limit is conceptually similar to sizing a thread pool, except semaphore-based isolation delivers much better performance and incurs far less Hystrix framework overhead.

The default value is 10. Keep it relatively small—because if you set it too large and latency spikes occur, Tomcat's own thread pool can be exhausted in an instant.

```java
HystrixCommandProperties.Setter().withExecutionIsolationSemaphoreMaxConcurrentRequests(int value);
```
