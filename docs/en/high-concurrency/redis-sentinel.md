# High Availability with Redis Sentinel Cluster

## Introduction to Sentinel

Sentinel is a critical component in a Redis cluster architecture, providing four main capabilities:

-   **Cluster monitoring**: Monitors whether Redis master and slave processes are operating normally.
-   **Notifications**: If a Redis instance malfunctions, Sentinel sends alert notifications to administrators.
-   **Failover**: If a master node goes down, Sentinel automatically fails over to a slave node.
-   **Configuration center**: When a failover occurs, Sentinel notifies clients of the new master address.

Sentinel is used to make a Redis cluster highly available, and Sentinel itself is distributed—running as a Sentinel cluster whose nodes coordinate with one another.

-   During failover, determining whether a master node is truly down requires agreement from a quorum/majority of Sentinels, which involves distributed consensus/election.
-   Even if some Sentinel nodes crash, the Sentinel cluster keeps working—because if the failover system that forms a crucial part of your high-availability setup were itself a single point of failure, that would be awful.

## Core Sentinel Concepts

-   Sentinel requires at least 3 instances to guarantee its own robustness.
-   A Sentinel + Redis master-slave deployment **does not guarantee zero data loss**; it only guarantees high availability of the Redis cluster.
-   For a complex deployment like Sentinel + Redis master-slave, be sure to run thorough tests and chaos drills in both staging and production environments.

A Sentinel cluster must deploy more than 2 nodes. Suppose a Sentinel cluster only had 2 Sentinel instances with `quorum = 1`:

```
+----+         +----+
| M1 |---------| R1 |
| S1 |         | S2 |
+----+         +----+
```

With `quorum=1`, if the master goes down, as long as 1 Sentinel between `S1` and `S2` believes the master is down, failover can proceed, and `S1` and `S2` will elect one Sentinel to execute the failover. However, at the same time, you also need a `majority`—meaning a majority of Sentinels must be up and running.

```
2 Sentinels, majority=2
3 Sentinels, majority=2
4 Sentinels, majority=2
5 Sentinels, majority=3
...
```

If only the `M1` process crashed while Sentinel `S1` stayed alive, failover would work fine. But if the entire machine running `M1` and `S1` went down, only 1 Sentinel would remain—meaning there's no `majority` to authorize failover. Even though `R1` is still sitting on the other machine, failover will **not** happen.

A classic 3-node Sentinel cluster looks like this:

```
       +----+
       | M1 |
       | S1 |
       +----+
          |
+----+    |    +----+
| R2 |----+----| R3 |
| S2 |         | S3 |
+----+         +----+
```

With `quorum=2`, if the machine hosting `M1` goes down, 2 out of 3 Sentinels remain. `S2` and `S3` can agree that the master is down and elect one of them to perform failover; meanwhile, the majority of 3 Sentinels is 2, so with 2 Sentinels still running, failover is authorized to proceed.

## Data Loss During Redis Sentinel Failover

### Two Scenarios That Cause Data Loss

Failover can lead to data loss in two situations:

-   **Data loss due to asynchronous replication**

Because `master -> slave` replication is asynchronous, some data may not yet have been replicated to any slave when the master dies, resulting in the loss of that data.

![async-replication-data-lose-case](../../high-concurrency/images/async-replication-data-lose-case.png)

-   **Data loss due to split-brain**

Split-brain happens when the machine running a master suddenly **gets partitioned from the network** and loses connectivity with the slave machines, even though the master itself is still running. Sentinel may **think** the master is down, hold an election, and promote one of the slaves to be the new master. At that moment, the cluster has two masters—a classic **split-brain**.

Even though a slave has been promoted to master, clients might not have switched over to the new master yet and may still be writing data to the old master. When the old master reconnects, it gets demoted and attached as a slave to the new master—meaning its own data is wiped and replaced by replicating from the new master. Since the new master never received those late client writes, that data is lost.

![Redis-cluster-split-brain](../../high-concurrency/images/redis-cluster-split-brain.png)

### How to Mitigate Data Loss

Add the following configuration:

```bash
min-slaves-to-write 1
min-slaves-max-lag 10
```

This requires at least 1 slave to be connected, with replication and sync lag not exceeding 10 seconds.

If all slaves have replication and sync lag exceeding 10 seconds, the master will refuse to accept any write requests.

-   **Reducing data loss from asynchronous replication**

With `min-slaves-max-lag` configured, if slave replication and ACK lag get too long—meaning too much data would be lost if the master crashed—the master rejects write requests, keeping potential data loss from unsynced writes within a controllable bound.

-   **Reducing data loss from split-brain**

If a master suffers a split-brain and loses connectivity with its slaves, those two settings ensure that if it can't keep sending data to the required number of slaves and goes more than 10 seconds without receiving ACKs, it immediately rejects client write requests. Thus, in a split-brain scenario, you lose at most 10 seconds of data.

## `sdown` and `odown` State Transitions

-   `sdown` (Subjectively Down): A single Sentinel by itself thinks a master is down.
-   `odown` (Objectively Down): At least `quorum` Sentinels agree that a master is down.

The condition for `sdown` is straightforward: if a Sentinel pings a master and gets no valid reply for longer than `is-master-down-after-milliseconds`, it marks the master as `sdown`. If within a specified window that Sentinel receives confirmations from `quorum` other Sentinels that they also see the master as `sdown`, it upgrades the state to `odown`.

## Auto-Discovery Among Sentinel Nodes

Sentinels discover each other via Redis's `pub/sub` mechanism. Each Sentinel publishes a message to the `__sentinel__:hello` channel, allowing all other Sentinels to consume it and learn of its existence.

Every 2 seconds, each Sentinel **publishes a message** to the `__sentinel__:hello` channel of every `master+slaves` setup it monitors, containing its own host, IP, `runid`, and monitoring configuration for that master.

Every Sentinel also **subscribes** to the `__sentinel__:hello` channel of each `master+slaves` setup it monitors, discovering other Sentinels watching the same topology.

Sentinels also exchange monitoring configurations for the `master` and keep each other's configurations in sync.

## Automatic Correction of Slave Configurations

Sentinel automatically corrects slave configurations. For instance, if a slave is a potential master candidate, Sentinel ensures it replicates from the current master; if a slave is pointing at the wrong master (such as after a failover), Sentinel reconfigures it to point to the right master.

## Slave-to-Master Election Algorithm

Once a master is marked `odown` and a `majority` of Sentinels authorize failover, the elected Sentinel executes the switchover. First it has to pick which slave to promote, taking into account several factors:

-   How long the slave has been disconnected from the master
-   Slave priority
-   Replication offset
-   `run id`

If a slave has been disconnected from the master for longer than `10 * down-after-milliseconds` plus the time the master has been down, that slave is disqualified from being elected master:

```
(down-after-milliseconds * 10) + milliseconds_since_master_is_in_SDOWN_state
```

Next, eligible slaves are ranked in the following order:

-   Sorted by slave priority—a lower `slave priority` number means higher priority.
-   If `slave priority` is tied, check `replica offset`—whichever slave has replicated more data (a larger offset) wins higher priority.
-   If both conditions above are tied, pick the slave with the smaller `run id`.

## `quorum` vs. `majority`

Whenever Sentinel performs a failover, first `quorum` Sentinels must agree on `odown`, then one Sentinel is elected to execute the failover, and that Sentinel must obtain authorization from a `majority` of Sentinels before actually executing the switchover.

If `quorum < majority`—for example, 5 Sentinels, so `majority` is 3, with `quorum` set to 2—then 3 Sentinels must authorize the failover before it can run.

On the other hand, if `quorum >= majority`—for example, 5 Sentinels with `quorum` set to 5—then all 5 Sentinels must agree and authorize before the failover can proceed.

## Configuration Epoch

Sentinels monitor a Redis `master+slaves` topology along with its corresponding monitoring configuration.

The Sentinel executing the failover obtains a `configuration epoch` from the newly promoted master (`slave -> master`). This is simply a version number, and every failover's version number must be unique.

If the first elected Sentinel fails to complete the failover, other Sentinels wait for `failover-timeout` and then take over to retry the failover, acquiring a fresh `configuration epoch` as the new version number.

## Configuration Propagation

After completing the failover, the Sentinel updates its local state with the new master configuration and broadcasts it to the other Sentinels via the `pub/sub` mechanism mentioned earlier.

That's where the version number comes in handy: since all messages are published and listened to on the same channel, when a Sentinel finishes a failover, the new master configuration carries the new version number, and all other Sentinels decide whether to update their own master configuration by comparing version numbers.
