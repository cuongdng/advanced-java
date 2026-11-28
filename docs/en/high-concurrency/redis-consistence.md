# Cache and Database Consistency Issues

## Interview Questions

How do you guarantee dual-write consistency between cache and database?

## What the Interviewer Is Looking For

As soon as you use a cache, you run into dual storage and dual writes across the cache and the database. And whenever you do dual writes, data consistency problems are inevitable—so how do you solve them?

## Deep Dive

Generally speaking, if your system can tolerate occasional brief inconsistency between the cache and the database—meaning your system **does not strictly require** "cache + database" to stay 100% consistent at all times—it's best *not* to use the heavy approach of **serializing read and write requests** through an **in-memory queue**.

Serialization guarantees inconsistency will never happen, sure, but it also slashes system throughput, forcing you to burn several times as many machines just to handle production traffic.

### Cache Aside Pattern

The most classic read/write pattern for cache + database is the **Cache Aside Pattern**:

-   **On reads**: Read the cache first. If the cache misses, read from the database, put the fetched data into the cache, and return the response.
-   **On updates**: **Update the database first, then delete the cache.**

**Why delete the cache instead of updating it?**

The reason is simple: in real-world, slightly complex caching scenarios, a cached value isn't always just a raw row pulled straight from a database table.

For example, updating one column in one table might mean its corresponding cache entry has to query two other tables and run some calculations before producing the latest cached value.

On top of that, updating the cache can be expensive. Should every single database modification really trigger an update to the corresponding cache entry? Maybe in simple cases, yes—but for **scenarios with complex cache computation**, no way. Suppose you frequently modify multiple tables tied to a cache key, and you also keep updating the cache every time. The real question is: **is that cache entry even being read frequently?**

For example, suppose fields in tables tied to a cache entry are modified 20 or 100 times in 1 minute, causing the cache to be recomputed and updated 20 or 100 times—yet that cache entry is only read **once** in that entire minute, meaning there's **a ton of cold data**. If you simply *delete* the cache entry instead, then within that minute the cache is only recomputed **once**, slashing overhead dramatically. **Only compute the cache when it's actually used.**

Deleting rather than updating the cache is really just lazy evaluation—don't redo expensive calculations on every write regardless of whether anyone needs the result; wait until someone actually requests it to recompute. Just like MyBatis and Hibernate use lazy loading: when you query a department that has a list of 1,000 employees, there's no reason to fetch all 1,000 employees every single time you query the department. 80% of the time, the caller only wants the department info itself—so you fetch the department first, and only query the 1,000 employees from the database if the caller actually accesses them.

### Basic Cache Inconsistency Problem and Solutions

The problem: You update the database first, then delete the cache. If deleting the cache fails, the database ends up with the new data while the cache still holds the old data—causing data inconsistency.

![redis-junior-inconsistent](../../high-concurrency/images/redis-junior-inconsistent.png)

**Approach 1**: Delete the cache first, then update the database. If updating the database fails, the database still holds the old data and the cache is empty, so there is no inconsistency—the next read misses the cache, reads the old data from the database, and repopulates the cache.

**Approach 2**: Delayed double deletion. You still update the database first and delete the cache, with one twist: you run that delete action a second time shortly afterward—say, 5 seconds later.

```java
public void set(key, value) {
    putToDb(key, value);
    deleteFromRedis(key);

    // ... a few seconds later
    deleteFromRedis(key);
}
```

You have several ways to schedule that second delete: 1. Using a `DelayQueue`—though if the JVM process dies, you risk losing the update; 2. Putting it on a Message Queue (`MQ`)—which adds coding complexity. In short, you need to weigh all factors and pick the most reasonable design for your system.

### Deep Dive into Complex Data Inconsistency

Suppose data changes: Thread A deletes the cache first and is about to update the database, but hasn't updated it yet. Meanwhile, a read request (Thread B) arrives, checks the cache, sees it's empty, queries the database, **reads the stale pre-update data**, and writes it back into the cache. Then Thread A finishes updating the database. Oops—now the database and the cache are out of sync...

**Why does this bug show up under high-concurrency traffic with hundreds of millions of requests?**

This race condition only occurs when reads and writes happen concurrently on the same piece of data. If your concurrency is low—especially read concurrency, say 10,000 visits a day—this inconsistency scenario almost never happens. But if you get hundreds of millions of requests a day and tens of thousands of concurrent reads per second, the moment any write request updates data every second, **the database + cache inconsistency described above becomes very likely**.

**Here is the solution:**

When updating data, route the operation based on the **unique identifier of the data** into an in-JVM queue. When reading data, if it's not found in the cache, route the "read data + update cache" operation—using the same unique identifier—into the **exact same** in-JVM queue.

Each queue maps to one worker thread, and each worker thread pulls operations **serially** and executes them one by one. That way, when a write operation deletes the cache and begins updating the database (not finished yet), and a read request arrives and misses the cache, the cache-update request goes into the queue, backs up behind the in-flight write, and the read request waits synchronously for the cache update to finish.

There's a nice **optimization** here: having **multiple queued cache-update requests stacked together** in one queue makes no sense. So you can deduplicate/filter them: if there is already a cache-update request sitting in the queue, don't enqueue another one—just wait for the earlier update operation to finish.

Only after the worker thread for that queue finishes the previous database update does it execute the next operation—the cache update—at which point it reads the latest value from the database and writes it to the cache.

If the read request is still within its wait timeout and keeps polling until it sees the value appear, it returns it directly; if the wait exceeds a threshold, it falls back to reading the current value directly from the database.

Things to watch out for with this solution under high concurrency:

-   **Long blocking on read requests**

Because read requests become lightly asynchronous, you must pay close attention to read timeouts—every read request has to return within its timeout window.

The biggest risk of this solution is **very frequent data updates**, causing a huge backlog of update operations in the queue, which makes **read requests time out en masse** and forces a flood of requests straight to the database. Be sure to run realistic simulations to measure your actual data update frequency.

Also, because a single queue can accumulate update operations for multiple different items, you need to benchmark based on your business workload—you may need to **deploy multiple service instances**, each handling updates for a subset of items. Suppose one in-memory queue backs up 100 inventory-update operations for products, and each takes 10ms to complete; then a read request for the last product would have to wait `10 * 100 = 1000ms = 1s` before getting data, resulting in **long read blocking**.

You must run load tests and simulate production based on real traffic patterns to check how many update operations can pile up in an in-memory queue at peak load and how long the last corresponding read request might hang. If your read SLA is 200ms and your math shows that even at peak load at most 10 updates queue up (200ms max wait), you're in good shape.

**If too many update operations can back up in one in-memory queue**, then you need to **add more machines** so each service instance handles fewer items, keeping the backlog per queue small.

In practice, based on real project experience, data write frequency is usually quite low, so the backlog in any queue is normally tiny. In read-heavy, cache-backed architectures, write requests are typically rare—getting a few hundred write QPS per second is already a lot.

Let's do a **quick back-of-the-envelope calculation**:

Suppose there are 500 writes per second. Split into 5 slices per second, that's 100 writes every 200ms. Distributed across 20 in-memory queues, each queue gets at most ~5 write operations. If benchmarking shows each write finishes in around 20ms, then a read request hitting one of those queues only hangs briefly and easily returns within 200ms.

From that quick math, a single machine handles a few hundred write QPS without breaking a sweat. If write QPS grows 10x, scale out 10x as many machines, each with 20 queues.

-   **Excessive read concurrency**

You also need thorough load testing to check another risk under the scenario above: a sudden burst of read requests hanging on the service for a few dozen milliseconds—can your service survive it, and how many machines does it take to absorb the worst-case peak?

That said, because not all data updates at the exact same instant and caches don't all expire simultaneously, usually only a small subset of items have their caches invalidated at any moment, so read concurrency targeting those specific items shouldn't be huge.

-   **Request routing across multiple service instances**

If the service is deployed across multiple instances, you must **guarantee** that both data-update requests and cache-update requests for the same item are **routed by Nginx to the exact same service instance**.

For example, all read and write requests for the same product must route to the same machine—either via custom hash routing between services based on a request parameter, or via Nginx's hash-based routing.

-   **Hot-item routing causing traffic skew**

What if read/write traffic for one super-hot product is huge and all of it hits the same queue on the same machine, overloading that node? Remember that the cache is only cleared when the product data is actually updated, which is the only window where concurrent read/write contention hits that queue. So depending on your business, if update frequency isn't too high, the impact isn't severe—though certain machines may indeed see slightly higher load.

---

For a detailed discussion of this interview question, see [#54](https://github.com/doocs/advanced-java/issues/54).
