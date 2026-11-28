# How to Ensure Messages Are Not Consumed Repeatedly?

## Interview Questions

How do you ensure messages are not consumed repeatedly? Or put another way, how do you guarantee idempotency when consuming messages?

## What the Interviewer Is Looking For

This is a very common question—in fact, those two phrasings are basically asked together. If you're consuming messages, you obviously have to think about duplicate consumption: can you prevent it, or if a message *is* consumed twice, can you make sure it doesn't corrupt your system? This is a fundamental question in the MQ world, and at its core it's asking **how you guarantee idempotency when using a message queue**—something your architecture has to address.

## Deep Dive

When answering this, first off, don't act surprised at the idea of duplicate messages. Start by **explaining how duplicate consumption can happen in the first place**.

First, RabbitMQ, RocketMQ, and Kafka can all experience duplicate message consumption—that's completely normal. Usually, the MQ itself doesn't guarantee exactly-once delivery for your business logic; *we developers* have to guarantee it. Let's pick Kafka as an example to walk through how duplicate consumption happens.

Kafka has the concept of an `offset`: every message written gets an offset representing its sequence number. As a consumer processes messages, it **periodically** (on a scheduled interval) commits the offset of the messages it has consumed—essentially saying, "I've already consumed up to here; if I restart later, resume sending me messages after this offset."

But accidents happen. Something we used to run into in production all the time: you restart a service, and someone in a hurry runs `kill -9` on the process and brings it back up. That means the consumer may have finished processing a few messages without having had a chance to commit their offsets yet. Awkward. After restarting, those last few messages get consumed all over again.

Let's walk through an example.

Suppose messages 1, 2, and 3 enter Kafka in sequence, and Kafka assigns each an offset—say 152, 153, and 154. The consumer reads them in order. After consuming the message at `offset=153`, right before the consumer commits the offset to ZooKeeper, the consumer process gets restarted. Because the offsets for messages 1 and 2 were never committed, Kafka doesn't know you already processed `offset=153`. So upon restart, the consumer tells Kafka, "Hey buddy, send me everything after the last offset I committed." Since the previous offset commit never happened, messages 1 and 2 get delivered again—and if your consumer doesn't deduplicate, boom, duplicate consumption.

Note: Newer versions of Kafka have moved offset storage out of ZooKeeper into Kafka brokers themselves, using an internal topic named `__consumer_offsets`.

![mq-10](../../high-concurrency/images/mq-10.png)

If your consumer's job is to take each message and insert a row into the database, you might end up inserting messages 1 and 2 into the database twice—now your data is wrong.

Duplicate consumption itself isn't the scary part; what's scary is failing to think through **how to guarantee idempotency** when duplicates happen.

For example, suppose your system inserts a database row for every message consumed. If a message arrives twice, you'd insert two rows and corrupt the data. But if on the second arrival you check whether it's already been processed and simply discard it if so, only one row ends up in the database, preserving data correctness.

A message shows up twice, yet only one record exists in the database—that's system idempotency.

Simply put, idempotency means that if the same data or request arrives multiple times, the resulting state never changes and **never breaks**.

That brings us to the second part of the question: how do you guarantee idempotent message consumption?

Ultimately, it depends on your business logic, so here are a few common approaches:

-   If you're writing to a database, query by primary key first. If the record already exists, don't insert—just run an `update` instead.
-   If you're writing to Redis, no problem at all—every `set` overwrites the same key, which is naturally idempotent.
-   If neither of those applies, make it a bit more explicit: have the producer attach a globally unique ID (like an order ID) to every message. When the consumer receives a message, look up that ID in Redis first—has it been consumed before? If not, process the message and write the ID to Redis. If it *has* been consumed, skip it so the same message isn't processed twice.
-   Use a database unique constraint (unique key) to prevent duplicate rows from being inserted. Because of the unique key constraint, a duplicate insert throws an error instead of polluting the database with dirty data.

![mq-11](../../high-concurrency/images/mq-11.png)

Of course, how you ensure idempotent MQ consumption in real-world systems always needs to be tailored to the specific business scenario.
