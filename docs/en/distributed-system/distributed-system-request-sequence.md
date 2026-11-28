# How to Guarantee Request Ordering for Distributed Service APIs

## Interview Questions

How do you guarantee request ordering for distributed service APIs?

## What the Interviewer Is Looking For

Request ordering across distributed service calls can be a real headache. Most of the time you don't need strict ordering—but **sometimes** you genuinely do need **strict sequential guarantees**. Here's an example: Service A calls Service B to insert a record and then delete it. Both requests go out and land on different machines. For whatever reason, the insert request runs a little slower, so the delete request executes first—doing nothing because the record isn't there yet. Then the insert request finally arrives and writes the record into the database. Awkward.

The intended sequence was "insert first -> delete second" so the record shouldn't exist; instead it became "delete first -> insert second" and the record is still sitting there, leaving you scratching your head wondering how on earth that happened.

These are very classic distributed-system pitfalls.

## Deep Dive

First, my general rule of thumb: **design your business logic so that it doesn't require strict cross-request ordering in the first place**. Once you introduce ordering guarantees—such as **distributed locks**—system complexity shoots up, and you run straight into **low throughput**, hot-key contention, and other nasty bottlenecks.

That said, here's an approach we've used in practice. Briefly: first, use Dubbo's **Consistent Hash** load balancing strategy so all requests for a given `order_id` are routed to the exact same provider machine. Then, because that single machine still processes requests concurrently across multiple threads, immediately push requests for the same `order_id` into an **in-memory queue** so they are forcibly serialized and processed in order.

![distributed-system-request-sequence](../../distributed-system/images/distributed-system-request-sequence.png)

However, this opens up a whole new can of worms: what if one particular order receives a ton of requests and turns that single machine into a **hotspot**? Solving those cascading issues drags you into an endless chain of complex workarounds... We've been burned by headaches like this before, so what's the real takeaway?

Whenever possible, eliminate the ordering dependency at the business/API level—for instance, in that insert-then-delete scenario, can the two operations be merged or redesigned into a single idempotent operation so the race condition never arises in the first place?
