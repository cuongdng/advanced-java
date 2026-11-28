# Rapid-Fire Distributed Systems Interview Questions

Some engineers come from traditional industries or outsourcing projects, where they worked at smaller companies and the tech stack stayed relatively simple. One common gap they share is that they've barely worked with distributed systems. Nowadays, internet companies almost universally build distributed business systems—though most teams aren't building low-level distributed infrastructure like Hadoop HDFS (distributed storage), Hadoop MapReduce / Spark (distributed computing), or Storm (distributed stream processing).

A distributed business system simply means taking a large monolithic Java application and splitting it into **multiple subsystems** that call one another to form a cohesive whole. Suppose you previously built an OA (Office Automation) system containing an authorization module, an employee module, a leave-request module, and a finance module—all in a single project, where modules called each other directly and everything was deployed on one machine. Now, if you split it up, you get 4 separate systems—an authorization system, an employee system, a leave system, and a finance system—4 separate projects deployed on 4 different machines. When a request comes in, the employee system calls the authorization system, the leave system, and the finance system. Each of the 4 systems completes its own piece of work, and only after all 4 finish is the request considered complete.

![simple-distributed-system-oa](../../distributed-system/images/simple-distributed-system-oa.png)

> Spring Cloud has gained a lot of momentum and popularity in recent years, though it's still catching on in many places while Dubbo remains widely adopted in production. That's why we'll focus primarily on Dubbo here.

An interviewer might hit you with the following questions:

## Why Split a System?

-   Why split a system into distributed services? How do you go about splitting a system? Can you skip Dubbo after splitting? What's the difference between Dubbo and Thrift?

## Distributed Service Frameworks

-   Walk me through how Dubbo works. Can services still communicate if the service registry goes down?
-   What serialization protocols does Dubbo support? Explain Hessian's data structure. Do you know Protocol Buffers (PB)? Why is PB the fastest/most efficient?
-   What load balancing and high-availability (cluster fault tolerance) strategies does Dubbo offer? What about dynamic proxy strategies?
-   What is Dubbo's SPI philosophy?
-   How do you implement service governance, service degradation (fallback), failure retries, and timeout retries with Dubbo?
-   How do you design idempotency for distributed service APIs (e.g., preventing duplicate deductions)?
-   How do you guarantee request ordering for distributed service APIs?
-   How would you design a Dubbo-like RPC framework from scratch?

## Distributed Locks

-   How do you design a distributed lock using Redis? Can you build one using ZooKeeper? Between these two implementations, which one is more efficient?

## Distributed Transactions

-   Are you familiar with distributed transactions? How does your team handle them? What happens in TCC if a network partition occurs? How does XA guarantee consistency?

## Distributed Sessions

-   How do you implement distributed sessions in a clustered deployment?
