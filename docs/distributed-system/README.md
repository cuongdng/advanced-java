# Distributed Systems

## [Rapid-Fire Interview Questions](./distributed-system-interview.md)

## System Splitting

-   [Why split a system? How do you go about splitting a system? After splitting, can you skip Dubbo?](./why-dubbo.md)

## Distributed Service Frameworks

-   [Walk me through how Dubbo works. Can services still communicate if the service registry goes down?](./dubbo-operating-principle.md)
-   [What serialization protocols does Dubbo support? Explain Hessian's data structure. Do you know Protocol Buffers (PB)? Why is PB the fastest/most efficient?](./dubbo-serialization-protocol.md)
-   [What load balancing and cluster fault tolerance strategies does Dubbo offer? What about dynamic proxy strategies?](./dubbo-load-balancing.md)
-   [What is Dubbo's SPI philosophy?](./dubbo-spi.md)
-   [How do you implement service governance, service degradation (fallback), failure retries, and timeout retries with Dubbo?](./dubbo-service-management.md)
-   [How do you design idempotency for distributed service APIs (e.g., preventing duplicate deductions)?](./distributed-system-idempotency.md)
-   [How do you guarantee request ordering for distributed service APIs?](./distributed-system-request-sequence.md)
-   [How would you design a Dubbo-like RPC framework from scratch?](./dubbo-rpc-design.md)
-   [What does "P" mean in the CAP theorem?](./distributed-system-cap.md)

## Distributed Locks

-   [What are the common use cases for ZooKeeper?](./zookeeper-application-scenarios.md)
-   [How do you design a distributed lock using Redis? Can you build one using ZooKeeper? Between these two implementations, which one is more efficient?](./distributed-lock-redis-vs-zookeeper.md)

## Distributed Transactions

-   [Are you familiar with distributed transactions? How does your team solve distributed transaction problems? What happens in TCC if a network partition occurs? How does XA guarantee consistency?](./distributed-transaction.md)

## Distributed Sessions

-   [How do you implement distributed sessions in a clustered deployment?](./distributed-session.md)
