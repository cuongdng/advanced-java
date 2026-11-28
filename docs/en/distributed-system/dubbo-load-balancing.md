# Dubbo Load Balancing and Cluster Fault Tolerance Strategies

## Interview Questions

What load balancing strategies and cluster fault tolerance strategies does Dubbo provide? What about dynamic proxy strategies?

## What the Interviewer Is Looking For

Let's keep drilling down. Everything here is essential if you've actually used Dubbo: you need to know the fundamentals, the serialization protocols, and also how Dubbo actually handles load balancing, high availability, and dynamic proxies in practice.

In short, the interviewer is checking whether you genuinely know Dubbo inside out:

-   Dubbo operating principles: service registration, registry, consumer, proxy communication, load balancing;
-   Network & serialization: Dubbo protocol, persistent connections, NIO, Hessian serialization;
-   Load balancing, cluster fault tolerance, dynamic proxies: how things work at runtime—how traffic is balanced, how cluster failures are tolerated, and how proxies are generated;
-   Dubbo SPI mechanism: do you understand Dubbo's SPI? How do you extend Dubbo using SPI?

## Deep Dive

### Dubbo Load Balancing Strategies

#### RandomLoadBalance

By default, Dubbo uses `RandomLoadBalance`—**weighted random** invocation. You can assign **different weights** to different provider instances, and traffic is distributed proportionally to those weights (higher weight = more traffic). For most scenarios, the default works great.

The algorithm is straightforward. Suppose you have a list of servers `servers = [A, B, C]` with weights `weights = [5, 3, 2]`, summing to 10. Lay those weights out on a 1D number line: `[0, 5)` belongs to server A, `[5, 8)` belongs to server B, and `[8, 10)` belongs to server C. Next, generate a random number in `[0, 10)` and see which interval it lands in—for example, `3` falls into A's interval, so return server A. Servers with higher weights span larger intervals on the number line, giving them a higher probability of being picked. As long as the RNG distributes numbers evenly, over many selections each server's share approaches its weight ratio: after 10,000 picks, A gets roughly 5,000, B gets ~3,000, and C gets ~2,000.

#### RoundRobinLoadBalance

Weighted round-robin distributes requests evenly across instances by default. However, if machines have different hardware specs, sending equal traffic to weaker machines can overload them. In that case, adjust the weights so weaker machines have lower weights and receive less traffic.

Here's a realistic example:

Sometimes you get lucky when requesting VMs from Ops—resources are plentiful, and a fresh batch of beefy VMs just came off the press: 8 cores + 16 GB RAM, and you snag 2 of them. Later on, 2 machines aren't quite enough, so you ping Ops: "Hey buddy, can you spare one more box?" All they have left is a 4-core + 8 GB box. Better than nothing—you take it.

In that setup, you can set weight `4` on the two 8C/16G machines and weight `2` on the 4C/8G machine.

#### LeastActiveLoadBalance

Dubbo's docs describe `LeastActiveLoadBalance` as **"Least Active Load Balancing"**. Fewer active in-flight calls indicates a provider is faster and can handle more requests per unit of time, so incoming requests are routed preferentially to that provider.

The core idea works like this:

Each provider maintains an `active` counter, initially `0` for all providers. Whenever a provider receives a request, its `active` count increments by 1; when it finishes processing, `active` decrements by 1. Naturally, faster providers drain their requests quicker, so their `active` counts drop faster and they get prioritized for new requests.

Of course, `LeastActiveLoadBalance` also factors in weights—so strictly speaking, it implements a weighted least-active algorithm.

#### ConsistentHashLoadBalance

Consistent hashing ensures that requests with the same parameters always route to the same provider instance. If a provider goes down, virtual nodes ensure the remaining traffic is redistributed evenly without massive cache/state churn. **If you don't want random distribution** and instead need requests of a given key/category to stick to the same node, use Consistent Hash.

> For full details on Dubbo load balancing strategies, check the official docs: https://dubbo.apache.org/zh/docs/advanced/loadbalance (or the English equivalent on Apache Dubbo's site).

### Dubbo Cluster Fault Tolerance Strategies

#### Failover Cluster Mode

Automatically fails over and retries other provider instances on failure. This is the **default** mode, commonly used for **read operations** (retry another machine on failure).

You can configure the retry count in several ways:

```xml
<dubbo:service retries="2" />
```

or

```xml
<dubbo:reference retries="2" />
```

or at the method level:

```xml
<dubbo:reference>
    <dubbo:method name="findFoo" retries="2" />
</dubbo:reference>
```

#### Failfast Cluster Mode

Fails immediately on the first error without retrying. Commonly used for **non-idempotent write operations**, such as inserting a new record.

#### Failsafe Cluster Mode

Silently ignores exceptions when they occur. Commonly used for non-critical calls like **audit/logging**.

Example configuration:

```xml
<dubbo:service cluster="failsafe" />
```

or

```xml
<dubbo:reference cluster="failsafe" />
```

#### Failback Cluster Mode

Automatically records failed requests in the background and schedules periodic retries. Well-suited for operations like writing to a message queue.

#### Forking Cluster Mode

**Invokes multiple providers in parallel** and returns as soon as any one succeeds. Used for latency-sensitive read operations where real-time response matters, at the cost of extra resource consumption. You can cap parallelism via `forks="2"`.

#### Broadcast Cluster Mode

Calls every provider one by one, and throws an error if any single provider fails (supported since version `2.1.0`). Typically used to notify all providers to refresh local caches, logs, or in-memory state.

> For more details on Dubbo's cluster fault tolerance strategies, see the official docs: https://dubbo.apache.org/zh/docs/advanced/fault-tolerent-strategy .

### Dubbo Dynamic Proxy Strategies

By default, Dubbo uses **Javassist** dynamic bytecode generation to create proxy classes. However, you can plug in your own dynamic proxy strategy via Dubbo's SPI extension mechanism.
