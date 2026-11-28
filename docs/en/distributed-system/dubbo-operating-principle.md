# How Dubbo Works

## Interview Questions

Walk me through how Dubbo works. Can services still communicate if the service registry goes down? Explain the flow of a single RPC request.

## What the Interviewer Is Looking For

With MQ, ES, Redis, and Dubbo, interviewers usually start with **conceptual and architectural principles**—like Kafka's high-availability architecture, Elasticsearch's distributed architecture, Redis's threading model, or how Dubbo works under the hood. Next come production issues you might hit after introducing each technology. Finally, they'll throw in something comprehensive like system design—design an MQ, design a search engine, design a cache, design an RPC framework, and so on.

Once the conversation shifts to distributed systems, Dubbo is naturally the first focal point, since it's the de facto RPC framework standard in a huge number of companies. You can even build an entire microservices architecture on top of Dubbo (though it requires quite a bit of custom glue code).

Of course, Spring Cloud became super hot recently and many companies are moving toward it, since Spring Cloud gives you the full all-in-one microservices suite out of the box. Still, plenty of companies rely on Dubbo in production, so Dubbo remains a prime interview topic—especially since Alibaba revitalized open-source community maintenance and donated Dubbo to the Apache Software Foundation, giving it solid staying power going forward.

When talking about Dubbo, the interviewer naturally starts with its core principles: explain the layered architecture powering Dubbo's distributed RPC calls, and walk through how Dubbo executes a single RPC request from start to finish.

## Deep Dive

### Dubbo's Layered Architecture

-   **Layer 1 — `service` layer**: The interface layer, implemented by service providers and called by service consumers.
-   **Layer 2 — `config` layer**: The configuration layer, responsible for configuring all aspects of Dubbo.
-   **Layer 3 — `proxy` layer**: The service proxy layer. Dubbo generates proxies for both the consumer and the provider, and network communication happens transparently through these proxies.
-   **Layer 4 — `registry` layer**: The service registry layer, handling service registration and discovery.
-   **Layer 5 — `cluster` layer**: The cluster layer, encapsulating routing and load balancing across multiple service providers to present multiple instances as a single unified service.
-   **Layer 6 — `monitor` layer**: The monitoring layer, tracking RPC call counts and invocation latency.
-   **Layer 7 — `protocol` layer**: The remote invocation layer, encapsulating RPC call semantics.
-   **Layer 8 — `exchange` layer**: The information exchange layer, encapsulating request-response patterns and converting synchronous calls to asynchronous ones.
-   **Layer 9 — `transport` layer**: The network transport layer, abstracting MINA and Netty behind a unified interface.
-   **Layer 10 — `serialize` layer**: The data serialization layer.

### Execution Flow

-   **Step 1**: The provider registers its services with the service registry.
-   **Step 2**: The consumer subscribes to services from the registry, and the registry pushes/notifies the consumer of registered provider addresses.
-   **Step 3**: The consumer invokes the provider directly.
-   **Step 4**: Both the consumer and provider asynchronously report metrics to the monitoring center.

![dubbo-operating-principle](../../distributed-system/images/dubbo-operating-principle.png)

### Can Services Still Communicate If the Registry Goes Down?

Yes. When the consumer initializes, it **pulls and caches provider addresses and metadata locally**. As a result, even if the registry goes down, existing consumers and providers can continue communicating using that local cache.
