# Cache Avalanche, Cache Penetration, and Cache Breakdown

## Interview Questions

What do you know about Redis cache avalanche, cache penetration, and cache breakdown? What happens after Redis crashes? How should a system handle this? How do you deal with Redis cache penetration?

## What the Interviewer Is Looking For

Honestly, this is a guaranteed question whenever caching comes up—because cache avalanche and cache penetration are the two biggest caching hazards. Either they never happen, or when they do, they're catastrophic. So the interviewer is definitely going to ask you about them.

## Deep Dive

### Cache Avalanche

Suppose System A gets 5,000 requests per second at peak every day. Normally, the cache absorbs 4,000 requests per second during peak—but then the cache cluster suffers a total crash. With the cache dead, all 5,000 requests per second slam straight into the database. The database obviously can't survive that: it fires off a few alerts and keels over. At that moment, if you don't have special measures in place, the panicked DBA restarts the database—only for the incoming traffic to immediately kill it again.

That is a **cache avalanche**.

![redis-caching-avalanche](../../high-concurrency/images/redis-caching-avalanche.png)

About three years ago, a well-known Chinese internet company suffered a caching incident that triggered a cache avalanche, bringing down all backend systems. The outage lasted from the afternoon until 3 or 4 AM the next morning and cost the company tens of millions of RMB.

Here is the before/during/after playbook for handling a cache avalanche:

-   **Before**: Redis high availability—master-slave + Sentinel, or Redis Cluster—to avoid total cache collapse.
-   **During**: Local `Ehcache` caching + `Hystrix` rate limiting & service degradation, to keep MySQL from getting killed.
-   **After**: Redis persistence, so once Redis restarts, it automatically loads data from disk and rapidly warms the cache back up.

![redis-caching-avalanche-solution](../../high-concurrency/images/redis-caching-avalanche-solution.png)

When a user sends a request, System A first checks local `Ehcache`; if it misses there, it checks Redis. If neither `Ehcache` nor Redis has it, it queries the database and writes the result into both `Ehcache` and Redis.

With the rate-limiting component, you configure how many requests per second are allowed through. What about the excess requests that get rejected? **Fallback (service degradation)!** You can return a default value, a friendly message, or a null/empty result.

Benefits:

-   The database will never die, because the rate limiter guarantees only a bounded number of requests per second pass through.
-   As long as the database stays alive, say 2/5 of user requests can still be served normally.
-   As long as 2/5 of requests succeed, your system isn't dead—to the user, maybe clicking refresh fails a couple of times, but after a couple more clicks the page loads.

### Cache Penetration

Suppose System A receives 5,000 requests per second, and 4,000 of them are malicious attack traffic from hackers.

For those 4,000 malicious requests, nothing exists in the cache—and every time you query the database, nothing exists there either.

For example, suppose database IDs start at 1, and a hacker sends requests where all the IDs are negative numbers. They won't be in the cache, so every request **treats the cache as invisible** and goes straight to the database. This kind of malicious cache-penetration attack will kill your database outright.

![redis-caching-penetration](../../high-concurrency/images/redis-caching-penetration.png)

The fix is simple: whenever System A queries the database and finds nothing, write an empty placeholder value into the cache—like `set -999 UNKNOWN`—and give it a short TTL. That way, the next time the same key comes in before the cache entry expires, it gets served straight from the cache.

Of course, if the hacker uses a *different* negative ID on every single request, caching empty values won't help much. A more common approach is placing a **Bloom filter** in front of the cache, hashing and mapping all valid keys from the database into the Bloom filter. Then each incoming request is checked like this:

-   If the requested key does not exist in the Bloom filter, you know for a fact it cannot exist in the database, so the system can immediately return "not found."
-   If the requested key exists in the Bloom filter, proceed to query the cache as normal.

Using a Bloom filter acts as an effective first-pass gatekeeper on incoming requests, preventing query overload caused by non-existent data.

![redis-caching-avoid-penetration](../../high-concurrency/images/redis-caching-avoid-penetration.png)

### Cache Breakdown (Hotspot Invalid)

Cache breakdown happens when a particular key is extremely hot—receiving massive, concentrated concurrent traffic—and the instant that key expires, a flood of requests punches straight through the cache into the database, just like punching a hole in a barrier wall.

Depending on the scenario, here are the ways to handle it:

-   If the cached data essentially never updates, you can configure that hot key to never expire.
-   If the cached data updates infrequently and the entire cache-refresh flow is fast, you can use a distributed mutex lock (built on Redis, ZooKeeper, etc.) or a local mutex lock so only a tiny number of threads query the database and rebuild the cache, while all other threads read the fresh cache once the lock is released.
-   If the cached data updates frequently or rebuilding the cache takes a long time, you can use a background scheduled thread to proactively rebuild the cache or extend its TTL before it expires, ensuring all requests can always hit the cached entry.
