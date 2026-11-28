# Optimizing Elasticsearch Query Performance

## Interview Questions

How do you improve query performance in ES when data volume is huge (billions of records)?

## What the Interviewer Is Looking For

This question is guaranteed to come up—frankly, it's a litmus test for whether you've actually run ES in production. Why? Because ES isn't magically fast out of the box! Once data grows big—especially into hundreds of millions or billions of records—you'll get a nasty shock when a search suddenly takes `5~10s`. Worse, the *first* search takes `5~10s`, and then subsequent searches suddenly fly in a few hundred milliseconds.

If you've never really used ES beyond playing with a local demo, you'll blank out on why every user's cold query stalls and drags—instantly exposing that you haven't operated ES at scale.

## Deep Dive

Honestly, there is no silver bullet for ES performance tuning. What do I mean? **Don't expect to tweak a single magic config parameter and fix every slow query.** Sometimes a config tweak or query rewrite solves a specific bottleneck, sure—but never across all scenarios.

### The #1 Weapon for ES Performance: `filesystem cache`

All data you write into ES ends up in disk files, and **when you query**, the OS automatically caches those disk files into the `filesystem cache` (OS page cache).

![es-search-process](../../high-concurrency/images/es-search-process.png)

ES relies *heavily* on the underlying `filesystem cache`. If you give the `filesystem cache` enough RAM to hold all your `idx segment files` (index data files), practically every search hits pure memory—and performance will be blazing fast.

How big is the performance gap? From our own load tests and benchmarks, hitting disk almost always pushes queries into seconds—`1s`, `5s`, `10s`. Hitting `filesystem cache` (pure RAM) is an order of magnitude faster—typically milliseconds, anywhere from a few milliseconds to a couple hundred milliseconds.

Here's a real-world example. A company had 3 ES nodes, each with what looked like plenty of RAM—64 GB, so `64 * 3 = 192 GB` total. They allocated `32 GB` to the ES JVM heap on every node, leaving `32 GB` per node (`32 * 3 = 96 GB` cluster-wide) for the `filesystem cache`. Meanwhile, the index files on disk across the 3 nodes totaled `1 TB`—around `300 GB` per machine. How do you think performance looked? With only ~100 GB of `filesystem cache` for 1 TB of index data, barely a tenth of the index fit in memory! Most searches had to hit disk, and performance was awful.

At the end of the day, for ES to perform well, ideally your machines' `filesystem cache` should be able to hold at least half of your total index data—or better yet, all of it.

From our own production experience, the sweet spot is storing **only the bare minimum searchable fields** in ES. If your cluster has 100 GB available for `filesystem cache`, keep your ES index size under `100 GB`. That way nearly every search hits RAM and completes well under 1 second.

Suppose each record has 30 fields (`id, name, age, ...`), yet you only ever search by `id`, `name`, and `age`. If you blindly dump all 30 fields into ES, `90%` of the stored data isn't even searched—yet it hogs precious `filesystem cache` space! The larger each document is, the fewer documents fit in `filesystem cache`. Instead, write **only the few searchable fields** (`id, name, age`) into ES, and store the full records in MySQL or HBase—we usually recommend an **`ES + HBase`** architecture.

HBase excels at **online storage of massive datasets**: you can pour huge volumes of data into HBase and run simple lookups by row key (`id`) or range scans—no complex search needed. You search ES by `name` and `age`, get back say 20 `doc id`s in ~20ms, then fetch the full 20 records by `doc id` from HBase in ~30ms. Whereas dumping 1 TB into ES gave you `5~10s` queries, `ES + HBase` brings every query down to ~50ms!

Keep the ES index size less than or only slightly larger than the total `filesystem cache` RAM.

### Data Warm-up (Cache Preloading)

What if even after trimming fields, the index size on each ES node is still double the `filesystem cache`—say 60 GB of index data per node with 30 GB of `filesystem cache`, leaving 30 GB on disk?

You can do **data warm-up**.

For instance, on a platform like Weibo (Twitter), you know certain celebrity accounts get tons of traffic. Build a background job that periodically queries those hot accounts/posts so the OS loads their index segments into the `filesystem cache`. When real users search or view that hot data, it's served straight from RAM—super fast.

Or in e-commerce, if certain hot products like the latest iPhone get tons of views, have a background job query those hot items every minute to keep them warm in the `filesystem cache`.

For data you know is hot and frequently accessed, **build a dedicated cache warm-up subsystem** that periodically runs queries against hot data to pull it into the `filesystem cache`. User-facing latency will improve dramatically.

### Hot/Cold Data Separation

Just like horizontal sharding in MySQL, you can separate rarely accessed cold data into one index and frequently accessed hot data into another. Writing **cold data to one index and hot data to a separate index** prevents cold queries from **evicting hot data out of the `filesystem os cache`**.

For example, suppose you have 6 machines and 2 indexes (3 shards each): put the hot-data index on 3 machines and the cold-data index on the other 3 machines. Since 90% of traffic hits the hot-data index—say only 10% of total data volume—nearly 100% of that hot index fits comfortably inside `filesystem cache`, keeping hot queries super fast. Meanwhile, the cold index sits on completely separate machines, completely isolated from hot data. Even if the 10% of queries hitting cold data are slower because they read from disk, they never pollute the hot nodes.

### Document Data Modeling

In MySQL, people write complex `JOIN` queries all the time. In ES, avoid complex relational queries at all costs—performance is terrible.

Instead, **denormalize and pre-join data in your Java application** before writing it into ES, so search queries never need ES `join` syntax.

Document modeling matters enormously: don't try to force complex relational work onto search time. ES is only good at certain access patterns—don't make it do things it's bad at. Pre-compute and flatten during ingestion whenever possible, and avoid heavy features like `join`, `nested`, and `parent-child` queries, which all perform poorly at scale.

### Optimizing Pagination Performance

Pagination in ES has a notorious trap. Why? Suppose you have 10 items per page and query page 100 (`from=990, size=10`). Every shard has to fetch its top 1,000 matching docs and send them to the coordinating node. With 5 shards, that's 5,000 docs shipped to the coordinating node, which then merges, sorts, and discards 4,990 of them just to return the 10 docs for page 100!

Think about why: in a distributed system, you can't ask 5 shards for 2 docs each and hope that combines into page 100! Each shard **must** return 1,000 results so the coordinating node can globally sort, filter, and slice out page 100. The deeper you paginate, the more results every shard has to collect and the heavier the sort/merge overhead on the coordinating node—making deep pagination painfully slow.

We hit this in production too: the first few pages returned in tens of milliseconds, while jumping to page 10 or deeper took `5~10` seconds!

How do you solve it?

#### Disallow Deep Pagination

Tell the product manager straight up: the system shouldn't allow jumping to arbitrarily deep pages—the deeper you paginate, the worse performance gets.

#### Infinite Scroll Feeds (Like Social/E-Commerce Apps)

For feeds like Weibo or app recommendation lists where users keep scrolling down page after page, use the **`scroll` API** (look up the exact syntax in the ES docs).

`scroll` creates a **point-in-time snapshot** of the search results and lets you step forward using a **cursor** (`scroll_id`), fetching one page after another in milliseconds—vastly faster than `from/size`.

The catch is that it only fits sequential scrolling feeds—**you cannot jump arbitrarily to random pages** (e.g., page 10 -> page 120 -> back to page 58). That's actually why many modern apps and websites only let you scroll down page by page instead of jumping to arbitrary page numbers.

When initializing a `scroll` search, you specify a `scroll` timeout telling ES how long to keep the search context alive—just make sure a user doesn't keep scrolling for hours past the timeout, or the scroll will expire and fail.

Aside from the `scroll` API, you can also use **`search_after`**. The idea behind `search_after` is using the sort values of the last document on the current page to fetch the next page—which likewise only allows forward sequential paging, not random page jumps, and requires a tie-breaker field with unique values in your `sort` clause.
