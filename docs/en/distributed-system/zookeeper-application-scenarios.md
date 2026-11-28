# ZooKeeper Use Cases

## Interview Questions

What are the common use cases for ZooKeeper?

## What the Interviewer Is Looking For

Now that we're in the distributed systems section, once the interviewer finishes quizzing you on Dubbo and confirms you understand distributed service / RPC frameworks, they'll naturally pivot to other core distributed-systems topics.

Distributed locks are super common—if you build Java distributed systems, you'll inevitably run into scenarios that need them, and one of the most classic ways to build a distributed lock is with ZooKeeper.

Honestly, asking this question is mostly a quick sanity check on whether you know ZooKeeper, since ZooKeeper is such a foundational building block in distributed systems. And the standard opener is always: what are ZooKeeper's use cases? They want to see if you know the core scenarios—though if they want to, they can drill *very* deep into ZooKeeper internals from here.

## Deep Dive

Broadly speaking, ZooKeeper is used in the following scenarios—here are the key ones you should be ready to rattle off:

-   Distributed coordination
-   Distributed locks
-   Metadata / configuration management
-   High Availability (HA)

### Distributed Coordination

This is a classic ZooKeeper pattern. Say System A sends a message to a message queue, and System B consumes and processes it. How does System A know when System B has finished processing? You can use ZooKeeper to coordinate across distributed systems: after System A sends the request, it **registers a watcher on a specific znode** in ZooKeeper. Once System B finishes its work, it updates that znode's value, and System A immediately receives a notification—problem solved cleanly.

![zookeeper-distributed-coordination](../../distributed-system/images/zookeeper-distributed-coordination.png)

### Distributed Locks

For example, suppose two modification requests arrive concurrently for the same piece of data on two different machines, and only one machine may execute at a time before the other proceeds. Here you can use a ZooKeeper distributed lock: the first machine receives the request and acquires the lock in ZooKeeper by creating a specific znode, then performs its update. Meanwhile, the second machine **tries to create** the same znode, fails because it already exists, and waits until the first machine finishes and releases the lock before taking its turn.

![zookeeper-distributed-lock-demo](../../distributed-system/images/zookeeper-distributed-lock-demo.png)

### Metadata / Configuration Management

ZooKeeper is widely used to manage configuration and metadata for distributed systems—Kafka, Storm, and many others rely on ZooKeeper for cluster metadata and configuration management. Even Dubbo supports ZooKeeper as its service registry, right?

![zookeeper-meta-data-manage](../../distributed-system/images/zookeeper-meta-data-manage.png)

### High Availability (HA)

This is everywhere in big data infrastructure: Hadoop, HDFS, YARN, and similar systems build their HA mechanisms on ZooKeeper. Typically, a **critical process runs in an active-standby pair**: if the active process crashes, ZooKeeper immediately detects the failure (via ephemeral znode expiration) and triggers failover to the standby process.

![zookeeper-active-standby](../../distributed-system/images/zookeeper-active-standby.png)
