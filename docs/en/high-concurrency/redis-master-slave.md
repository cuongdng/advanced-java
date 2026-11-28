# Redis Master-Slave Architecture

A single Redis instance can handle anywhere from ten thousand to several tens of thousands of QPS. For caching, it's typically used to support **high-concurrency reads**. That's why we structure it as a master-slave architecture: one master and multiple slaves. The master handles writes and replicates data to the slave nodes, while the slave nodes handle reads. All **read requests go exclusively to the slave nodes**. That also makes it effortless to scale horizontally and **support high-concurrency reads**.

![Redis-master-slave](../../high-concurrency/images/redis-master-slave.png)

Redis replication -> Master-slave architecture -> Read-write separation -> Horizontal scaling for high-concurrency reads

## Core Mechanisms of Redis Replication

-   Redis replicates data to slave nodes **asynchronously**; however, starting in Redis 2.8, slave nodes periodically acknowledge the amount of data they have replicated each cycle;
-   A single master node can be configured with multiple slave nodes;
-   Slave nodes can also connect to other slave nodes;
-   When a slave node performs replication, it does not block the master node's normal operations;
-   When a slave node performs replication, it does not block queries against itself either—it keeps serving requests using the old dataset. However, once replication finishes, it must delete the old dataset and load the new one, during which time it briefly pauses serving external requests;
-   Slave nodes are primarily used for horizontal scaling and read-write separation—adding more slave nodes increases read throughput.

Note: if you adopt a master-slave architecture, it is strongly recommended that you **enable** [persistence](./redis-persistence.md) on the master node. Do not rely on slave nodes as a hot backup for the master's data—because if you turn off persistence on the master, and the master crashes and restarts with empty data, replication could end up wiping the data on all the slave nodes as well.

In addition, you still need proper backup strategies for the master. Just in case all local files are lost, you can grab an RDB snapshot from backups to restore the master, **ensuring it has data when it starts up**. Even with the [high-availability mechanism](./redis-sentinel.md) explained next—where a slave node can automatically take over for the master—Sentinel might not have detected the master failure yet before the master auto-restarts, which could still wipe all the slave nodes' data.

## Core Principles of Redis Master-Slave Replication

When a slave node starts up, it sends a `PSYNC` command to the master node.

If this is the first time the slave node connects to the master node, it triggers a `full resynchronization`. The master spawns a background thread to start generating an `RDB` snapshot file, while buffering all new write commands received from clients in memory. Once the `RDB` file is generated, the master sends the `RDB` to the slave. The slave first **writes it to local disk and then loads it from local disk into memory**, after which the master sends the buffered write commands from memory to the slave, and the slave replays them to sync up. If a slave node drops its connection to the master due to a network glitch, it automatically reconnects, and after reconnecting the master only replicates the missing portion of data to the slave.

![Redis-master-slave-replication](../../high-concurrency/images/redis-master-slave-replication.png)

### Resumable Master-Slave Replication

Since Redis 2.8, master-slave replication supports resuming from a breakpoint. If the network connection drops mid-replication, replication can pick up right where it left off instead of re-copying everything from scratch.

The master node maintains an in-memory backlog, and both master and slave store a `replica offset` along with a `master run id`; the offset tracks positions within the backlog. If the network connection between master and slave drops, the slave asks the master to resume replication from the previous `replica offset`. If the corresponding offset isn't found in the backlog, a `full resynchronization` is executed instead.

> Locating a master node solely by `host + ip` isn't reliable: if the master node restarts or its data changes, the slave node needs the distinct `run id` to tell them apart.

### Diskless Replication

The master creates the `RDB` directly in memory and streams it straight to the slave without ever touching its own local disk. You just enable `repl-diskless-sync yes` in the configuration file.

```bash
repl-diskless-sync yes

# Wait 5s before starting replication so more slaves have time to reconnect
repl-diskless-sync-delay 5
```

### Handling Expired Keys

Slaves never expire keys on their own—they wait for the master to expire them. Whenever the master expires a key or evicts a key via LRU, it simulates a `DEL` command and sends it to the slaves.

## Full Replication Workflow

When a slave node starts up, it saves the master node's info locally—including the master's `host` and `ip`—but replication hasn't started yet.

Inside the slave node, a scheduled task runs every second to check whether there is a new master node to connect to and replicate from. If found, it opens a socket network connection to the master node. Then the slave sends a `PING` command to the master. If the master has `requirepass` configured, the slave must send the `masterauth` password for authentication. The master performs a **full replication on the first sync**, sending all data to the slave node. Afterward, the master continuously replicates incoming write commands to the slave asynchronously.

![Redis-master-slave-replication-detail](../../high-concurrency/images/redis-master-slave-replication-detail.png)

### Full Replication

-   The master executes `bgsave` to generate an RDB snapshot file locally.
-   The master node sends the RDB snapshot file to the slave node. If transferring the RDB takes longer than 60 seconds (`repl-timeout`), the slave considers replication failed, so you may need to tune this parameter upward (on a gigabit NIC transferring ~100 MB/s, a 6 GB file can easily exceed 60s).
-   While generating the RDB, the master caches all new write commands in memory, and after the slave saves the RDB, it replicates those new write commands to the slave.
-   If during replication the in-memory output buffer stays above 64 MB continuously, or spikes past 256 MB at once, replication is aborted and fails.

```bash
client-output-buffer-limit slave 256MB 64MB 60
```

-   After receiving the RDB, the slave clears its old data and reloads the RDB into memory. Note that *before* clearing the old data, the slave continues serving external reads **based on the old data version**.
-   If the slave has AOF enabled, it immediately executes `BGREWRITEAOF` to rewrite the AOF file.

### Incremental Replication

-   If the master-slave network connection drops during replication, incremental replication is triggered when the slave reconnects to the master.
-   The master pulls the missing data directly from its backlog and sends it to the slave; the default backlog size is 1 MB.
-   The master locates the data to send from the backlog using the `offset` sent by the slave in `PSYNC`.

### Heartbeat

Master and slave nodes send heartbeat messages to each other.

By default, the master sends a heartbeat every 10 seconds, and each slave sends a heartbeat every 1 second.

### Asynchronous Replication

Every time the master receives a write command, it writes the data internally first, and then asynchronously forwards it to the slave nodes.

## How Does Redis Achieve High Availability?

If a system can cheerfully serve requests 99.99% of the time across 365 days a year, we call that system highly available.

If one slave goes down, availability isn't affected—other slaves still hold the same data and serve the same read queries.

But what happens if the **master node** dies? You can no longer write data—every cache write fails. And what good are the slave nodes now with no master replicating data to them? The system is effectively unavailable.

Redis's high-availability architecture is called `failover` (automatic master-slave switchover).

When a master node goes down, automatically detecting the failure and promoting a slave node to become the new master is called failover. That process is what delivers high availability in a Redis master-slave setup.

Next, we'll walk through Redis [High Availability with Sentinel](./redis-sentinel.md) in detail.
