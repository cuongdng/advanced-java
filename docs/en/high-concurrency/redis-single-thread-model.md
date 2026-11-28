# Differences Between Redis and Memcached

## Interview Questions

What are the differences between Redis and Memcached? What is Redis's thread model? Why can single-threaded Redis support high concurrency?

## What the Interviewer Is Looking For

This is probably the most fundamental question when discussing Redis. One of Redis's core internal principles and characteristics is that Redis actually uses a **single-threaded working model**. If you don't even know that, how could you possibly troubleshoot issues when playing with Redis in production?

The interviewer might also ask you about the differences between Redis and Memcached. Memcached used to be the go-to caching solution at major internet companies years ago, though nowadays almost everyone uses Redis and very few companies still use Memcached.

## Deep Dive

### What are the differences between Redis and Memcached?

#### Redis supports complex data structures

Compared to Memcached, Redis has [more data structures](./redis-data-types.md) and supports richer data operations. If you need your cache to support more complex structures and operations, Redis is a great choice.

#### Redis natively supports cluster mode

Starting in Redis 3.x, Redis natively supports Cluster mode, whereas Memcached has no native cluster mode and relies on the client to shard writes across nodes in the cluster.

#### Performance comparison

Because Redis only uses a **single core**, whereas Memcached can use **multiple cores**, on average per core Redis outperforms Memcached when storing small data. However, for data larger than 100 KB, Memcached outperforms Redis. Although Redis has recently been optimizing its performance for storing large payloads, it still lags slightly behind Memcached.

### Redis's Thread Model

Internally, Redis uses a `file event handler`, and this file event handler is single-threaded—which is why Redis is called a single-threaded model. It uses an I/O multiplexing mechanism to monitor multiple sockets simultaneously, pushes sockets that generate events into an in-memory queue, and an event dispatcher selects the corresponding event handler based on the event type on each socket.

The file event handler consists of 4 parts:

-   Multiple sockets
-   The I/O multiplexer
-   The file event dispatcher
-   Event handlers (connection accept handler, command request handler, command reply handler)

Multiple sockets may concurrently trigger different operations, with each operation corresponding to a different file event. However, the I/O multiplexer monitors all those sockets and places sockets with triggered events into a queue. The event dispatcher pops one socket at a time from the queue and hands it off to the corresponding event handler based on the socket's event type.

Let's walk through a single communication cycle between a client and Redis:

![Redis-single-thread-model](../../high-concurrency/images/redis-single-thread-model.png)

Understand that communication happens over sockets—if you're fuzzy on this, go brush up on socket network programming first.

First, when the Redis server process initializes, it associates the server socket's `AE_READABLE` event with the connection accept handler.

Client `socket01` requests to establish a connection with the Redis process's server socket. At this point, the server socket generates an `AE_READABLE` event. After the I/O multiplexer detects the event on the server socket, it pushes that socket into the queue. The file event dispatcher pulls the socket from the queue and hands it to the **connection accept handler**. The connection accept handler creates `socket01` for communicating with the client and associates `socket01`'s `AE_READABLE` event with the command request handler.

Now suppose the client sends a `set key value` request. `socket01` in Redis generates an `AE_READABLE` event, and the I/O multiplexer pushes `socket01` into the queue. The event dispatcher picks up the `AE_READABLE` event from `socket01` in the queue; since `socket01`'s `AE_READABLE` event was previously bound to the command request handler, the event dispatcher passes the event to the command request handler. The command request handler reads `key value` from `socket01` and sets `key value` in its own memory. Once done, it binds `socket01`'s `AE_WRITABLE` event to the command reply handler.

When the client is ready to receive the response, `socket01` in Redis generates an `AE_WRITABLE` event, which is likewise pushed into the queue. The event dispatcher finds the associated command reply handler, which writes the result of the operation—say, `ok`—to `socket01`, and then disassociates `socket01`'s `AE_WRITABLE` event from the command reply handler.

That completes a full communication round-trip. For a systematic deep dive into Redis communication internals, I recommend reading *[The Design and Implementation of Redis by Huang Jianhong](https://github.com/doocs/technical-books#database)*.

### Why is Redis's single-threaded model so efficient?

-   Pure in-memory operations.
-   Built around non-blocking I/O multiplexing.
-   Written in C—generally speaking, C programs sit "closer" to the operating system and execute faster.
-   Being single-threaded avoids frequent context-switching overhead and prevents race conditions that multi-threading can introduce.

### Redis 6.0 Introduces Multi-Threading

**Heads up!** Versions after Redis 6.0 moved away from a strictly single-threaded design—**Redis, which originally ran single-threaded, has begun selectively adopting a multi-threaded model**.

We just spent all that time emphasizing how efficient Redis's single-threaded model is, so why bring in multi-threading now? It actually shows that in certain areas, single-threading no longer holds the advantage. Because Read/Write network system calls take up most of the CPU time during Redis execution, making network I/O multi-threaded gives a huge performance boost.

**The multi-threaded part of Redis is only used for reading/writing network data and parsing protocols; command execution is still single-threaded.** It was designed this way so Redis wouldn't become overly complex from multi-threading—having to manage concurrency issues across keys, Lua scripts, transactions, `LPUSH`/`LPOP`, and so on.

### Summary

Redis chose a single-threaded model for handling client requests mainly because CPU is not the bottleneck for a Redis server—the performance gains of a multi-threaded model wouldn't outweigh the development and maintenance costs, and the system's bottleneck lies primarily in network I/O operations. Conversely, Redis introduced multi-threading out of performance considerations too: for deleting large key-value pairs, releasing memory asynchronously across multiple threads (without blocking network I/O, since network I/O and memory-freeing command execution aren't on the same thread) reduces the time spent blocking Redis's main thread and improves execution efficiency.
