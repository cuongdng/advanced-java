# How to Choose Your Tech Stack: Sentinel or Hystrix?

Sentinel is a lightweight, high-availability flow-control component for distributed service architectures developed by Alibaba's middleware team and open-sourced in July 2018. Sentinel takes traffic as its entry point and helps users improve service stability across multiple dimensions, including traffic control, circuit breaking & service degradation, and system load protection. You might ask: what are the similarities and differences between Sentinel and the widely used circuit-breaking library Netflix Hystrix? This article compares Sentinel and Hystrix across resource and execution models, isolation design, circuit breaking & degradation, and real-time metrics collection, hoping to help developers make informed technology choices.

Sentinel repository: https://github.com/alibaba/Sentinel

## Overview

First, let's look at Hystrix's official description:

> Hystrix is a library that helps you control the interactions between these distributed services by adding latency tolerance and fault tolerance logic. Hystrix does this by isolating points of access between the services, stopping cascading failures across them, and providing fallback options, all of which improve your system’s overall resiliency.

Clearly, Hystrix focuses on fault tolerance centered around isolation and circuit breaking—calls that time out or hit an open circuit fail fast and can fall back gracefully.

Sentinel, by contrast, focuses on:

- Diverse traffic control strategies
- Circuit breaking and service degradation
- System load protection
- Real-time monitoring and a management dashboard

The problems the two projects target are actually quite different. Let's compare them side by side in detail.

## Shared Capabilities

### 1. Resource Model and Execution Model

Hystrix's resource model is built around the Command pattern: calls to external resources and their fallback logic are encapsulated inside a `HystrixCommand` or `HystrixObservableCommand` object, with underlying execution powered by RxJava. Every Command must specify a `commandKey` and `groupKey` (to identify the resource) along with an isolation strategy (thread pool isolation or semaphore isolation). Under thread pool isolation, you configure pool properties (pool name, capacity, queue timeout, etc.) and the Command executes inside that pool according to its fault-tolerance rules. Under semaphore isolation, you configure max concurrency and Hystrix caps concurrent invocations accordingly.

**Note**: For detailed introductions and code demos of Hystrix, refer to the Hystrix sections under [High-Availability Architecture](./README.md) in this repo.

Sentinel takes a much simpler design. Unlike Hystrix Commands, which are tightly coupled to isolation rules, Sentinel decouples resource definitions from rule configurations. The reason Hystrix Commands are tightly coupled to isolation rules is that isolation rules directly dictate how the Command executes: at runtime, Hystrix parses the Command's isolation rules to spin up an RxJava `Scheduler`—backed by the configured thread pool in thread-pool mode, or wrapped to run on the current thread in semaphore mode.

Sentinel works differently: during development, you only need to think about whether a method or block of code needs protection; *how* it is protected can be modified dynamically in real time at any point.

Starting from version `0.1.1`, Sentinel also supports annotation-based resource definitions (`@SentinelResource`), where you can specify exception handlers and fallback functions via annotation attributes. Sentinel supports diverse rule configuration mechanisms: in addition to registering rules in memory via the `loadRules` API, users can plug in external data sources for dynamic rules. Whenever you adjust rule configurations based on live system conditions, the data source pushes the updates to Sentinel and they take effect immediately.

### 2. Isolation Design

Isolation is one of Hystrix's signature features. Hystrix provides two isolation strategies: thread pool isolation (the `Bulkhead Pattern`) and semaphore isolation, with **thread pool isolation** being the most recommended and most commonly used. Hystrix thread pool isolation creates separate thread pools for different resources so that each service call runs in its own pool—allowing fast failure on pool queuing or timeouts and triggering fallback logic. Its benefit is strong isolation: you can handle issues in one resource's thread pool without affecting any other resources. The trade-off is significant thread context-switching overhead, which noticeably impacts low-latency calls.

In practice, however, thread pool isolation doesn't always deliver as much benefit as expected. Its most direct downside is resource fragmentation on the host. Consider a typical setup running Hystrix inside a Servlet container like Tomcat: Tomcat itself already maintains dozens or even over a hundred worker threads. Add all the per-resource thread pools created by Hystrix, and total thread count balloons into the hundreds—causing substantial context-switching overhead. Moreover, while thread pool mode's strict isolation lets Hystrix handle queuing and timeouts per resource, those are essentially problems meant to be solved by timeout circuit breaking and traffic control; if a component already handles timeout circuit breaking and traffic shaping well, thread pool isolation becomes far less necessary.

Hystrix semaphore isolation caps the concurrent calls to a resource. This form of isolation is very lightweight—just limiting concurrency without explicitly spawning extra thread pools—so overhead is minimal while remaining effective. Its drawback is that it cannot automatically degrade slow calls; callers must wait for their own client timeouts, which means cascading blocking can still occur.

Sentinel provides the equivalent of semaphore isolation through concurrent-thread-count traffic control. Combined with response-time-based circuit breaking and degradation, Sentinel can automatically degrade unstable resources when their average response time spikes—preventing excessive slow calls from saturating concurrency slots and hurting the whole system.

### 3. Circuit Breaking and Degradation

At their core, both Sentinel and Hystrix implement circuit breaking based on the `Circuit Breaker Pattern`. Both support circuit breaking based on failure ratio (error rate): once call volume reaches a threshold and the error rate exceeds the configured limit, the circuit trips automatically, blocking all calls to that resource until a specified time window passes before attempting heuristic recovery. As noted above, Sentinel also supports circuit breaking based on average response time (RT), automatically tripping when a service's response time stays elevated to reject excess requests until a cooldown window passes—preventing very slow calls from causing cascading stalls.

### 4. Real-Time Metrics Implementation

Both Hystrix and Sentinel compute real-time metrics using a sliding window. Prior to version 1.5, Hystrix implemented its sliding window via a circular array, updating each bucket's statistics using locks paired with CAS operations. Starting in Hystrix 1.5, metrics collection was refactored into a reactive stream abstraction so consumers can easily subscribe to metrics updates, and the core was rebuilt on an RxJava event-driven model: success, failure, and timeout events are published and transformed/aggregated into real-time metric streams consumed by the circuit breaker or Dashboard.

Sentinel abstracts out a `Metric` interface that supports pluggable implementations; its current default implementation is a sliding window based on `LeapArray`, with reactive stream or other implementations potentially added in the future as needed.

## Sentinel-Specific Features

Beyond the shared capabilities above, Sentinel offers several distinctive features:

### 1. Lightweight and High Performance

As a full-featured high-availability traffic-governance component, Sentinel's core module (`sentinel-core`) has zero extra dependencies and packages into under 200 KB—extremely lightweight, so developers can include it without worrying about dependency bloat. Sentinel also provides rich extension points (SPI), making it easy to customize and integrate seamlessly.

The performance overhead introduced by Sentinel is negligible: noticeable overhead (around 5%–10%) only shows up when a single machine exceeds 250K QPS; at lower per-node QPS, the cost is virtually unnoticeable.

### 2. Traffic Control

Sentinel lets you shape traffic for different call relationships based on various runtime metrics (such as QPS, concurrent thread count, system load, etc.), smoothing random bursts into controlled traffic profiles.

Sentinel supports several traffic-shaping strategies when QPS gets too high:

- **Direct Rejection**: Immediately reject requests exceeding the threshold.
- **Warm-Up (Slow Start)**: When traffic surges suddenly, gradually ramp up the allowed pass-through rate over a warm-up period up to the max threshold—giving cold systems time to warm up instead of getting crushed immediately.
  ![Slow-Start-Preheating-Mode](../../high-availability/images/Slow-Start-Preheating-Mode.jpg)

- **Rate Limiter (Uniform Pace)**: Uses the Leaky Bucket algorithm to strictly pace requests at uniform intervals, queuing bursts and rejecting requests whose wait time exceeds the timeout. Sentinel also supports relationship-aware rate limiting—such as limiting by caller origin, call-chain entry point, or associated resources—leveraging its detailed call-chain metrics for fine-grained multi-dimensional control.
  ![Homogenizer-mode](../../high-availability/images/Homogenizer-mode.jpg)

Note that Sentinel's support for asynchronous call chains is still maturing and is an area of active improvement in upcoming releases.

### 3. System Load Protection

Sentinel provides system-level protection using a load-protection algorithm inspired by TCP BBR. When system load climbs too high, letting more requests in can push the machine into collapse and unresponsiveness. In a clustered setup, load balancers will then shift that machine's traffic onto peer nodes; if those peers are already near their limit, the added traffic knocks them down too, causing a cluster-wide outage. Sentinel prevents this by balancing inbound traffic against the system's current load, ensuring each node handles as many requests as possible within its safe capacity.

![BRP](../../high-availability/images/BRP.jpg)

### 4. Real-Time Monitoring and Dashboard

Sentinel exposes HTTP APIs for querying live monitoring data, including call-chain stats, cluster node stats, and active rules. If you're using Spring Boot / Spring Cloud with the Sentinel Spring Cloud Starter, you can also expose runtime details such as dynamic rules conveniently through Spring Boot Actuator endpoints. Going forward, Sentinel plans to support standardized metrics APIs for easy integration with monitoring and visualization stacks like Prometheus and Grafana.

The Sentinel Dashboard provides machine discovery, rule configuration, real-time monitoring charts, and call-chain inspection out of the box—making observability and rule management effortless.

![Sentinel-Dashboard](../../high-availability/images/Sentinel-Dashboard.jpg)

### 5. Ecosystem

Sentinel already provides out-of-the-box adapters for Servlet, Dubbo, Spring Boot / Spring Cloud, gRPC, and more—just add the dependency and minimal config to gain high-availability traffic protection. Future releases will expand adapter support to more popular frameworks and add cluster-wide traffic protection for Service Mesh architectures.

## Summary

| Feature | Sentinel | Hystrix |
| --- | --- | --- |
| Isolation Strategy | Semaphore isolation (concurrency limiting) | Thread pool isolation / Semaphore isolation |
| Circuit Breaking & Degradation | Based on response time or failure ratio | Based on failure ratio |
| Real-Time Metrics | Sliding window (`LeapArray`) | Sliding window (based on RxJava) |
| Rule Configuration | Supports multiple external data sources | Supports multiple external data sources |
| Extensibility | Multiple SPI extension points | Plugin mechanism |
| Annotation Support | Supported | Supported |
| Rate Limiting | QPS-based and call-relationship-based rate limiting | Not supported |
| Traffic Shaping | Supports Warm-Up and Rate Limiter (uniform pacing) | Not supported |
| System Load Protection | Supported | Not supported |
| Dashboard | Out-of-the-box UI for rule config, second-level metrics, machine discovery, etc. | Incomplete |
| Framework Integrations | Servlet, Spring Cloud, Dubbo, gRPC | Servlet, Spring Cloud Netflix |
