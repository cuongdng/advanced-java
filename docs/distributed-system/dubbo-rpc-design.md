# Designing a Dubbo-Like RPC Framework

## Interview Questions

How would you design a Dubbo-like RPC framework yourself?

## What the Interviewer Is Looking For

Honestly, asking this question is just like asking how you'd design a message queue from scratch. The interviewer is testing two things:

-   Whether you deeply understand the internals of an existing RPC framework.
-   Whether you can think holistically about system design and architect an RPC framework end-to-end.

## Deep Dive

If you get hit with this question, don't freeze up or wave the white flag. In an interview prep guide like this, I can't walk you through every line of Kafka or Dubbo source code—and even if I did, it would take at least a month to truly absorb.

So here's my advice: whenever you face a "design X from scratch" question, start from the architecture of a framework you already know. Walk through how you'd design it by modeling after Dubbo's principles. Remember Dubbo's layered architecture and roughly what each layer does? Use that exact mental roadmap to lay out a clear design. At minimum, you won't blank out—and you'll instantly stand out from candidates who freeze and say nothing.

Here's a clean, straightforward baseline structure you can give:

-   **Service Registration**: First, providers need somewhere to register themselves, right? So you need a **service registry** storing metadata and addresses for each service—you can build that with **ZooKeeper**.
-   **Service Discovery**: Next, consumers pull the target service's provider list from the registry, since each service likely runs across multiple machines.
-   **Dynamic Proxy on the Consumer**: Then the consumer invokes a call. How? Using a **dynamic proxy**! You obtain a local proxy implementing the Java interface, and behind the scenes that proxy looks up the target provider's network address.
-   **Load Balancing**: Which machine do you send the request to? You plug in a **load balancing algorithm**—at the simplest level, random or round-robin.
-   **Network Transport & Serialization**: Once a target machine is selected, you send the request over the wire. Two questions here: how do you send it? **Netty** with NIO! What format do you send? **Hessian** serialization (or Protobuf, etc.)! Off goes the request.
-   **Dynamic Proxy on the Provider**: On the server side, you likewise generate a dynamic proxy (or server-side invoker) for your service, listen on a network port, and when a request arrives, deserialize it and invoke the corresponding local service method.

That gives you a clean, end-to-end baseline blueprint for an RPC framework. Never mind how deep your low-level chops go—being able to lay out this clear end-to-end architecture right off the bat already puts you in great shape.
