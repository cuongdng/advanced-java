# How Redis Cluster Mode Works

## Interview Questions

Can you explain how Redis Cluster mode works? In Cluster mode, how are Redis keys routed/addressed? What distributed addressing algorithms exist? Are you familiar with consistent hashing?

## What the Interviewer Is Looking For

Years ago, if you wanted to run Redis across multiple nodes with each node storing a slice of the data, you had to **rely on middleware**—like `Codis` or `Twemproxy`. You read and wrote against the Redis middleware, and the middleware handled sharding and distributing your data across Redis instances on multiple machines.

Over the past few years, Redis kept evolving with new releases. Modern Redis Cluster mode lets you deploy multiple Redis instances across multiple machines, with each instance storing part of the data, while every Redis master instance can attach Redis slave instances—automatically ensuring that if a master dies, failover promotes a slave automatically.

Nowadays, on modern Redis versions, everyone uses Redis Cluster—Redis's natively supported cluster mode—so the interviewer is definitely going to fire off a few rapid-fire questions about Redis Cluster. Even if you haven't used Redis Cluster in production (plenty of folks used client/proxy solutions like Codis in the past), you at least need to have studied how Redis Cluster works.

If your data volume is small and your main goal is high concurrency and high performance—say your cache is just a few gigabytes and fits on a single machine—then replication is enough: one master with multiple slaves (how many slaves depends on your required read throughput), paired with a Sentinel cluster to ensure high availability for the master-slave setup.

Redis Cluster, on the other hand, targets **massive data + high concurrency + high availability**. Redis Cluster supports $N$ Redis master nodes, and each master node can attach multiple slave nodes. That way, the entire Redis deployment scales horizontally: if you need to cache a much larger dataset, you simply scale out horizontally with more master nodes, and each master node stores its share of the data.

## Deep Dive

### Introduction to Redis Cluster

-   Automatically shards data so each master holds a portion of the dataset
-   Provides built-in high availability so the cluster keeps running even when some masters become unavailable

In a Redis Cluster architecture, every Redis node opens two ports: for example, `6379`, plus another port offset by `+10000`, i.e., `16379`.

Port `16379` is used for inter-node communication—the **cluster bus**—handling failure detection, configuration updates, and failover authorization. The cluster bus uses a separate binary protocol, the `gossip` protocol, for efficient data exchange among nodes with minimal network bandwidth and processing overhead.

### Internal Inter-Node Communication Mechanism

#### Basic Communication Principles

There are two ways to maintain cluster metadata: centralized storage and the Gossip protocol. Redis Cluster nodes communicate using the `gossip` protocol.

**Centralized** maintenance stores cluster metadata (node info, failures, etc.) in a single centralized location. A classic example of centralized metadata storage is Apache `Storm` in the big-data world—a distributed real-time stream computation engine whose centralized metadata structure relies on ZooKeeper (a distributed coordination middleware) to store and maintain all metadata.

![zookeeper-centralized-storage](../../high-concurrency/images/zookeeper-centralized-storage.png)

Redis maintains cluster metadata the other way—via the `gossip` protocol. Every node keeps a copy of the metadata; whenever metadata changes on one node, it continuously propagates the updates to other nodes so they update their metadata too.

![Redis-gossip](../../high-concurrency/images/redis-gossip.png)

The **upside of centralized** metadata is timeliness for reads and updates: the instant metadata changes, it's updated in centralized storage, and other nodes see it immediately when they read. The **downside** is that all metadata update load hits one central spot, which can create pressure on the metadata store.

The **upside of gossip** is that metadata updates are spread out rather than concentrated in one place—update traffic trickles across all nodes, reducing load. The **downside** is propagation delay, meaning some operations across the cluster can experience slight lag.

-   `+10000` port: Every node has a dedicated port for inter-node communication equal to its service port plus 10000 (e.g., if it serves on `7001`, inter-node communication uses `17001`). Periodically, each node sends `ping` messages to several other nodes, and those nodes reply with `pong`.
-   Exchanged information: Includes failure info, node additions and removals, hash slot mappings, and more.

#### The Gossip Protocol

The gossip protocol includes several message types, such as `ping`, `pong`, `meet`, and `fail`.

-   `meet`: A node sends a `meet` message to a newly joining node to bring it into the cluster, after which the new node starts communicating with the other nodes.

```bash
Redis-trib.rb add-node
```

Under the hood, that command simply sends a gossip `meet` message to the new node, telling it to join our cluster.

-   `ping`: Every node frequently sends `ping` to other nodes, carrying its own state and its view of cluster metadata, exchanging metadata mutually via `ping`.
-   `pong`: The reply to `ping` and `meet`, carrying the node's own state and other info, and also used for broadcasting and updating cluster info.
-   `fail`: When a node determines another node has failed, it sends `fail` to the other nodes to notify them that the node has gone down.

#### Deep Dive into `ping` Messages

Because `ping` messages carry metadata, sending them too frequently can strain the network.

Each node sends 10 `ping`s per second, each time picking the 5 other nodes it has gone longest without communicating with. However, if a node notices communication lag with another node has reached `cluster_node_timeout / 2`, it sends a `ping` immediately so metadata exchange doesn't fall too far behind. For instance, if two nodes went 10 minutes without exchanging data, the cluster would suffer severe metadata inconsistency and run into trouble. Thus `cluster_node_timeout` is tunable: increasing it reduces `ping` frequency.

Each `ping` carries the sender's own node info along with info about 1/10 of the other nodes in the cluster for exchange—at minimum `3` other nodes and at most `total_nodes - 2` other nodes.

### Distributed Addressing Algorithms

-   Simple hash algorithm (causes massive cache rebuilding)
-   Consistent hashing algorithm (automatic cache migration) + virtual nodes (automatic load balancing)
-   Redis Cluster's hash slot algorithm

#### Hash Algorithm

When a key arrives, compute its hash value and take modulo by the number of nodes, routing it to a specific master node. As soon as one master node goes down, incoming requests compute modulo against the new count of remaining master nodes when trying to fetch data. That causes **the vast majority of incoming requests to miss the cache**, sending a massive flood of traffic straight into the database.

![hash](../../high-concurrency/images/hash.png)

#### Consistent Hashing Algorithm

Consistent hashing organizes the entire hash value space into a virtual ring arranged clockwise, then hashes each master node (using the server's IP or hostname) to place every node at a position on the hash ring.

When a key arrives, you first compute its hash to find its position on the ring, and then **"walk" clockwise** along the ring from that point—the first master node you encounter is where that key belongs.

With consistent hashing, if a node goes down, the only keys affected are those lying between the failed node and the previous node on the ring (the first node encountered walking counterclockwise); everything else is untouched. Adding a node works the exact same way.

However, when there are too few nodes, consistent hashing is prone to uneven node distribution, causing **cache hotspots**. To solve that hotspot issue, consistent hashing introduces **virtual nodes**: computing multiple hashes for each physical node and placing a virtual node at each resulting position. That achieves uniform data distribution and load balancing.

![consistent-hashing-algorithm](../../high-concurrency/images/consistent-hashing-algorithm.png)

#### Redis Cluster's Hash Slot Algorithm

Redis Cluster has a fixed total of `16384` hash slots. For each `key`, it computes the `CRC16` checksum and takes modulo `16384` to determine the key's hash slot.

Every master in Redis Cluster owns a subset of slots—for example, with 3 masters, each master holds roughly 5,000+ hash slots. Hash slots make adding and removing nodes effortless: to add a master, move some hash slots from existing masters over to it; to remove a master, move its hash slots to other masters. Moving hash slots is very cheap. Using client APIs, you can also force specific keys to land in the same hash slot via `hash tag`s.

If any machine goes down, the other two nodes are unaffected—because keys map to hash slots, not directly to machines.

![hash-slot](../../high-concurrency/images/hash-slot.png)

### How Redis Cluster Achieves High Availability and Failover

Redis Cluster's high-availability mechanism works almost identically to Sentinel.

#### Detecting Node Failure

If one node believes another node is down, that's `pfail` (**Possible Fail** / subjective failure). If multiple nodes agree that another node is down, that becomes `fail` (**objective failure**)—nearly identical to Sentinel's `sdown` and `odown`.

If a node fails to reply with `pong` within `cluster-node-timeout`, it is marked `pfail`.

Once a node marks another node `pfail`, it shares that in `gossip ping` messages to other nodes. If **more than half** of the master nodes mark it `pfail`, its state transitions to `fail`.

#### Filtering Slave Nodes

For a failed master node, one of its slave nodes is selected to take over as the new master.

Each slave node is checked for how long it has been disconnected from its master: if it exceeds `cluster-node-timeout * cluster-slave-validity-factor`, that slave is **disqualified** from being promoted to `master`.

#### Electing a Slave Node

Each eligible slave schedules an election delay based on its replication offset with the master: the larger the offset (meaning more data replicated), the earlier its election time, giving it priority in the election.

All master nodes participate in voting for the candidate slave. If a majority of master nodes (`N/2 + 1`) vote for a particular slave, the election succeeds and that slave is promoted to master.

The slave executes failover and switches into the master role.

#### Comparison with Sentinel

The entire flow looks very similar to Sentinel—which is why Redis Cluster is so powerful: it integrates replication and Sentinel functionality directly out of the box.
