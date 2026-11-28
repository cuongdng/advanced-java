# The CAP Theorem in Distributed Systems

## What Does "P" Mean in the Distributed Systems CAP Theorem?

When I first studied the CAP theorem, I had a huge point of confusion. By definition, CAP states that a distributed system can satisfy at most two of the three guarantees—which seems to imply that a distributed **CA** system can exist. Yet after reading tons of articles online about CAP, despite all kinds of differing explanations of `P`, almost all of them concluded that `P` is unavoidable—meaning a distributed system can only be **AP** or **CP**. That directly clashed with my earlier assumption (that distributed CA systems exist), which sparked my confusion.

> The theorem originated as a conjecture presented by UC Berkeley computer scientist Eric Brewer at the 2000 Symposium on Principles of Distributed Computing (PODC). In 2002, Seth Gilbert and Nancy Lynch of MIT published a formal proof of Brewer's conjecture, turning it into a theorem.

### What Is the CAP Theorem?

In theoretical computer science, the CAP theorem—also known as Brewer's theorem—states that it is impossible for a distributed data store to simultaneously provide more than two of the following three guarantees:

-   **Consistency (C)**: Equivalent to all nodes reading the exact same most recent copy of the data (linearizability).
-   **Availability (A)**: Every request receives a non-error response—without guaranteeing that it contains the most recent write.
-   **Partition Tolerance (P)**: In practical terms, a partition corresponds to a communication time bound. When the system cannot achieve data consistency within that time bound, a network partition has occurred, forcing the system to choose between C and A for the current operation.

### Partition Tolerance (P)

The simplest way to understand CAP is to imagine two nodes separated on opposite sides of a network partition. Allowing at least one node to update state creates data inconsistency—sacrificing **C**. Conversely, if you make nodes on one side of the partition unavailable to preserve consistency, you sacrifice **A**. The only way to guarantee both **C** and **A** simultaneously is if the two nodes can always communicate—which means you aren't tolerating a partition (losing **P**).

-   **P** refers to partition tolerance: once a network partition occurs, the system must tolerate it by choosing between **A** and **C**. If a distributed system experiences no network partition (no split/communication failure), then there is no partition happening—and therefore no occasion where partition tolerance needs to kick in.
-   Whether your system is designed as **AP** or **CP**, as long as no partition (inconsistency/unavailability) is occurring, the system effectively exhibits **CA** behavior during normal operation.
-   The trade-off forced by **P** only manifests when a partition actually occurs.

> Source: [Wikipedia - CAP Theorem](https://zh.wikipedia.org/wiki/CAP%E5%AE%9A%E7%90%86)

## Comparison of Common CAP Frameworks

| Framework | Category |
| --------- | -------- |
| Eureka    | AP       |
| ZooKeeper | CP       |
| Consul    | CP       |

### Eureka

> Eureka prioritizes Availability and achieves Eventual Consistency.

All Eureka nodes are peers holding identical data, and Eureka instances can cross-register with one another.  
A Eureka client uses a built-in round-robin load balancer to register and checks heartbeats on an interval; only if no heartbeat arrives within a configured threshold does it evict that node's registration. If a client detects that its current Eureka node is unreachable, it fails over to another node. If *all* Eureka nodes go down, the Eureka client falls back to its last cached registry snapshot locally. Every single one of these design choices trades away strict **Consistency**.

Note: Because of Eureka's AP nature and interval-based sync mechanism, when updating a service in production, teams typically call Eureka's API to manually set the instance status to `offline`, wait for 2 sync intervals to propagate, and then restart the instance—ensuring rolling updates don't disrupt the overall system.

### ZooKeeper

> Strong Consistency

ZooKeeper stops serving requests while electing a leader and only resumes once leader election succeeds—and election takes noticeable time. Internally, ZooKeeper uses a Paxos-like voting mechanism (ZAB) where a node needs a strict majority (quorum) of votes to become leader, otherwise voting repeats. For that reason, clusters are best deployed with an odd number of nodes of at least 3 (though who can guarantee an odd number remains after failures?). ZooKeeper health checks rely on persistent TCP connections, which can cause nodes to drop out and appear unavailable during internal network jitter or GC/process pauses—something to watch out for.

### Consul

Like ZooKeeper, Consul is **CP**.

When registering a service in Consul, the write only succeeds after a quorum (majority) of server nodes persist it. If the leader goes down, the entire Consul cluster becomes unavailable during re-election—guaranteeing strong consistency at the expense of availability.  
Many blog posts mistakenly label Consul as AP, but HashiCorp officially confirms it is CP. Official reference: https://developer.hashicorp.com/consul/docs/concept/consensus
