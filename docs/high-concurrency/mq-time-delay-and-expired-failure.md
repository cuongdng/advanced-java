# How to Handle Message Queue Delays and Message Expiration?

## Interview Questions

How do you solve message queue delays and message expiration failures? What do you do when the message queue is full? Suppose millions of messages have been piling up for hours—how would you fix it?

## What the Interviewer Is Looking For

Look closely at how this question is phrased—all three parts point to the same underlying crisis: your consumer broke and stopped consuming, or its consumption rate dropped to a crawl. Then things go downhill fast: your MQ cluster's disks are about to fill up because nobody is draining the queues, messages have been backing up for hours, or worse, RabbitMQ's message TTL kicked in and messages are silently expiring and vanishing. What do you do?

This happens fairly often in production—not every day, of course, but when it hits, it's a major incident. A classic trigger: the consumer writes to MySQL on every message, MySQL goes down, and the consumer hangs there doing nothing; or a bug on the consumer side slows processing down by 100x.

## Deep Dive

Let's walk through this step by step. Suppose our consumer broke, millions of messages piled up in the MQ, and we've got a live production incident on our hands.

### Millions of Messages Backlogged in MQ for Hours

Tens of millions of messages piled up in the MQ for seven or eight hours—from 4 PM all the way past 11 PM. This is a real incident we actually went through. Once you fix the consumer bug and restore its consumption speed, are you just going to sit there twiddling your thumbs for hours waiting for it to catch up? Obviously you can't say *that* in an interview!

Suppose 1 consumer processes 1,000 messages/sec, so 3 consumers process 3,000/sec, or 180,000/min. If you have millions or tens of millions of messages backlogged, even after fixing the consumers it'll still take an hour or more to drain.

In that situation, your only option is an emergency temporary scale-out. Here is the exact playbook:

-   First, fix the consumer issue so it can process at normal speed again, then stop all existing consumers.
-   Create a new topic with 10x the partitions (or temporarily spin up 10x the number of queues).
-   Write a temporary dispatcher consumer program, deploy it to consume the backlogged messages, and—**without doing any slow business logic**—simply round-robin forward those messages evenly across the 10x temporary queues.
-   Temporarily provision 10x the consumer machines/instances, with each batch of consumers reading from one of the temporary queues. Effectively, you've temporarily scaled both queue resources and consumer capacity by 10x, draining the backlog at 10x normal speed.
-   Once the backlog is cleared, **restore the original deployment architecture** and switch back to the original consumers.

### Messages in MQ Expired (TTL)

Suppose you're using RabbitMQ, which supports message expiration (`TTL`). If messages sit unconsumed in a queue longer than the TTL, RabbitMQ cleans them up—and that data is gone! Now you've hit trap #2: you don't even have a massive backlog sitting in the queue anymore—instead, **huge amounts of data were silently dropped**.

In this case, adding more consumers won't help because the messages are already gone. The solution here is **batch re-import (backfill)**—something we've actually had to do in production too. During the flood, we accepted dropping the expired messages, and then after peak hours—like staying up past midnight drinking coffee once users are asleep—we wrote a one-off script to query the lost batch of records from the database bit by bit and re-publish them to the MQ to make up for what was lost during the day. Sometimes that's really all you can do.

Suppose 10,000 orders backed up in the MQ and 1,000 of them expired and vanished—you have no choice but to write a script to query those 1,000 orders and manually re-publish them to the MQ.

### MQ Is Almost Full (Out of Disk)

What if messages have been piling up so long that the MQ's disks are nearly full? Any magic trick left? Nope—you waited too long to execute option 1! At that point, deploy a temporary consumer that pulls messages and **immediately discards every single one** to drain the queue as fast as possible so the broker doesn't crash. Then follow option 2: backfill the dropped data later that night.

---

For **RocketMQ**, the official documentation also provides several strategies for handling message backlogs:

### 1. Increase Consumption Parallelism

Most message consumption is I/O-bound (database operations or RPC calls), so consumption speed depends on backend DB or downstream throughput. Increasing parallelism boosts overall throughput—though past a certain point, contention causes throughput to drop again, so you must tune concurrency sensibly. Two ways to adjust parallelism:

-   Within the same `ConsumerGroup`, add more Consumer instances to raise parallelism (note: having more Consumer instances than subscribed queues yields no extra benefit). You can add machines or launch multiple processes on existing hosts.
-   Increase consumer worker threads on each Consumer by tuning `consumeThreadMin` and `consumeThreadMax`.

### 2. Batch Consumption

If your business flow supports batching, it can dramatically increase throughput. For example, in an order-deduction service, processing 1 order might take 1s, while processing 10 orders in one batch might only take 2s—a massive throughput gain. You can configure this via the consumer's `consumeMessageBatchMaxSize` parameter (default is `1`, meaning one message at a time; setting it to `N` lets each batch receive up to `N` messages).

### 3. Skip Non-Critical Messages

During a backlog, if consumption can't keep up with production and strict data retention isn't required, you can discard unimportant messages. For instance, if a queue's backlog exceeds 100,000 messages, drop some or all of them so the consumer can quickly catch up to the producer. Sample code:

```java
public ConsumeConcurrentlyStatus consumeMessage(
            List<MessageExt> msgs,
            ConsumeConcurrentlyContext context) {
    long offset = msgs.get(0).getQueueOffset();
    String maxOffset =
            msgs.get(0).getProperty(Message.PROPERTY_MAX_OFFSET);
    long diff = Long.parseLong(maxOffset) - offset;
    if (diff > 100000) {
        // TODO Special handling for message backlog
        return ConsumeConcurrentlyStatus.CONSUME_SUCCESS;
    }
    // TODO Normal message consumption flow
    return ConsumeConcurrentlyStatus.CONSUME_SUCCESS;
}
```

### 4. Optimize Per-Message Processing

For example, suppose processing a single message involves:

-   Query DB for `[Data 1]` based on message
-   Query DB for `[Data 2]` based on message
-   Complex business calculation
-   Insert `[Data 3]` into DB
-   Insert `[Data 4]` into DB

That's 4 DB round-trips per message. At 5ms per DB call, that's 20ms for DB I/O plus 5ms for business logic = 25ms total. If you can consolidate those 4 DB calls down to 2, total latency drops to 15ms—a 40% performance improvement. Also, for latency-sensitive applications, deploying the DB on SSDs rather than SCSI drives dramatically reduces round-trip time (RT).
