# Key Call Flows of the Service Discovery Component Eureka

## Preface

Modern microservices architectures are changing how we build applications—moving from a single monolith to smaller, independently deployable services (known as **microservices**) that together form our application. When executing a business flow, calls across multiple services are inevitable. If service A needs to call service B deployed on another server, service A must know service B's IP address and port. The simplest approach is for service A to maintain its own configuration file for service B (containing its IP, port, etc.), but this has several obvious flaws: as the number of services grows, how do you maintain those config files? It lacks flexibility—if service B changes its IP or port, service A must update its config too; and dynamic scaling up or down becomes awkward.

A much better solution is **Service Discovery**. It introduces a **Service Registry** abstraction: when a new service comes online, it registers its IP and port with the registry, and the registry periodically performs heartbeat checks to evict unhealthy services. Service A simply queries the registry for service B's location—even if service B's IP or port changes, service A needs zero configuration changes, decoupling the services to a great extent. There are many open-source service discovery implementations in the industry, such as Apache's [ZooKeeper](https://github.com/apache/zookeeper), Netflix's [Eureka](https://github.com/Netflix/eureka), HashiCorp's [Consul](https://github.com/hashicorp/consul), and CoreOS's [etcd](https://github.com/etcd-io/etcd).

## What Is Eureka?

On [GitHub](https://github.com/Netflix/eureka), `Eureka` is defined as:

> Eureka is a REST (Representational State Transfer) based service that is primarily used in the AWS cloud for locating services for the purpose of load balancing and failover of middle-tier servers.
>
> At Netflix, Eureka is used for the following purposes apart from playing a critical part in mid-tier load balancing.

Open-sourced by [Netflix](https://www.netflix.com), `Eureka` follows a Client/Server architecture built on HTTP and RESTful APIs to provide complete service registration and discovery, integrating seamlessly with `Spring Cloud`. The Server acts as the service registry—handling registration and discovery for Clients, maintaining the registry of client instances, and running periodic heartbeat checks to evict unavailable services. Clients query the Server to obtain registry information for the services they depend on and then make inter-service calls. Unfortunately, as noted on its official [GitHub wiki](https://github.com/Netflix/eureka/wiki), Eureka 2.0 was discontinued as an open-source project. Still, that doesn't stop us from studying how it works—after all, service registration and discovery are foundational, universal concepts, and other open-source frameworks share the same core ideas.

## Service Registry (Eureka Server)

By adding the `Eureka Server` dependency to a project and annotating the startup class with `@EnableEurekaServer`, you turn it into a service registry. Once started, visiting the dashboard looks like this:

![eureka-server-homepage.png](../../micro-services/images/eureka-server-homepage.png)

Next, we add two modules—`service-provider` and `service-consumer`—annotate their startup classes with `@EnableEurekaClient`, and point them to the `Eureka Server` we just started. Refreshing the dashboard shows both services registered:

![eureka-instance-registered-currently.png](../../micro-services/images/eureka-instance-registered-currently.png)

As you can see, using `Eureka` is remarkably simple: just a few annotations and configuration properties give you service registration and discovery. Now let's look under the hood at how these features are implemented.

### Register

The registry exposes a registration endpoint that new services call upon startup to register themselves, or to update their status if a heartbeat check detects an anomaly. Registration works by sending a `POST` request carrying the instance metadata to the `addInstance` method in `ApplicationResource`:

![eureka-server-applicationresource-addinstance.png](../../micro-services/images/eureka-server-applicationresource-addinstance.png)

As shown, this method delegates to `PeerAwareInstanceRegistryImpl.register`, which does two main things:

1. Calls `super.register` on `AbstractInstanceRegistry` to register the service in the local registry.
2. Calls `replicateToPeers` to asynchronously replicate the registration information to peer `Eureka Server` nodes.

The registry stores service registration info in a nested `Map` structured as follows:

![eureka-server-registry-structure.png](../../micro-services/images/eureka-server-registry-structure.png)

The outer `Map`'s key is the application name (e.g., `SERVICE-PROVIDER` in our demo), and the inner `Map`'s key is the instance ID (e.g., `mghio-mbp:service-provider:9999`), allowing one application to have multiple instances. The main call flow is shown below:

![eureka-server-register-sequence-chart.png](../../micro-services/images/eureka-server-register-sequence-chart.png)

### Renew

Renewal (heartbeat) is periodically invoked by the service provider (e.g., `service-provider` in the demo) to inform `Eureka Server` that it is still alive so it won't be evicted as expired. Renewal sends a `PUT` request with instance info to the `renewLease` method in `InstanceResource`:

![eureka-server-instanceresource-renew.png](../../micro-services/images/eureka-server-instanceresource-renew.png)

Inside `PeerAwareInstanceRegistryImpl.renew`, the steps closely mirror registration: it first updates the lease status on the current `Eureka Server` node, and once renewal succeeds, asynchronously replicates the updated state to peer `Eureka Server` nodes. The sequence flow is shown below:

![eureka-server-renew-sequence-chart.png](../../micro-services/images/eureka-server-renew-sequence-chart.png)

### Cancel

When a service provider (e.g., `service-provider`) shuts down, it sends a request telling `Eureka Server` to deregister it, preventing service consumers from fetching a dead instance. Cancellation sends a `DELETE` request with instance info to `InstanceResource.cancelLease`:

![eureka-server-instanceresource-cancellease.png](../../micro-services/images/eureka-server-instanceresource-cancellease.png)

Inside `PeerAwareInstanceRegistryImpl.cancel`, the flow again mirrors registration: it removes the instance from the current `Eureka Server` node and then asynchronously replicates the cancellation to peer `Eureka Server` nodes. The call flow is shown below:

![eureka-server-cancellease-sequence-chart.png](../../micro-services/images/eureka-server-cancellease-sequence-chart.png)

### Eviction

Upon startup, `Eureka Server` launches a daemon timer thread `evictionTimer` that periodically (every `60` seconds by default) scans registered instances for expiration. An instance is considered expired if it has not sent a `Renew` within the lease expiration window—`90` seconds by default. In other words, if a registered service fails to renew its lease within `90` seconds, `Eureka Server` evicts it from the registry. You can customize the expiration duration via `eureka.instance.leaseExpirationDurationInSeconds` and the eviction scan interval via `eureka.server.evictionIntervalTimerInMs`. The main call flow is shown below:

![eureka-server-evict-sequence-chart.png](../../micro-services/images/eureka-server-evict-sequence-chart.png)

## Service Provider

From the service provider's perspective (e.g., `service-provider` in the demo), there are three primary operations: **Register**, **Renew**, and **Cancel**. Let's see how the client side implements each of them.

### Register

Before a service can serve traffic, it must register its metadata with `Eureka Server`. A prerequisite is `eureka.client.register-with-eureka=true` (which is `true` by default; a standalone registry server shouldn't register itself, so you set this to `false` on the server). The call flow is straightforward, as shown below:

![eureka-service-provider-register-sequence-chart.png](../../micro-services/images/eureka-server-register-sequence-chart.png)

### Renew

The service provider periodically sends heartbeats (every `30` seconds by default) to let `Eureka Server` know it is healthy and alive. This interval can be tuned with `eureka.instance.lease-renewal-interval-in-seconds`. Of course, renewal requires `eureka.client.register-with-eureka=true` so the service is registered in the first place. The sequence flow is shown below:

![eureka-service-provider-renew-sequence-chart.png](../../micro-services/images/eureka-service-provider-renew-sequence-chart.png)

### Cancel

When a service provider shuts down, it sends a `DELETE` request to tell `Eureka Server` it is going offline so the registry can deregister it and prevent consumers from calling an unavailable instance. This is implemented cleanly via `@PreDestroy` on `DiscoveryClient.shutdown`, which automatically triggers deregistration on graceful shutdown. The main call flow is shown below:

![eureka-service-provider-cancel-sequence-chart.png](../../micro-services/images/eureka-service-provider-cancel-sequence-chart.png)

## Service Consumer

If a service consumer does not itself need to be called by other services, it only performs two operations against the registry: **Fetch** (initial registry fetch) and **Update** (periodic registry refresh). (If it also registers itself to serve other callers, it additionally performs the three Service Provider operations above.) Let's examine Fetch and Update.

### Fetch

When a service consumer starts up, it first fetches the list of available services from `Eureka Server` and caches a copy locally. This happens when `DiscoveryClient` is instantiated during startup:

![eureka-service-consumer-fetchregistry.png](../../micro-services/images/eureka-service-consumer-fetchregistry.png)

For this initial fetch to run, `eureka.client.fetch-registry=true` must be enabled (which is `true` by default). The main call flow is shown below:

![eureka-service-consumer-fetch-sequence-chart.png](../../micro-services/images/eureka-service-consumer-fetch-sequence-chart.png)

### Update

Because the consumer caches the registry locally after the initial `Fetch`, it must periodically poll `Eureka Server` for the latest registry information and update its local cache. The refresh interval can be configured via `eureka.client.registry-fetch-interval-seconds` (defaulting to `30` seconds), and requires `eureka.client.fetch-registry=true` (note: in the original text it says `register-with-eureka=true`, though registry fetching is controlled by `fetch-registry=true`, both defaulting to `true`). The main call flow is shown below:

![eureka-service-consumer-update-sequence-chart.png](../../micro-services/images/eureka-service-consumer-update-sequence-chart.png)

## Summary

In real-world projects using the `Spring Cloud` stack, a rich set of open-source integrations wraps `Eureka` so seamlessly that it's easy to get everything running with just a couple of annotations and properties without ever looking under the hood. Walking through the core call flows of service registration and discovery gives us a much clearer understanding of how `Eureka` actually works.

---

References:

[Netflix Eureka](https://github.com/Netflix/eureka)

[Service Discovery in a Microservices Architecture](https://www.nginx.com/blog/service-discovery-in-a-microservices-architecture)
