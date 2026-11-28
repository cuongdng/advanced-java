# Redis Expiration Policies and the LRU Algorithm

## Interview Questions

What are Redis's expiration policies? What are its memory eviction mechanisms? Write an LRU implementation by hand.

## What the Interviewer Is Looking For

If you don't even know this and draw a blank right away, then when you write production code, you'll naively assume anything written to Redis stays there forever—leading to all sorts of bugs down the road. Who's taking the blame for that?

Two common questions come up in real life:

-   Why did the data I wrote to Redis disappear?

Some developers run into this in production: Redis keeps dropping data—you write something in, and a bit later it's gone. Good grief, my friend, asking that question proves you're using Redis wrong. Redis is a cache, and you're treating it like persistent storage, aren't you?

What is a cache? Using memory as a cache. Is memory infinite? Memory is precious and limited, whereas disk is cheap and abundant. A machine might only have a few dozen GBs of RAM, while having several TBs of hard drive space. Redis relies primarily on memory for high-performance, high-concurrency reads and writes.

Since memory is limited—say Redis is only allowed to use 10 GB—what happens if you try to cram 20 GB of data into it? Naturally, it's going to evict 10 GB of data and keep 10 GB. Which data gets evicted and which gets kept? Obviously it wipes out the rarely used data and keeps the frequently used data.

-   The data clearly expired, so why is it still taking up memory?

This is determined by Redis's expiration policy.

## Deep Dive

### Redis Expiration Policy

Redis's expiration policy is: **periodic deletion + lazy deletion**.

**Periodic deletion** means that by default, Redis randomly samples a number of keys with an expiration time set every 100ms, checks whether they have expired, and deletes them if so.

Suppose Redis holds 100,000 keys, all with expiration times. If you checked all 100,000 keys every few hundred milliseconds, Redis would basically keel over—CPU load would skyrocket just checking for expired keys. Notice that it does *not* scan every single key with an expiration every 100ms; that would be a performance **disaster**. Instead, Redis **randomly samples** a subset of keys every 100ms to check and delete.

The catch, though, is that periodic deletion can miss plenty of expired keys that never get cleaned up on time. What then? That's where **lazy deletion** comes in. Whenever you try to fetch a key, Redis checks whether that key has an expiration time and whether it has expired. If it has expired, Redis deletes it right then and returns nothing.

> When fetching a key, if the key has already expired, Redis deletes it and returns nothing.

Even so, there's still a gap: what if periodic deletion misses a ton of expired keys, and you never query them either so lazy deletion never triggers? What if massive amounts of expired keys pile up in memory until Redis runs out of RAM?

The answer: **memory eviction mechanisms kick in**.

### Memory Eviction Mechanisms

Redis has the following memory eviction policies:

-   `noeviction`: When memory is insufficient to accommodate newly written data, new write operations return an error. Almost nobody uses this—it's way too nasty.
-   **`allkeys-lru`**: When memory is insufficient to accommodate newly written data, remove the least recently used key from the **entire keyspace** (this is the **most commonly used**).
-   `allkeys-random`: When memory is insufficient to accommodate newly written data, randomly remove a key from the **entire keyspace**. Nobody really uses this either—why delete randomly when you obviously want to boot the least recently used keys?
-   `volatile-lru`: When memory is insufficient to accommodate newly written data, remove the least recently used key from the **keyspace of keys with an expiration set** (generally not ideal).
-   `volatile-random`: When memory is insufficient to accommodate newly written data, **randomly remove** a key from the **keyspace of keys with an expiration set**.
-   `volatile-ttl`: When memory is insufficient to accommodate newly written data, keys in the **keyspace of keys with an expiration set** that have an **earlier expiration time** are evicted first.

### Hand-Writing an LRU Algorithm

LRU stands for Least Recently Used. In other words, the LRU algorithm evicts the least recently used cache entries to make room for newly used ones. Since the most frequently read items are usually read the most times, using an LRU algorithm well boosts caching efficiency for hot data and improves memory utilization of the cache service.

So how do you implement it?

Actually, the idea is super simple—just like the diagram below illustrates.

![](../../high-concurrency/images/lru.png)

Could you write a raw from-scratch LRU algorithm on the spot? That's way too much code for an interview whiteboard—hardly realistic.

You aren't expected to hand-craft an LRU from bare primitives on the spot, but you should at least know how to implement a Java version of LRU using existing JDK data structures.

![](../../high-concurrency/images/lru-cache.png)

```java
public class LRUCache<K, V> extends LinkedHashMap<K, V> {
    private int capacity;

    /**
     * Pass in the maximum number of items that can be cached
     *
     * @param capacity cache size
     */
    public LRUCache(int capacity) {
        super(capacity, 0.75f, true);
        this.capacity = capacity;
    }

    /**
     * Returns true if the number of entries in the map exceeds the configured max capacity,
     * removing the oldest entry when a new object is inserted
     *
     * @param eldest the eldest entry
     * @return true to remove the eldest entry
     */
    @Override
    protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
        // Automatically remove the oldest entry when the number of items in the map exceeds the specified cache capacity
        return size() > capacity;
    }
}
```
