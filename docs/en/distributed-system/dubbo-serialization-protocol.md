# Dubbo Serialization and Communication Protocols

## Interview Questions

What communication protocols does Dubbo support? What serialization protocols does it support? Explain Hessian's data structure. Do you know Protocol Buffers (PB)? Why is PB the fastest/most efficient?

## What the Interviewer Is Looking For

In the previous question, explaining Dubbo's basic operating principles is mandatory—you at least need to know Dubbo's layers and the basic RPC lifecycle: registration, discovery, and invocation.

Next, the interviewer will dig deeper into the underlying mechanics. A natural first follow-up is serialization and transport protocols: how do those RPC calls actually travel over the wire?

## Deep Dive

**Serialization** is the process of converting data structures or objects into a binary byte stream, while **deserialization** is the reverse process of reconstructing data structures or objects from that binary byte stream.

![serialize-deserialize](../../distributed-system/images/serialize-deserialize.png)

### Communication Protocols Supported by Dubbo

-   **Dubbo protocol (`dubbo://`)**

This is the **default** protocol: a single persistent (long-lived) connection using NIO asynchronous communication with Hessian as the serialization protocol. It's designed for scenarios with small payloads (each request under 100 KB), very high concurrency, and far more service consumers than service providers.

To support high concurrency—say, you only have a few provider machines, while hundreds of consumer machines make hundreds of millions of calls per day—a persistent connection is ideal. Each consumer holds a single long-lived connection to a provider (maybe just 100 connections total), and NIO async communication over those persistent connections easily handles massive concurrency.

Put simply, a **persistent (long-lived) connection** lets you keep sending requests continuously once the TCP connection is established, without reconnecting every time.

![dubbo-keep-connection](../../distributed-system/images/dubbo-keep-connection.png)

By contrast, a **short-lived connection** has to establish a fresh connection before every single request.

![dubbo-not-keep-connection](../../distributed-system/images/dubbo-not-keep-connection.png)

-   **RMI protocol (`rmi://`)**

Uses the JDK's standard `java.rmi.*` implementation with blocking short-lived connections and standard Java serialization. Multiple short-lived connections work when consumer and provider counts are roughly balanced, and it's suited for file transfers, though rarely used in practice.

-   **Hessian protocol (`hessian://`)**

The Hessian 1 protocol integrates with Hessian services. Underneath, it uses HTTP transport, exposes services via Servlets, and embeds Jetty by default in Dubbo. It uses Hessian serialization over multiple short-lived connections, suited for cases where providers outnumber consumers or for file transfers, though also rarely used.

-   **HTTP protocol (`http://`)**

An HTTP form-based remote invocation protocol implemented via Spring's `HttpInvoker`, using form serialization.

-   **Thrift protocol (`thrift://`)**

Dubbo's Thrift protocol extends the native Thrift protocol by adding extra header metadata such as service name and magic number.

-   **WebService (`webservice://`)**

A WebService remote invocation protocol built on Apache CXF's `frontend-simple` and `transports-http`, using SOAP text serialization.

-   **Memcached protocol (`memcached://`)**

An RPC protocol built on top of Memcached.

-   **Redis protocol (`redis://`)**

An RPC protocol built on top of Redis.

-   **REST protocol (`rest://`)**

REST invocation support built on the standard Java REST API—JAX-RS 2.0 (Java API for RESTful Web Services).

-   **gRPC protocol (`grpc://`)**

Supported since Dubbo 2.7.5. If you want HTTP/2 transport or want to leverage gRPC capabilities like streaming, backpressure, and reactive programming, you can enable the gRPC protocol.

### Serialization Protocols Supported by Dubbo

Dubbo supports multiple serialization protocols including Hessian, Java binary serialization, JSON, and SOAP text serialization—with **Hessian** as the default.

### Hessian's Data Structure

Hessian's object serialization mechanism has 8 primitive types:

-   Raw binary data
-   `boolean`
-   64-bit `date` (64-bit millisecond timestamp)
-   64-bit `double`
-   32-bit `int`
-   64-bit `long`
-   `null`
-   UTF-8 encoded `string`

It also includes 3 recursive types:

-   `list` for lists and arrays
-   `map` for maps and dictionaries
-   `object` for objects

And one special type:

-   `ref`: used to represent references to shared objects.

### Why Is Protocol Buffers (PB) So Efficient?

PB owes its exceptional performance to two main factors: **First**, it uses the `proto` compiler to generate optimized serialization and deserialization code automatically, making it blazingly fast—roughly `20–100x` faster than `XML` and `JSON`. **Second**, it achieves excellent data compactness, meaning the serialized payload size is tiny. Smaller payloads directly translate to lower bandwidth consumption and faster network transmission.
