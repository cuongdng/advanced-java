# How Do You Smoothly Transition to Database and Table Sharding?

## Interview Question

Suppose you currently have an unsharded system, and in the future you need to split it into sharded databases and tables. How should you design the migration so the system can **dynamically switch** from unsharded to sharded?

## What the Interviewer Is Looking For

Look at the progression here: by now you understand *why* we shard, you know the popular sharding middleware, and you've designed *how* to shard (horizontal sharding, vertical sharding, table sharding). Now comes the next question: how do you actually migrate your existing single-database, single-table system onto the sharded databases and tables?

Every question links to the next—the interviewer wants to see if you've actually lived through the entire end-to-end process.

## Deep Dive

There are several ways to pull this off, ranging from quick-and-dirty to rock-solid production grade. We've tried them all, so let me walk you through each one.

### Maintenance-Window (Downtime) Migration

Let me start with the simplest, most brute-force approach. Everyone hops on for ops at midnight; you post a maintenance banner on your website or app saying the service will be unavailable from 12:00 AM to 6:00 AM.

At midnight, you shut down the system so no new write traffic comes in—now the old single database/table is completely frozen. Then you fire up a **one-off data-export tool** you wrote ahead of time, read all the rows out of the old single database/table as fast as you can, and write them into the new sharded databases and tables.

Once the data copy finishes, great! You update the system's database connection configs—along with any code or SQL changes if needed—and deploy the latest code pointing straight at the new sharded databases and tables.

Run a quick verification, everything checks out, awesome! Everyone stretches, admires the 4:00 AM city skyline out the window, and grabs a cab home.

Of course, this approach is pretty basic—anyone can do it. Let's look at a much more sophisticated approach.

![database-shard-method-1](../../high-concurrency/images/database-shard-method-1.png)

### Dual-Write Migration

This is the migration strategy we normally use in practice. It's way more reliable, requires zero downtime, and nobody has to watch the 4:00 AM sunrise from the office.

In short, everywhere in the live application that writes to the database—every insert, update, and delete—**in addition to writing to the old database, you also add writes to the new sharded databases**. That's what **dual-write** means: writing to both the old database and the new databases at the same time.

Then, once the **dual-write code is deployed**, the new databases are still missing all the historical data. So you kick off that historical data-sync tool we mentioned earlier to read from the old database and backfill into the new databases. When writing, you check a timestamp column like `gmt_modified` (last updated time): you only write a row into the new DB if the row doesn't exist there yet, or if the record read from the old DB is newer than what's in the new DB. Put simply: **never let stale historical data overwrite newer writes**.

After one full pass of backfilling, there could still be some inconsistencies. So you run an automated verification script that compares every row in every table between the old DB and the new DBs. Wherever it spots a mismatch, it reads the row from the old DB and re-writes it to the new DB. You repeat this verify-and-repair loop until every table in both the old and new databases matches 100%.

Once the data is completely consistent, you're golden! You deploy a new release whose code reads and writes *only* against the sharded databases and tables, and just like that you've switched over cleanly—without hours of downtime. Very smooth. That's pretty much how serious production data migrations are done nowadays.

![database-shard-method-2](../../high-concurrency/images/database-shard-method-2.png)
