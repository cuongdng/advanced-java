# Complete Guide to Advanced Knowledge for Internet Java Engineers

[简体中文](./README.md) | English

[![stars](https://img.shields.io/github/stars/doocs/advanced-java?color=42b883&logo=github&style=flat-square&logoColor=ffffff)](https://github.com/doocs/advanced-java/stargazers)
[![forks](https://img.shields.io/github/forks/doocs/advanced-java?color=42b883&logo=github&style=flat-square&logoColor=ffffff)](https://github.com/doocs/advanced-java/network/members)
[![license](https://img.shields.io/github/license/doocs/advanced-java?color=42b883&style=flat-square&logo=homeassistantcommunitystore&logoColor=ffffff)](./LICENSE)
[![doocs](https://img.shields.io/badge/org-join%20us-42b883?style=flat-square&logo=homeassistantcommunitystore&logoColor=ffffff)](https://doocs.github.io/#/?id=how-to-join)

Most of the content in this project comes from Zhonghua Shishan (中华石杉), with copyright belonging to the original author. It covers topics across [High-Concurrency Architecture](#high-concurrency-architecture), [Distributed Systems](#distributed-systems), [High-Availability Architecture](#high-availability-architecture), [Microservices Architecture](#microservices-architecture), and [Massive Data Processing](#massive-data-processing). We have systematically organized this material to make it easy for readers to study and reference.

We are also actively updating our algorithms repository! If you are preparing for coding interviews or want to further sharpen your coding skills, feel free to Star and follow [doocs/leetcode](https://github.com/doocs/leetcode).

Before diving into this project, check out what technical interviewers have to say in [GitHub Discussions](https://github.com/doocs/advanced-java/discussions/9). We welcome all developers to share their thoughts and practical experiences in Discussions, and feel free to Star [doocs/advanced-java](https://github.com/doocs/advanced-java) to stay up to date with the latest changes.

## High-Concurrency Architecture

### [Message Queue](/docs/en/high-concurrency/mq-interview.md)

-   [Why use a message queue? What are the pros and cons of message queues? What are the pros and cons of Kafka, ActiveMQ, RabbitMQ, and RocketMQ?](/docs/en/high-concurrency/why-mq.md)
-   [How do you ensure high availability of a message queue?](/docs/en/high-concurrency/how-to-ensure-high-availability-of-message-queues.md)
-   [How do you ensure messages are not consumed repeatedly? (How do you ensure idempotency in message consumption?)](/docs/en/high-concurrency/how-to-ensure-that-messages-are-not-repeatedly-consumed.md)
-   [How do you ensure reliable message delivery? (How do you handle message loss?)](/docs/en/high-concurrency/how-to-ensure-the-reliable-transmission-of-messages.md)
-   [How do you ensure message ordering?](/docs/en/high-concurrency/how-to-ensure-the-order-of-messages.md)
-   [How do you solve message queue latency and message expiration issues? What do you do when the message queue is full? If millions of messages pile up for hours, how do you resolve it?](/docs/en/high-concurrency/mq-time-delay-and-expired-failure.md)
-   [If you were asked to build a message queue from scratch, how would you design its architecture? Walk through your approach.](/docs/en/high-concurrency/mq-design.md)

### [Search Engine](/docs/en/high-concurrency/es-introduction.md)

-   [Can you explain the distributed architecture principles of Elasticsearch (how ES achieves distribution)?](/docs/en/high-concurrency/es-architecture.md)
-   [How does writing data to ES work? How does querying data in ES work? Tell us about the underlying Lucene? Are you familiar with inverted indexes?](/docs/en/high-concurrency/es-write-query-search.md)
-   [How do you improve query performance in ES when data volume is huge (at the billions scale)?](/docs/en/high-concurrency/es-optimizing-query-performance.md)
-   [What does an ES production cluster deployment architecture look like? Roughly how much data per index, and roughly how many shards per index?](/docs/en/high-concurrency/es-production-cluster.md)

### Cache

-   [How is caching used in your projects? What consequences can improper cache usage cause?](/docs/en/high-concurrency/why-cache.md)
-   [What are the differences between Redis and Memcached? What is Redis's thread model? Why is single-threaded Redis much faster than multi-threaded Memcached?](/docs/en/high-concurrency/redis-single-thread-model.md)
-   [What data types does Redis support, and which scenarios is each best suited for?](/docs/en/high-concurrency/redis-data-types.md)
-   [What expiration policies does Redis have? Can you write an LRU implementation by hand?](/docs/en/high-concurrency/redis-expiration-policies-and-lru.md)
-   [How do you ensure high concurrency and high availability in Redis? Can you explain Redis master-slave replication and Sentinel principles?](/docs/en/high-concurrency/how-to-ensure-high-concurrency-and-high-availability-of-redis.md)
-   [What does the Redis master-slave architecture look like?](/docs/en/high-concurrency/redis-master-slave.md)
-   [How does a Redis Sentinel cluster achieve high availability?](/docs/en/high-concurrency/redis-sentinel.md)
-   [What persistence mechanisms does Redis have? What are the pros and cons of each, and how do they work under the hood?](/docs/en/high-concurrency/redis-persistence.md)
-   [How does Redis Cluster mode work? In cluster mode, how are Redis keys addressed? What distributed addressing algorithms exist? Are you familiar with consistent hashing, and how nodes are added or removed dynamically?](/docs/en/high-concurrency/redis-cluster.md)
-   [Do you know what Redis cache avalanche, cache penetration, and cache breakdown are? What happens if Redis crashes, how should the system cope, and how do you handle cache penetration?](/docs/en/high-concurrency/redis-caching-avalanche-and-caching-penetration.md)
-   [How do you ensure dual-write consistency between cache and database?](/docs/en/high-concurrency/redis-consistence.md)
-   [What is the Redis concurrent contention problem, how do you solve it, and do you know the CAS approach with Redis transactions?](/docs/en/high-concurrency/redis-cas.md)
-   [How is Redis deployed in a production environment?](/docs/en/high-concurrency/redis-production-environment.md)
-   [Are you familiar with how Redis rehash works?](/docs/en/high-concurrency/redis-rehash.md)

### Database and Table Sharding

-   [Why shard databases and tables (how should you design the database layer for a high-concurrency system)? Which sharding middleware have you used, what are their pros and cons, and how did you perform vertical or horizontal sharding?](/docs/en/high-concurrency/database-shard.md)
-   [Suppose you have an unsharded system today that needs sharding later—how do you design a smooth, dynamic migration to a sharded database and tables?](/docs/en/high-concurrency/database-shard-method.md)
-   [How do you design a database/table sharding solution that supports dynamic scaling out and scaling in?](/docs/en/high-concurrency/database-shard-dynamic-expand.md)
-   [How do you handle primary key IDs after database and table sharding?](/docs/en/high-concurrency/database-shard-global-id-generate.md)

### Read-Write Separation

-   [How do you implement MySQL read-write separation? How does MySQL master-slave replication work? How do you handle MySQL replication lag?](/docs/en/high-concurrency/mysql-read-write-separation.md)

### High-Concurrency Systems

-   [How do you design a high-concurrency system?](/docs/en/high-concurrency/high-concurrency-design.md)

## Distributed Systems

### [Rapid-Fire Interview Questions](/docs/en/distributed-system/distributed-system-interview.md)

### System Splitting

-   [Why split a system? How do you split a system? Can you split a system without using Dubbo?](/docs/en/distributed-system/why-dubbo.md)

### Distributed Service Framework

-   [How does Dubbo work? Can services still communicate if the registry center goes down?](/docs/en/distributed-system/dubbo-operating-principle.md)
-   [What serialization protocols does Dubbo support? Describe Hessian's data structure. Do you know Protobuf (PB), and why is PB the most efficient?](/docs/en/distributed-system/dubbo-serialization-protocol.md)
-   [What load balancing and cluster fault tolerance strategies does Dubbo offer? What about dynamic proxy strategies?](/docs/en/distributed-system/dubbo-load-balancing.md)
-   [What is Dubbo's SPI design philosophy?](/docs/en/distributed-system/dubbo-spi.md)
-   [How do you implement service governance, service degradation, failure retries, and timeout retries based on Dubbo?](/docs/en/distributed-system/dubbo-service-management.md)
-   [How do you design idempotency for distributed service interfaces (e.g., preventing duplicate charges)?](/docs/en/distributed-system/distributed-system-idempotency.md)
-   [How do you guarantee request ordering for distributed service interfaces?](/docs/en/distributed-system/distributed-system-request-sequence.md)
-   [How would you design a Dubbo-like RPC framework yourself?](/docs/en/distributed-system/dubbo-rpc-design.md)
-   [What is the "P" in the CAP theorem?](/docs/en/distributed-system/distributed-system-cap.md)

### Distributed Locks

-   [What are the application scenarios of Zookeeper?](/docs/en/distributed-system/zookeeper-application-scenarios.md)
-   [How do you design a distributed lock with Redis? Can you use Zookeeper instead? Which implementation is more efficient?](/docs/en/distributed-system/distributed-lock-redis-vs-zookeeper.md)

### Distributed Transactions

-   [Are you familiar with distributed transactions? How do you solve distributed transaction issues? What happens if TCC encounters network failures? How does XA guarantee consistency?](/docs/en/distributed-system/distributed-transaction.md)

### Distributed Sessions

-   [How do you implement distributed sessions in a clustered deployment?](/docs/en/distributed-system/distributed-session.md)

## High-Availability Architecture

-   [Introduction to Hystrix](/docs/en/high-availability/hystrix-introduction.md)
-   [E-Commerce Product Detail Page System Architecture](/docs/en/high-availability/e-commerce-website-detail-page-architecture.md)
-   [Resource Isolation via Hystrix Thread Pools](/docs/en/high-availability/hystrix-thread-pool-isolation.md)
-   [Resource Isolation via Hystrix Semaphores](/docs/en/high-availability/hystrix-semphore-isolation.md)
-   [Fine-Grained Control of Hystrix Isolation Strategies](/docs/en/high-availability/hystrix-execution-isolation.md)
-   [Deep Dive into Hystrix Execution Internals](/docs/en/high-availability/hystrix-process.md)
-   [Optimizing Batch Product Query Interfaces with Hystrix Request Cache](/docs/en/high-availability/hystrix-request-cache.md)
-   [Local Cache-Based Fallback Mechanism](/docs/en/high-availability/hystrix-fallback.md)
-   [Deep Dive into Hystrix Circuit Breaker Execution Principles](/docs/en/high-availability/hystrix-circuit-breaker.md)
-   [Deep Dive into Hystrix Thread Pool Isolation and Interface Rate Limiting](/docs/en/high-availability/hystrix-thread-pool-current-limiting.md)
-   [Protecting Service Interface Calls Against Timeouts via the Timeout Mechanism](/docs/en/high-availability/hystrix-timeout.md)

### High-Availability Systems

-   How do you design a high-availability system?

### Rate Limiting

-   [How do you implement rate limiting? How have you done it in production? Walk through a concrete implementation.](/docs/en/high-concurrency/how-to-limit-current.md)

### Circuit Breaking

-   How do you perform circuit breaking?
-   What circuit-breaking frameworks exist, and how do they work under the hood?
-   [How do you choose a circuit-breaking framework? Sentinel or Hystrix?](/docs/en/high-availability/sentinel-vs-hystrix.md)

### Service Degradation (Fallback)

-   How do you perform service degradation?

## Microservices Architecture

-   [The Microservices Architecture section is an extra addition that will be updated as time permits—contributions from readers are welcome](https://github.com/doocs/advanced-java)
-   [Microservices Architecture Overview](/docs/en/micro-services/microservices-introduction.md)
-   [Migrating from a Monolithic Architecture to a Microservices Architecture](/docs/en/micro-services/migrating-from-a-monolithic-architecture-to-a-microservices-architecture.md)
-   [Event-Driven Data Management for Microservices](/docs/en/micro-services/event-driven-data-management-for-microservices.md)
-   [Choosing a Microservices Deployment Strategy](/docs/en/micro-services/choose-microservice-deployment-strategy.md)
-   [Advantages and Disadvantages of Microservices Architecture](/docs/en/micro-services/advantages-and-disadvantages-of-microservice.md)

### Spring Cloud Microservices Architecture

-   [What are microservices, and how do microservices communicate independently with one another?](/docs/en/micro-services/what's-microservice-how-to-communicate.md)
-   What are the differences between Spring Cloud and Dubbo?
-   Share your understanding of Spring Boot vs. Spring Cloud.
-   What is service circuit breaking, and what is service degradation?
-   What are the pros and cons of microservices, and what pitfalls have you hit in production?
-   [What technologies make up the microservices tech stack?](/docs/en/micro-services/micro-services-technology-stack.md)
-   [Microservices Governance Strategies](/docs/en/micro-services/micro-service-governance.md)
-   Both Eureka and Zookeeper provide service registration and discovery—how do they differ?
-   [Walk through the main invocation flow of the Eureka service discovery component.](/docs/en/micro-services/how-eureka-enable-service-discovery-and-service-registration.md)
-   ......

## Massive Data Processing

-   [How do you find identical URLs from a massive set of URLs?](/docs/en/big-data/find-common-urls.md)
-   [How do you find high-frequency words from massive data?](/docs/en/big-data/find-top-100-words.md)
-   [How do you find the IP address that visited Baidu the most on a given day?](/docs/en/big-data/find-top-1-ip.md)
-   [How do you find non-repeating integers in massive data?](/docs/en/big-data/find-no-repeat-number.md)
-   [How do you check whether a number exists in massive data?](/docs/en/big-data/find-a-number-if-exists.md)
-   [How do you find the hottest query strings?](/docs/en/big-data/find-hotest-query-string.md)
-   [How do you count distinct phone numbers?](/docs/en/big-data/count-different-phone-numbers.md)
-   [How do you find the median among 500 million numbers?](/docs/en/big-data/find-mid-value-in-500-millions.md)
-   [How do you sort query strings by frequency?](/docs/en/big-data/sort-the-query-strings-by-counts.md)
-   [How do you find the top 500 numbers?](/docs/en/big-data/find-rank-top-500-numbers.md)
-   [What are the common patterns for Top-K problems in big data?](/docs/en/big-data/topk-problems-and-solutions.md)

## Stars Trend

<a href="https://github.com/doocs/advanced-java/stargazers" target="_blank"><img src="./images/starcharts.svg" alt="Stargazers over time" /></a>

Note: This trend chart is automatically updated on a schedule by [actions-starcharts](https://github.com/MaoLongLong/actions-starcharts), created by [@MaoLongLong](https://github.com/maolonglong).

---

## Featured Projects by Doocs Community

The Doocs technical community is dedicated to building a comprehensive, continuously growing learning ecosystem for developers! Here are some featured projects under Doocs—feel free to follow and support them.

| #   | Project                                                           | Description                                                                                                                                      | Popularity                                                                                                                      |
| --- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| 1   | [advanced-java](https://github.com/doocs/advanced-java)           | Complete guide to advanced knowledge for internet Java engineers: high concurrency, distributed systems, high availability, microservices, and massive data processing. | ![](https://badgen.net/github/stars/doocs/advanced-java) <br>![](https://badgen.net/github/forks/doocs/advanced-java)           |
| 2   | [leetcode](https://github.com/doocs/leetcode)                     | Solutions in multiple programming languages for LeetCode, *Coding Interviews (2nd Ed.)*, and *Cracking the Coding Interview (6th Ed.)*.          | ![](https://badgen.net/github/stars/doocs/leetcode) <br>![](https://badgen.net/github/forks/doocs/leetcode)                     |
| 3   | [source-code-hunter](https://github.com/doocs/source-code-hunter) | Source code analysis of widely used internet middleware and frameworks.                                                                          | ![](https://badgen.net/github/stars/doocs/source-code-hunter) <br>![](https://badgen.net/github/forks/doocs/source-code-hunter) |
| 4   | [jvm](https://github.com/doocs/jvm)                               | Summary of Java Virtual Machine (JVM) internals and underlying principles.                                                                       | ![](https://badgen.net/github/stars/doocs/jvm) <br>![](https://badgen.net/github/forks/doocs/jvm)                               |
| 5   | [coding-interview](https://github.com/doocs/coding-interview)     | Collection of coding interview problems, including *Sword to Offer* and *Beauty of Programming*.                                                 | ![](https://badgen.net/github/stars/doocs/coding-interview) <br>![](https://badgen.net/github/forks/doocs/coding-interview)     |
| 6   | [md](https://github.com/doocs/md)                                 | A clean, minimalist WeChat Markdown editor.                                                                                                      | ![](https://badgen.net/github/stars/doocs/md) <br>![](https://badgen.net/github/forks/doocs/md)                                 |
| 7   | [technical-books](https://github.com/doocs/technical-books)       | A curated list of technical books worth reading.                                                                                                 | ![](https://badgen.net/github/stars/doocs/technical-books) <br>![](https://badgen.net/github/forks/doocs/technical-books)       |

## Contributors

Thanks to all the friends who have contributed to the [Doocs technical community](https://github.com/doocs)! [Click here to join and help maintain the project](https://doocs.github.io/#/?id=how-to-join).

<!-- ALL-CONTRIBUTORS-LIST: START - Do not remove or modify this section -->

<a href="https://opencollective.com/doocs/contributors.svg?width=890&button=true"><img src="https://opencollective.com/doocs/contributors.svg?width=890&button=false" /></a>

<!-- ALL-CONTRIBUTORS-LIST: END -->
