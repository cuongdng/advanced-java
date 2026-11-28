# High-Concurrency Architecture

## [Message Queues](./mq-interview.md)

-   [Why use a message queue? What are the pros and cons of message queues? What are the pros and cons of Kafka, ActiveMQ, RabbitMQ, and RocketMQ?](./why-mq.md)
-   [How do you ensure high availability for a message queue?](./how-to-ensure-high-availability-of-message-queues.md)
-   [How do you prevent duplicate message consumption? (How do you guarantee idempotency in message consumption?)](./how-to-ensure-that-messages-are-not-repeatedly-consumed.md)
-   [How do you guarantee reliable delivery of messages? (How do you handle message loss?)](./how-to-ensure-the-reliable-transmission-of-messages.md)
-   [How do you guarantee message ordering?](./how-to-ensure-the-order-of-messages.md)
-   [How do you handle message queue latency and message expiration? What if the message queue fills up? How do you deal with millions of messages piling up for hours?](./mq-time-delay-and-expired-failure.md)
-   [If you were asked to design a message queue from scratch, how would you architect it? Walk through your design.](./mq-design.md)

## [Search Engines](./es-introduction.md)

-   [Can you explain Elasticsearch's distributed architecture (how does ES achieve distribution)?](./es-architecture.md)
-   [How does Elasticsearch write and query data under the hood? Can you explain Lucene and inverted indexes?](./es-write-query-search.md)
-   [How do you optimize Elasticsearch query performance at massive scale (billions of records)?](./es-optimizing-query-performance.md)
-   [What does an Elasticsearch production cluster deployment look like? Roughly how much data and how many shards does each index have?](./es-production-cluster.md)

## Caching

-   [How do you use caching in your projects? What consequences can improper cache usage cause?](./why-cache.md)
-   [What is the difference between Redis and Memcached? What is Redis's thread model? Why is single-threaded Redis much faster than multi-threaded Memcached?](./redis-single-thread-model.md)
-   [What data types does Redis support? When is each one best suited?](./redis-data-types.md)
-   [What expiration policies does Redis have? Can you implement LRU from scratch?](./redis-expiration-policies-and-lru.md)
-   [How do you ensure high concurrency and high availability in Redis? Can you explain Redis master-slave replication and Sentinel?](./how-to-ensure-high-concurrency-and-high-availability-of-redis.md)
-   [What persistence mechanisms does Redis offer? What are their pros and cons, and how do they work under the hood?](./redis-persistence.md)
-   [How does Redis Cluster work? How are keys routed in cluster mode? What distributed hashing algorithms exist, how does consistent hashing work, and how do you dynamically add or remove a node?](./redis-cluster.md)
-   [What are Redis cache avalanche, cache penetration, and cache breakdown? What happens if Redis goes down, and how should the system handle it?](./redis-caching-avalanche-and-caching-penetration.md)
-   [How do you guarantee dual-write consistency between cache and database?](./redis-consistence.md)
-   [What is the Redis concurrent contention problem and how do you solve it? Do you know the CAS pattern in Redis transactions?](./redis-cas.md)
-   [How is Redis deployed in production?](./redis-production-environment.md)
-   [Do you know how Redis rehashing works?](./redis-rehash.md)

## Database and Table Sharding

-   [Why do we need database and table sharding (how should you design the database layer for a high-concurrency system)? Which sharding middleware have you used, what are their pros and cons, and how do you perform vertical or horizontal sharding?](./database-shard.md)
-   [Suppose you have an unsharded system that needs sharding in the future—how do you design a smooth, dynamic transition?](./database-shard-method.md)
-   [How do you design a database and table sharding architecture that supports dynamic scaling?](./database-shard-dynamic-expand.md)
-   [How should primary key IDs be handled after sharding?](./database-shard-global-id-generate.md)

## Read-Write Separation

-   [How do you implement MySQL read-write separation? How does MySQL master-slave replication work? How do you solve MySQL master-slave replication lag?](./mysql-read-write-separation.md)

## High-Concurrency Systems

-   [How do you design a high-concurrency system?](./high-concurrency-design.md)
