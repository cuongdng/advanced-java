# How to Ensure Reliable Delivery of Messages?

## Interview Questions

How do you ensure reliable delivery of messages? Or put another way, how do you handle message loss?

## What the Interviewer Is Looking For

This one is guaranteed to come up. When using an MQ, there's a golden rule: **not one message too many, and not one message too few**. "Not one too many" is the [duplicate consumption and idempotency problem](./how-to-ensure-that-messages-are-not-repeatedly-consumed.md) we just covered. "Not one too few" means don't lose messages! You definitely have to think this through.

If you're using an MQ to carry critical messages—like billing or payment deduction events—you must guarantee **zero chance of losing a billing message** anywhere in the pipeline.

## Deep Dive

Message loss can happen at three stages: the producer, the MQ itself, or the consumer. Let's break this down for RabbitMQ, Kafka, and RocketMQ.

### RabbitMQ

![rabbitmq-message-lose](../../high-concurrency/images/rabbitmq-message-lose.png)

#### Producer Loses Messages

When the producer sends data to RabbitMQ, messages can get lost in transit due to network blips or similar issues.

One option is to use RabbitMQ's **transaction feature**: before sending data, the producer starts a RabbitMQ transaction with `channel.txSelect()`, sends the message, and if RabbitMQ fails to receive it, the producer catches an exception, rolls back the transaction with `channel.txRollback()`, and retries sending; if RabbitMQ receives it, the producer commits with `channel.txCommit()`.

```java
try {
    // Create connection via factory
    connection = factory.newConnection();
    // Acquire channel
    channel = connection.createChannel();
    // Begin transaction
    channel.txSelect();

    // Publish message here
    channel.basicPublish(exchange, routingKey, MessageProperties.PERSISTENT_TEXT_PLAIN, msg.getBytes());

    // Simulate an exception
    int result = 1 / 0;

    // Commit transaction
    channel.txCommit();
} catch (IOException | TimeoutException e) {
    // Catch exception and roll back transaction
    channel.txRollback();
}
```

The problem is that RabbitMQ transactions are synchronous, which **tanks throughput because of the heavy performance overhead**.

So in practice, to make sure messages sent to RabbitMQ aren't lost, you enable **`confirm` mode** instead. Once `confirm` mode is enabled on the producer channel, every published message gets assigned a unique sequence ID. When RabbitMQ successfully receives and persists the message, it sends back an `ack` to let you know it's safe. If RabbitMQ fails to handle the message, it invokes your `nack` callback so you can retry. You can also track each message ID's status in memory and resend if a callback doesn't arrive within a timeout.

The biggest difference between transactions and `confirm` mode is that **transactions are synchronous**—you **block** after committing—whereas **`confirm` mode is asynchronous**: you send one message and immediately send the next, and once RabbitMQ receives it, it asynchronously invokes your callback to confirm delivery.

Therefore, on the producer side, **`confirm` mode** is almost always the way to prevent data loss.

> A channel already in transaction mode cannot be switched to confirm mode—the two modes cannot coexist.

There are 3 ways to implement producer confirms on the client:

1. **Simple confirm mode**: After sending each message, call `waitForConfirms()` and block until the broker confirms. If it returns `false` or times out, the client resends the message.

```java
channel.basicPublish(ConfirmConfig.exchangeName, ConfirmConfig.routingKey, MessageProperties.PERSISTENT_TEXT_PLAIN, ConfirmConfig.msg_10B.getBytes());
if (!channel.waitForConfirms()) {
    // Message delivery failed
    // ...
}
```

2. **Batch confirm mode**: Send a batch of messages, then call `waitForConfirms()` once to wait for broker confirmation.

```java
channel.confirmSelect();
for (int i = 0; i < batchCount; ++i) {
    channel.basicPublish(ConfirmConfig.exchangeName, ConfirmConfig.routingKey, MessageProperties.PERSISTENT_TEXT_PLAIN, ConfirmConfig.msg_10B.getBytes());
}
if (!channel.waitForConfirms()) {
    // Message delivery failed
    // ...
}
```

3. **Asynchronous confirm mode**: Register a listener callback that the client invokes whenever the broker confirms one or more messages.

```java
SortedSet<Long> confirmSet = Collections.synchronizedSortedSet(new TreeSet<Long>());
channel.confirmSelect();
channel.addConfirmListener(new ConfirmListener() {
    public void handleAck(long deliveryTag, boolean multiple) throws IOException {
        if (multiple) {
            confirmSet.headSet(deliveryTag + 1).clear();
        } else {
            confirmSet.remove(deliveryTag);
        }
    }

    public void handleNack(long deliveryTag, boolean multiple) throws IOException {
        System.out.println("Nack, SeqNo: " + deliveryTag + ", multiple: " + multiple);
        if (multiple) {
            confirmSet.headSet(deliveryTag + 1).clear();
        } else {
            confirmSet.remove(deliveryTag);
        }
    }
});

while (true) {
    long nextSeqNo = channel.getNextPublishSeqNo();
    channel.basicPublish(ConfirmConfig.exchangeName, ConfirmConfig.routingKey, MessageProperties.PERSISTENT_TEXT_PLAIN, ConfirmConfig.msg_10B.getBytes());
    confirmSet.add(nextSeqNo);
}
```

#### RabbitMQ Loses Messages

This is when RabbitMQ itself drops data. To prevent this, you must **enable RabbitMQ persistence** so messages are flushed to disk upon arrival; even if RabbitMQ crashes, **it automatically recovers the stored messages on restart**. The only exception is a tiny window where a message arrives at RabbitMQ and the broker crashes before flushing it to disk, which **could lose a small amount of data**, though the probability is low.

Enabling persistence takes **two steps**:

-   Mark the queue as durable when declaring it. This ensures RabbitMQ persists the queue's metadata, though not the messages inside it yet.
-   Set `deliveryMode` to `2` when publishing messages. This marks the messages themselves as persistent so RabbitMQ writes them to disk.

Both settings must be enabled together! Then even if RabbitMQ crashes, when it restarts it restores the queue and all messages in it from disk.

Note that even with persistence enabled, there's still a small window: a message reaches RabbitMQ, and right before it gets flushed to disk, RabbitMQ crashes, losing the data sitting in memory.

That's why persistence works hand-in-hand with producer `confirm` mode: RabbitMQ only sends an `ack` to the producer *after* the message has been persisted to disk. So even if RabbitMQ crashes before flushing to disk and loses the message, the producer never receives the `ack` and can resend it.

#### Consumer Loses Messages

In RabbitMQ, consumer-side loss mainly happens when a consumer **receives a message and crashes (or restarts) before finishing processing**. If auto-ack is on, RabbitMQ thinks you already consumed it, and the message is gone.

To prevent this, you must use RabbitMQ's manual `ack` mechanism: disable auto-ack via the API, and explicitly send an `ack` in your code only *after* you finish processing the message. That way, if your process dies mid-processing without sending an `ack`, RabbitMQ knows the message wasn't finished and re-delivers it to another consumer—zero message loss.

> To guarantee reliable delivery from queue to consumer, RabbitMQ provides a message acknowledgment mechanism. When consuming from a queue, the consumer can set `noAck=false` (i.e., `autoAck=false`), telling RabbitMQ to wait for an explicit `ack` signal before removing the message from memory (and disk, if persistent). Otherwise, RabbitMQ deletes the message immediately upon delivery.

![rabbitmq-message-lose-solution](../../high-concurrency/images/rabbitmq-message-lose-solution.png)

### Kafka

#### Consumer Loses Messages

The only way a consumer loses data in Kafka is when it receives a message and **auto-commits the offset** before actually finishing processing, then crashes right before or during processing—causing that message to be lost.

Just like RabbitMQ, Kafka auto-commits offsets by default. Simply **disable auto-commit** and manually commit the offset only after processing finishes, and you won't lose data. Of course, **duplicate consumption can still occur**—for instance, if you finish processing and crash before committing the offset, the message will be consumed again on restart, which you handle with idempotency.

A real production bug we ran into: our Kafka consumer pulled messages and buffered them in an in-memory queue first. Because auto-commit was enabled, the consumer committed offsets right after putting messages into the in-memory queue. When we restarted the service, everything still sitting unprocessed in that in-memory queue was lost.

#### Kafka Broker Loses Messages

A classic scenario here: a Kafka broker goes down and a partition elects a new leader. Think about it—what if the followers were slightly behind on replication when the leader crashed, and one of those lagging followers gets promoted to leader? Now some messages are missing—data loss!

We hit this exact issue in production too: when a Kafka leader machine crashed and a follower took over as leader, we discovered data had been lost.

To prevent this, you should set at least these 4 parameters:

-   Set `replication.factor` on the topic to `> 1`: ensures every partition has at least 2 replicas.
-   Set `min.insync.replicas` on the Kafka broker to `> 1`: ensures the leader knows at least one follower is alive and in sync, guaranteeing a healthy follower exists if the leader dies.
-   Set `acks=all` on the producer: requires every message to be **written to all in-sync replicas before being considered successfully written**.
-   Set `retries=MAX` (a huge number, meaning retry indefinitely) on the producer: **keeps retrying if a write fails**, blocking right there rather than dropping data.

In production, we configured all four of these. With this setup, at least on the Kafka broker side, no data will be lost during leader failover when a broker crashes.

#### Can the Producer Lose Messages?

If you set `acks=all` as described above, the producer won't lose messages: the write isn't considered successful until the leader receives it and all followers sync it. If that condition isn't met, the producer automatically retries indefinitely.

### RocketMQ

#### Where Messages Can Be Lost

1. Producer sending messages to MQ
2. MQ receiving messages and writing them to disk
3. Disk hardware failure after messages are written to disk
4. Consumer consuming messages from MQ
5. Entire MQ node crashing

#### How Does the Producer Avoid Losing Messages?

You can use RocketMQ's built-in **transactional messages** mechanism.

How transactional messages work: first, the producer sends a **half message** (a wrapped version of the original message), which is invisible to consumers. The MQ returns an ACK confirming receipt. Next, the producer executes its local transaction and returns a status (`Commit`, `RollBack`, etc.) to the MQ. If `Commit`, the MQ makes the message visible to downstream consumers; if `RollBack`, it discards the message; if `Unknown`, the MQ periodically polls the producer's local transaction status check (15 times by default), and discards the message if it remains `Unknown`.

Why send a half message first? To verify upfront that the MQ itself is healthy and reachable before proceeding.

#### How Does the MQ Avoid Losing Messages When Writing to Disk?

Bypass the page cache and switch to synchronous flushing: update the Broker configuration so `flushDiskType` is `SYNC_FLUSH` (synchronous flush) instead of the default `ASYNC_FLUSH` (asynchronous flush). Once synchronous flush returns success, the message is guaranteed to be persisted on disk.

#### How Does RocketMQ Avoid Losing Data on Disk Failure?

To guard against disk corruption, RocketMQ uses a master-slave architecture deployed in a cluster: data on the Leader is replicated across multiple Followers, preventing single points of failure from causing data loss.

What if the Master node goes down? When a Master fails, **DLedger** steps in:

-   Takes over the MQ's `commitLog`
-   Elects a new leader from the slave nodes
-   Replicates log entries: entries start in an `uncommitted` state and transition to `committed` once a majority of slave nodes have received them

#### How Does the Consumer Avoid Losing Messages?

1. If consumption fails due to network issues, use the retry mechanism (each message is retried up to 16 times by default).
2. With multi-threaded asynchronous consumption, the MQ might think a message was consumed successfully before your business logic actually persisted it. The fix is RocketMQ's official recommendation: execute the local business transaction *first*, and only return `CONSUME_SUCCESS` afterward.

#### What If the Entire MQ Node Goes Down?

For this extreme case, if sending a message fails, persist it locally first (for example, in a local cache or local storage) and run a background thread that scans those cached messages and retries sending them.
