# How to Ensure Message Ordering?

## Interview Questions

How do you guarantee message ordering?

## What the Interviewer Is Looking For

This is another must-ask question for MQ interviews. First, the interviewer wants to see if you even realize ordering can break; second, they want to see whether you know how to guarantee it. This is a very common issue in production systems.

## Deep Dive

Let me give you an example. We once built a MySQL `binlog` sync system under very heavy load—syncing hundreds of millions of rows per day from one MySQL database verbatim into another MySQL database (`mysql -> mysql`). A common use case is when a big data team needs a synced copy of a MySQL database to run all sorts of complex analytics without touching production.

When you insert, update, and delete a row in MySQL, 3 corresponding `binlog` events are emitted (`insert`, `update`, `delete`), pushed into an MQ, and then consumed and executed in sequence. Obviously, you *have* to execute them in order, right? If the original sequence was `insert -> update -> delete`, and you accidentally execute them as `delete -> update -> insert`, everything is completely wrong!

In the source database, that record ended up deleted; because you scrambled the order, the record stayed alive in the target database—corrupting the sync.

Let's look at two classic scenarios where ordering breaks:

-   **RabbitMQ**: One queue, multiple consumers. Suppose the producer sends `data1`, `data2`, `data3` in order into a single RabbitMQ queue. Three consumers each pull one message. Consumer 2 finishes first and writes `data2` to the database, followed by `data1` and `data3`. Clearly out of order!

![rabbitmq-order-01](../../high-concurrency/images/rabbitmq-order-01.png)

-   **Kafka**: Suppose we create a topic with three partitions. When publishing, the producer can specify a key—say, an order ID—so all messages for that order are deterministically routed to the same partition, and messages *within* that partition are strictly ordered.<br>When the consumer pulls messages from the partition, they arrive in order too. So far, so good—no disorder yet. Next, however, the consumer might spin up **multiple threads to process messages concurrently** (because single-threaded processing at tens of milliseconds per message only gives tens of messages per second—way too slow). As soon as multiple threads run concurrently, the processing order gets scrambled!

![kafka-order-01](../../high-concurrency/images/kafka-order-01.png)

### Solutions

#### RabbitMQ

Split into multiple queues, with **one consumer per queue**. Sure, it means creating more queues and is a bit more hassle—and if you want higher throughput, you can still use multiple threads *inside* the consumer.

![rabbitmq-order-02](../../high-concurrency/images/rabbitmq-order-02.png)

Alternatively, keep one queue with one consumer, and inside that consumer use in-memory queues to serialize work before dispatching to underlying worker threads.

Specifically, the single consumer doesn't process messages directly; instead, it hashes each message by a key (such as order ID) so messages with the same hash land in the same in-memory queue. That guarantees all messages requiring strict ordering end up in the same in-memory queue and are processed sequentially by one dedicated worker thread.

#### Kafka

-   One topic, one partition, one consumer, single-threaded consumption inside—though single-threaded throughput is usually way too low, so people rarely do this.
-   Create `N` in-memory queues in the consumer, route messages with the same key to the same in-memory queue, and assign `N` worker threads where each thread exclusively consumes from one in-memory queue. That preserves ordering while keeping concurrency high.

![kafka-order-02](../../high-concurrency/images/kafka-order-02.png)
