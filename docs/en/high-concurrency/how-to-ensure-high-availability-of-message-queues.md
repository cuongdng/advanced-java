# How to Ensure High Availability of Message Queues?

## Interview Questions

How do you ensure high availability of a message queue?

## What the Interviewer Is Looking For

Whenever someone asks you about MQ, **high availability is guaranteed to come up**. As mentioned in the [previous section](./why-mq.md), introducing an MQ **reduces system availability**. So as soon as you say you use an MQ, the follow-up questions will inevitably focus on how you solve the downsides it brings.

If you blindly tossed an MQ into your system without ever thinking through these issues, you're in trouble. The interviewer will assume you only know how to use tools superficially without any real thought—leaving a terrible impression right off the bat. That might pass for a junior dev making under 20k, but for a senior engineer making 20k+, it's a disaster: if they ask you to design a system, it'll be full of landmines, causing production incidents, costing the company money, and making the whole team take the blame.

## Deep Dive

Asking the question this way is actually great, because a good interviewer won't jump straight into "How do you ensure Kafka HA?" or "How do you ensure ActiveMQ HA?" An interviewer who asks that right away looks clueless—what if the candidate used RabbitMQ and never touched Kafka? Asking them about Kafka out of nowhere is just being difficult for no reason.

So a skilled interviewer asks how you ensure *MQ* high availability in general—letting you speak to whichever MQ you've used and demonstrate your understanding of its HA mechanisms.

### High Availability in RabbitMQ

RabbitMQ is a classic example because it achieves high availability through a **master-slave (non-distributed)** model. Let's use RabbitMQ first to explain how HA works in one type of MQ.

RabbitMQ has three modes: Standalone mode, Ordinary Cluster mode, and Mirrored Cluster mode.

#### Standalone Mode

Standalone mode is demo-grade—just something you spin up locally to play around with. Nobody uses standalone mode in production.

#### Ordinary Cluster Mode (No High Availability)

Ordinary cluster mode means running multiple RabbitMQ instances across multiple machines—one per machine. A **queue you create lives on only one RabbitMQ instance**, though every instance syncs the queue's metadata (think of metadata as the queue's configuration info, which tells any node where the queue actually resides). When a consumer connects to a different instance to consume messages, that instance pulls the data over from the instance hosting the queue.

![mq-7](../../high-concurrency/images/mq-7.png)

This approach is pretty awkward and not great—it's **not truly distributed**, just a plain cluster. Either consumers connect to a random instance and incur **cross-node data-pull overhead**, or they always connect to the instance hosting the queue, creating a **single-instance performance bottleneck**.

Even worse, if the instance hosting the queue goes down, the other instances can no longer pull from it. If you **enabled message persistence** so RabbitMQ writes messages to disk, **the messages won't necessarily be lost**, but you have to wait for that instance to recover before you can resume consuming from that queue.

So this setup is awkward—there's **no real high availability**. **Its main purpose is boosting throughput** by allowing multiple nodes in the cluster to serve read/write operations for queues.

#### Mirrored Cluster Mode (⚠️ Deprecated, Not Recommended)

> **⚠️ Important Update**: Starting with RabbitMQ 4.0, mirrored cluster mode (classic mirrored queues) has been officially deprecated and no longer supports adding new mirroring policies. Existing users are advised to migrate to Quorum Queues as soon as possible.

This mode used to be RabbitMQ's so-called high-availability mode. Unlike ordinary cluster mode, in mirrored cluster mode any queue you create—both its metadata and all messages inside it—**exists across multiple instances**. That is, every RabbitMQ node holds a **complete mirror** of the queue containing all of its data. Every time you publish a message to the queue, it automatically **syncs the message** to the queue on the other instances.

![mq-8](../../high-concurrency/images/mq-8.png)

So **how do you enable mirrored cluster mode**? It's pretty simple. RabbitMQ has a nice management console where you add a policy—a **mirrored cluster policy**—specifying whether data should sync to all nodes or a specific number of nodes. Any queue created with that policy automatically syncs its data to the other nodes.

The upside is that if any machine goes down, no problem—other machines (nodes) still hold the complete queue data, and consumers can simply consume from those other nodes. The downsides: first, the performance overhead is huge—every message has to sync across all machines, eating up heavy network bandwidth! Second, because it isn't distributed, there's **zero horizontal scalability**: if a queue gets overloaded and you add more machines, the new machines also have to hold *all* data for that queue, so you **can't linearly scale** your queue capacity. Think about it: what do you do if a queue's data grows larger than a single machine's disk can hold?

#### Quorum Queues (Recommended)

Introduced in RabbitMQ 3.8, Quorum Queues serve as the modern high-availability solution designed to replace traditional mirrored cluster mode.

**Core Principle**: Built on the Raft consensus algorithm, Quorum Queues achieve data consistency across multiple nodes via quorum replication.

**Key Advantages**:
- **Data Consistency**: Based on Raft, a message is only considered successfully written once confirmed by a majority (quorum) of nodes.
- **Automatic Failover**: When the leader node goes down, a new leader is automatically elected with no manual intervention.
- **Linear Scalability**: Replica counts can be scaled independently without being constrained by single-node capacity.
- **Persistence Optimization**: Supports segmented storage for better performance during log compaction/rollover.

**Configuration Example**:
```bash
rabbitmqctl set_policy ha-quorum "^quorum\." '{"ha-mode":" quorum"}'
```

**Use Cases**:
- Production environments with strict data reliability requirements
- Distributed deployments requiring better scalability
- Upgrade path replacing legacy mirrored cluster setups

**Caveats**:
- Quorum Queues only support persistent messages and cannot be used for transient/non-durable queues
- Higher resource consumption than classic queues, so plan node counts carefully
- Requires a minimum of 3 nodes to form an effective quorum

**Migration Advice**: For existing queues using mirrored clustering, plan a gradual migration to Quorum Queues, paying close attention to message persistence settings and consumer compatibility.

### High Availability in Kafka

Let's start with Kafka's fundamental architecture: it consists of multiple brokers, where each broker is a node. When you create a topic, that topic can be split into multiple partitions, and each partition can live on a different broker, holding a subset of the data.

This makes Kafka a **natively distributed message queue**: a single topic's data is **spread across multiple machines, with each machine storing part of the data**.

By contrast, systems like RabbitMQ aren't truly distributed message queues—they're traditional message queues with clustering and HA (High Availability) features bolted on, because a RabbitMQ queue's data always lives in full on a node (and in mirrored mode, the *entire* queue is duplicated on every node).

Before Kafka 0.8, there was no HA mechanism at all: if any broker went down, the partitions on that broker were dead—neither writable nor readable—meaning no high availability whatsoever.

For example, suppose we created a topic with 3 partitions across three machines. If the second machine crashed, 1/3 of that topic's data was gone, so high availability simply didn't exist.

![kafka-before](../../high-concurrency/images/kafka-before.png)

Since Kafka 0.8, Kafka has provided an HA mechanism via **replicas**. Each partition's data is synced to other machines to form multiple replicas. Among all replicas for a partition, one is elected as the **leader**, and both producers and consumers interact exclusively with that leader; the remaining replicas are **followers**. On writes, the leader handles replicating data to all followers; on reads, consumers read directly from the leader. Why only read/write the leader? Simple: **if you allowed arbitrary reads/writes on every follower, you'd have to worry about data consistency**, which explodes system complexity and makes bugs far more likely. Kafka evenly distributes a partition's replicas across different machines to maximize fault tolerance.

![kafka-after](../../high-concurrency/images/kafka-after.png)

With this setup, you get true **high availability**: if a broker goes down, no worries—the partitions on that broker have replicas on other machines. If the downed broker hosted the leader for a partition, a new leader is **re-elected** from the followers, and everyone keeps reading from and writing to the new leader. That's high availability.

**When writing data**, the producer writes to the leader, the leader writes the data to local disk, and the followers actively pull data from the leader. Once all followers finish syncing the data, they send an `ack` to the leader, and after receiving acks from all followers, the leader returns a write-success response to the producer. (Of course, this is just one configuration mode and can be tuned.)

**When consuming**, consumers only read from the leader, and a message only becomes visible to consumers after all followers have successfully synced it and returned an `ack`.

At this point, you should have a solid grasp of how Kafka ensures high availability, right? You won't draw a blank—in fact, you can even sketch the diagram for the interviewer on the spot. And if the interviewer happens to be a deep Kafka specialist and drills way down into obscure internals, you can politely say you haven't gone that deep into the internals yet.
