# Building a High-Availability Service Architecture with Hystrix

Reference: [Hystrix Home](https://github.com/Netflix/Hystrix/wiki#what).

## What Is Hystrix?

In a distributed system, every service typically calls many other services. Those downstream services being called are **dependent services** (dependencies), and from time to time, it's completely normal for some of them to fail.

Hystrix lets us control service-to-service calls in distributed systems by adding **fault-tolerance mechanisms** for **call latency** and **dependency failures**.

Through **resource isolation** for dependent services, Hystrix prevents a failure in one dependency from cascading across all dependency calls throughout the entire system. At the same time, Hystrix also provides a fallback mechanism for graceful degradation when failures happen.

**In short, Hystrix helps us improve the overall availability and stability of distributed systems through these techniques.**

## History of Hystrix

Hystrix is a framework for guaranteeing high availability. Back in 2011, Netflix's API team (you can think of Netflix as an overseas video streaming giant like Youku or iQIYI) started working on improving system availability and stability, and Hystrix grew out of that effort.

By 2012, Hystrix had become fairly mature and stable. Within Netflix, many teams outside the API team also began adopting Hystrix.

Today, billions of service-to-service calls at Netflix go through Hystrix every single day, and Hystrix has helped Netflix significantly improve the overall availability and stability of its site.

[In November 2018, Hystrix announced on its GitHub homepage that it is no longer accepting new features and recommended developers use other actively maintained open-source projects](https://github.com/Netflix/Hystrix/blob/master/README.md#hystrix-status). However, shifting to maintenance mode by no means makes Hystrix less valuable. On the contrary, Hystrix inspired a lot of great ideas and projects, so in this high-availability section, we will still walk through the concepts using Hystrix.

## Design Principles of Hystrix

- **Control and fault-tolerance protection** against call latency and call failures when invoking dependent services.
- Prevent a failure in a single dependent service from cascading across a complex distributed system—for example, stopping one broken service from taking down other services with it.
- Support `fail-fast` and rapid recovery.
- Support graceful fallback degradation.
- Support near-real-time monitoring, alerting, and operational controls.

Let's look at an example.

Suppose we have a distributed system where Service A depends on Service B, and Service B depends on Services C, D, and E. In a system like this, say Service B has at most 100 threads available. Under normal conditions, 40 threads concurrently call Service C, and 30 threads each concurrently call Services D and E.

Normally, calling Service C takes only 20 ms. Now imagine Service C runs into trouble—maybe high latency, or it goes down—so each thread hangs for around 2 seconds. All 40 threads get stuck. As new requests keep pouring in, other threads also get assigned to call Service C and get stuck as well. Pretty soon, Service B's thread pool is completely exhausted; it can no longer accept new requests, and might even crash under the load of tons of blocked threads. Inevitably, that impact spreads upstream to Service A, taking Service A down too.

![service-invoke-road](../../high-availability/images/service-invoke-road.png)

Hystrix can enforce resource isolation here—for instance, restricting Service B to at most 40 threads for calling Service C. Even when all 40 of those threads are hung, the remaining 60 threads can still work normally, ensuring the entire system doesn't get dragged down.

## More Detailed Design Principles of Hystrix

- Prevent any single dependent service from exhausting all resources, such as all the threads in Tomcat.
- Avoid request queuing and backlog buildup by using rate limiting and `fail-fast` to contain failures.
- Provide a fallback degradation mechanism to handle failures.
- Use resource isolation techniques such as `bulkhead` isolation, `swimlane`, and `circuit breaker` to limit the blast radius of any single dependent service failure.
- Speed up failure detection via near-real-time metrics, monitoring, and alerting.
- Speed up failure handling and recovery via near-real-time **hot-reloading** of properties and configurations.
- Protect against all failure scenarios in dependent service calls, not just network failures.
