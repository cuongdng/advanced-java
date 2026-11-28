# Dynamic Scaling Plan for Sharded Databases and Tables

## Interview Question

How do you design a database and table sharding architecture that supports dynamic scaling out (and scaling in)?

## What the Interviewer Is Looking For

When it comes to database and table sharding, here is the typical lifecycle you have to deal with:

-   Pick a database middleware, research it, learn it, and test it;
-   Design your sharding scheme—how many databases and how many tables per database, e.g., 3 databases with 4 tables each;
-   Build a sharded environment in staging with the chosen middleware and verify that sharded reads and writes work properly;
-   Execute the **migration** from a single database/table to the sharded setup using the dual-write approach;
-   Serve production traffic directly from the sharded databases and tables;
-   Time to scale out! Now you need to grow to 6 databases with 12 tables each—how do you add more databases and tables?

This is something you're guaranteed to run into. You've already designed your sharding scheme, created all the databases and tables, written the middleware-based application code, verified in testing that data distributes evenly across all shards, and even switched over in production via dual-write so your system is live on sharded DBs.

Now here comes the real problem: your current databases and tables can't keep up anymore, and you have to scale out again. Maybe disk capacity on each DB is nearly full, maybe table row counts are getting too huge again, or maybe write concurrency per database is too high. Either way, you have to scale further.

Every team running sharded databases in production hits this sooner or later.

## Deep Dive

### Downtime Resharding (Not Recommended)

This works basically the same way as a downtime migration: take the system down, run a tool that extracts all existing rows from the current sharded databases/tables, and slowly imports them into the newly sized set of databases and tables. Please don't do this if you can avoid it—it's really risky. The whole reason you **sharded** in the first place is that your data volume is massive, possibly hundreds of millions or even billions of rows. Doing an offline dump-and-load at that scale is asking for trouble.

Back when you migrated from a single database/table to sharded DBs, the data volume wasn't *that* huge—maybe 20–30 million rows in one table at most. You could spin up a script across multiple machines in parallel and finish copying in an hour. Totally manageable.

But once you've been running 3 databases and 12 tables for a while, your data has probably grown to 100–200 million rows. Just migrating 200 million rows takes hours. By 6:00 AM you've barely finished copying the data, and you still have to update configs, restart services, and run verification—you wouldn't finish until 10:00 AM. Clearly a non-starter.

### The Optimized Solution

Right from the start, create **32 databases with 32 tables each**, for a total of **1,024 tables**.

Let me tell you, guys: with this layout, first, it's more than enough for almost any internet company out there, and second, it handles both massive concurrency and massive data volume effortlessly.

If one database comfortably handles 1,000 concurrent writes, then 32 databases can handle $32 \times 1,000 = 32,000$ concurrent writes; at 1,500 concurrent writes per database, that's $32 \times 1,500 = 48,000$—nearly 50,000 writes per second! Put an MQ in front for peak shaving, and you can ingest 80,000 messages per second into the MQ while consumers write to the databases at 50,000/sec.

Unless you're talking about the absolute top-tier tech giants whose core systems run hundreds of database instances—128, 256, or 512 databases—you rarely need anything larger.

And with 1,024 tables, if each table holds 5 million rows, MySQL can comfortably store **5 billion rows**.

50,000 writes per second and 5 billion total rows—for the vast majority of internet companies, that's plenty.

So when people talk about scaling sharded databases, the best trick is to **shard big enough on day one**. Starting with 32 databases and 1,024 tables will easily carry most small-to-medium internet companies for years.

A common practice is the $32 \times 32$ sharding layout: 32 databases, each containing 32 shards of a table, totaling 1,024 tables. Given an ID, you first take `id % 32` to route to the database, and then `(id / 32) % 32` to route to the table inside that database.

| orderId | id % 32 (Database) | id / 32 % 32 (Table) |
| --- | --- | --- |
| 259 | 3 | 8 |
| 1189 | 5 | 5 |
| 352 | 0 | 11 |
| 4593 | 17 | 15 |

At the very beginning, those 32 databases can just be *logical databases* hosted on a smaller number of physical MySQL servers—even a single MySQL server hosting N logical databases (e.g., all 32). Later, when you need to scale out, you simply migrate whole databases between physical MySQL servers and update your application's datasource configuration!

For instance, you can scale out to 32 physical database servers, with 1 logical database per server. Still not enough? You can scale all the way up to 1,024 physical database servers, with 1 database and 1 table on each server—up to 1,024 servers total.

With this design, you don't have to write any custom data-migration code at all—hand it off to your DBAs! Sure, the DBAs have to migrate database instances across servers, but they have mature tooling for database-level migration, which is orders of magnitude faster and safer than writing application scripts to extract, re-hash, and re-insert rows.

Even if you ever need to scale *in* (reduce the number of servers), it's dead simple: consolidate databases in powers of two and update the connection routing config.

To summarize the whole workflow:

1. Decide your physical database servers, how many logical databases live on each server, and how many tables per database—$32 \text{ databases} \times 32 \text{ tables}$ is recommended and will last most companies for years.
2. Define the routing rule: `orderId % 32` determines the database, and `(orderId / 32) % 32` determines the table.
3. When scaling out, provision more physical servers, install MySQL, and scale in multiples—from 4 servers to 8 servers, then to 16 servers.
4. Have the DBAs migrate half of the logical databases from existing physical servers onto the new physical servers using standard DB migration tools.
5. On the application side, simply update the configuration with the new server addresses for the migrated logical databases.
6. Redeploy the app. Without changing a single line of your sharding/routing rules, your live system immediately runs on $N\times$ the database hardware resources!
