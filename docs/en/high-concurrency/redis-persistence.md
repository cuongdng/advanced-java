# Redis Persistence Mechanisms

## Interview Questions

What persistence mechanisms does Redis offer? What are the pros and cons of each? How are these persistence mechanisms implemented under the hood?

## What the Interviewer Is Looking For

If Redis only kept data cached in memory, then if Redis crashed and restarted, everything in memory would be completely wiped out. You have to use Redis's persistence mechanisms so that while data is written to memory, it is also asynchronously flushed to disk files for durability.

That way, if Redis crashes and restarts, it can automatically reload the previously persisted data from disk. You might still lose a tiny bit of data, but at least you won't lose everything.

Just like before, this targets real production headaches: if Redis dies and restarts, doesn't all in-memory data vanish? Can you recover the data on restart?

## Deep Dive

Persistence is primarily for disaster recovery and data restoration, and it also plays a direct role in high availability. Say your Redis goes down completely—now Redis is unavailable, and your top priority is making Redis available again as fast as possible.

You restart Redis to get it serving traffic quickly—but if you never backed up the data, even after Redis starts up, it's useless because all the data is gone!

What happens next? A flood of requests comes in, every single cache lookup misses because nothing's in Redis, and boom—you hit a **cache avalanche**. Every request that misses Redis slams straight into your source of truth like MySQL, which suddenly gets hit with massive concurrency and crashes too...

If you set up Redis persistence properly and build enterprise-grade backup and recovery plans, then even if Redis fails, you can restore quickly from backups and resume serving traffic immediately.

### Two Redis Persistence Mechanisms

-   **RDB**: RDB persistence performs **periodic** snapshots of the data in Redis.
-   **AOF**: AOF logs every write command in `append-only` mode to a log file. When Redis restarts, it reconstructs the entire dataset by **replaying** the write commands from the AOF log.

With either RDB or AOF, you can persist Redis's in-memory data to disk, and then back those files up elsewhere—for example, to cloud storage like Alibaba Cloud.

If Redis dies and both RAM and local disk on the server are lost, you can copy your backed-up data back from cloud storage into the configured directory and restart Redis. Redis will automatically restore the in-memory dataset from the persistence files and resume serving traffic.

If both RDB and AOF are enabled at the same time, Redis uses **AOF** to rebuild the dataset on restart because the data in AOF is **more complete**.

#### Pros and Cons of RDB

-   RDB produces multiple snapshot files, each representing Redis's state at a specific point in time. Having multiple standalone snapshot files makes it **ideal for cold backups**—you can ship these complete data files off to remote secure storage like Amazon S3 (or Alibaba Cloud ODPS in China) on a scheduled backup policy.
-   RDB has minimal impact on Redis's read/write performance, keeping Redis **running fast**, because the main Redis process only needs to `fork` a child process and let the child handle the disk I/O for RDB persistence.
-   Compared to AOF, restarting and recovering a Redis process directly from an RDB file is much faster.
-   If you want to minimize data loss during a Redis crash, RDB isn't as good as AOF. Typically, RDB snapshots are generated every 5 minutes or longer, meaning you have to accept losing the last 5 minutes (or more) of data if the Redis process dies.
-   Every time RDB forks a child process to generate a snapshot, if the dataset is very large, it can freeze client requests for several milliseconds or even several seconds.

#### Pros and Cons of AOF

-   AOF protects better against data loss: typically, AOF runs `fsync` once every second on a background thread, so you lose at most 1 second of data.
-   The AOF log file is written in `append-only` mode, so there's zero disk-seek overhead—write performance is very high, and the file isn't easily corrupted (even if the tail gets truncated, it's easy to repair).
-   Even when the AOF log file grows huge and triggers a background rewrite, it doesn't block client reads and writes. During `rewrite`, Redis compacts the commands to produce the minimal log needed to reconstruct the dataset. While creating the new log file, writes continue to the old log file; once the newly merged log file is ready, Redis atomically swaps the old and new files.
-   Because AOF logs commands in a fairly human-readable format, it is **great for emergency recovery after catastrophic accidental deletions**. For example, if someone accidentally runs `flushall` and wipes all data—provided a background `rewrite` hasn't happened yet—you can immediately copy the AOF file, delete the trailing `flushall` command, put the `AOF` file back, and let Redis's recovery mechanism restore all your data automatically.
-   For the exact same dataset, an AOF log file is typically larger than an RDB snapshot file.
-   With AOF enabled, supported write QPS is lower than with RDB, because AOF is usually configured to `fsync` once per second (though at once per second, performance is still quite high; if you set it to `fsync` on every single write, QPS plummets and Redis performance drops drastically).
-   Historically, AOF has had bugs where replaying the recorded AOF log didn't reconstruct the exact same dataset. In general, a complex command-log `merge`-and-replay mechanism like AOF is more fragile and bug-prone than simply dumping a full snapshot file like RDB. To avoid bugs introduced during `rewrite`, AOF doesn't merge old command logs—instead, it **reconstructs the commands directly from the current data in memory**, making it much more robust.

### How to Choose Between RDB and AOF

-   Don't use RDB alone, because you'll lose too much data;
-   Don't use AOF alone either, for two reasons: first, cold-backup recovery from AOF is slower than from RDB; second, RDB's simple, brute-force snapshots are more robust and avoid potential bugs in AOF's more complex backup/recovery mechanics;
-   Redis lets you enable both persistence mechanisms together: use AOF to prevent data loss as your primary recovery choice, and use RDB for periodic cold backups so you still have fast recovery if the AOF file is ever lost or corrupted.
