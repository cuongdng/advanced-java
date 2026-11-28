# How to Ensure High Concurrency and High Availability of Redis

## Interview Questions

How do you ensure high concurrency and high availability in Redis? Can you explain how Redis master-slave replication works? Can you explain how Redis Sentinel works?

## What the Interviewer Is Looking For

Really, asking this question is testing you on: how much concurrency can a single Redis instance handle? If a single node can't take the load, how do you scale out to handle more concurrency? Can Redis go down? And since Redis *can* go down, how do you guarantee Redis stays highly available?

These are all issues you're guaranteed to face in real projects. If you've never thought about them, then honestly you haven't thought nearly enough about production systems.

## Deep Dive

If you're using Redis for caching, you have to think about how to add multiple machines to ensure high concurrency, and how to keep Redis from just dying outright when a node crashes—i.e., Redis high availability.

Because there's quite a lot to cover here, this topic is split into two sub-sections:

-   [Redis Master-Slave Architecture](./redis-master-slave.md)
-   [High Availability with Redis Sentinel](./redis-sentinel.md)

Redis achieves **high concurrency** primarily through a **master-slave architecture**—one master with multiple slaves. Generally speaking, that's plenty for many projects: a single master handles writes at tens of thousands of QPS, while multiple slaves handle reads, with multiple slave instances delivering 100,000+ QPS.

If you need to achieve high concurrency *and* hold massive amounts of data at the same time, then you need Redis Cluster. With Redis Cluster, you can achieve hundreds of thousands of read/write QPS.

For Redis high availability, if you deploy a master-slave architecture, adding Sentinel is all it takes—if any instance goes down, automatic master-slave failover kicks in.
