# Why Do We Need Database and Table Sharding?

## Interview Questions

Why do we need database and table sharding (how should you design the database layer when building a high-concurrency system)? Which database and table sharding middleware have you used? What are the pros and cons of different sharding middleware? Specifically, how do you perform vertical sharding or horizontal sharding on a database?

## What the Interviewer Is Looking For

Honestly, this topic definitely comes down to **high concurrency**, because database and table sharding always exists to solve two problems: **supporting high concurrency and handling massive data volumes**. And to be real with you, especially in internet-company interviews, you're almost guaranteed to get hit with this question. Sharding is such a ubiquitous technical topic that interviewers basically *have* to ask it—and if you don't know it, that's really hard to excuse!

## Deep Dive

### Why Do We Need Database and Table Sharding? (How should the database layer be designed for a high-concurrency system?)

Put plainly, database sharding and table sharding are two different things—don't mix them up! You might shard databases without sharding tables, or shard tables without sharding databases. Both are totally possible.

Let me walk you through a scenario first.

Suppose we're a small startup (or a newly formed team inside a big tech company). Right now we only have 200,000 registered users, 10,000 daily active users, 1,000 new rows per day in a single table, and at peak hours at most 10 concurrent requests per second. Man, for a system like that, you can grab anyone with a couple years of experience plus a few fresh bootcamp grads and just hack it together—no problem at all.

Then, out of nowhere, turns out we're super lucky! We've got a brilliant CEO leading us onto the fast track. The business explodes. A few months later, registered users hit 20 million! Daily active users hit 1 million! A single table grows by 100,000 rows per day! Peak requests hit 1,000 per second! Meanwhile, the company closes two funding rounds, pulling in hundreds of millions of RMB, with a valuation of hundreds of millions of USD! Total baby unicorn vibes!

Okay, fine, now everyone's starting to feel a bit of pressure. Why? Because 100,000 new rows a day means 3 million more rows a month. Now our single table already has millions of rows and is about to cross 10 million. Still barely hanging in there, though. Peak traffic is 1,000 requests/sec—we've deployed a few app servers behind a load balancer, and the database is *just* managing to hold up at 1,000 QPS. Still, people are starting to get nervous: what do we do next...?

A few more months go by—oh my god, our CEO is unstoppable! Users hit 100 million! The company raises billions more RMB and hits a multi-billion-dollar valuation, becoming the hottest star startup of the year! Man, how lucky are we?

Except we're also unlucky, because now we have tens of millions of daily active users, a single table is adding up to 500,000 rows a day, and that single table has already ballooned to 20–30 million rows! It just can't take it anymore! Database disk capacity is getting eaten alive! And peak concurrency hits a jaw-dropping `5,000–8,000`! Come on, bro, don't kid yourself—I guarantee your system wouldn't have even made it this far; it would have crashed already!

Alright, so by now you probably get what database and table sharding is all about. In practice, it evolves right alongside your business growth. The better your business does, the more users you get, the bigger your data volume, and the higher your request volume—until a single database simply cannot survive.

#### Table Sharding

For example, when a single table has tens of millions of rows, are you sure it can hold up? No way! **An oversized single table** drastically degrades your SQL **execution performance**, and eventually your queries will crawl. Generally speaking, in my experience, once a single table reaches several million rows, performance starts noticeably degrading, and that's when you need to shard the table.

What does table sharding mean? It means splitting the data of one table across multiple tables, and when querying, you just query one of those tables. For instance, sharding by `user_id` puts all data for a given user into one specific table, so whenever you operate on that user, you only touch that one table. That keeps the row count of each table within a controllable range—say, capped under 2 million rows per table.

#### Database Sharding

What does database sharding mean? From experience, a single database can generally handle at most around 2,000 concurrent requests before you *must* scale out—and for a healthy single database, you really want to keep concurrency around 1,000 per second, not much higher. So you split the data from one database across multiple databases, and each request only accesses one of them.

That's what **database and table sharding** is. Now you see why we need it, right?

| # | Before Sharding | After Sharding |
| --- | --- | --- |
| Concurrency Support | Single-node MySQL deployment; cannot handle high concurrency | MySQL scales from one node to multiple nodes, multiplying concurrency capacity |
| Disk Usage | Single-node MySQL disk capacity nearly maxed out | Split across multiple databases, greatly reducing disk utilization per DB server |
| SQL Performance | Single table has too much data; SQL gets slower and slower | Smaller data volume per table; SQL execution efficiency improves significantly |

### Which Database and Table Sharding Middleware Have You Used? What Are Their Pros and Cons?

Here the interviewer is checking which sharding middleware you know, what the pros and cons of each are, and which ones you've actually used.

The more common ones include:

-   Cobar
-   TDDL
-   Atlas
-   Sharding-jdbc
-   Mycat

#### Cobar

Developed and open-sourced by Alibaba's B2B team, Cobar is a proxy-layer solution—meaning it sits between the application servers and the database servers. Applications connect to the Cobar cluster through a JDBC driver; Cobar parses and splits SQL statements based on the sharding rules and dispatches them to different MySQL database instances in the cluster. It was usable years ago, but it hasn't been updated in recent years, almost nobody uses it anymore, and it's pretty much abandoned. On top of that, it doesn't support read-write separation, stored procedures, cross-database JOINs, or pagination.

#### TDDL

Developed by the Taobao team, TDDL is a client-layer solution. It supports basic CRUD syntax and read-write separation, but doesn't support JOINs, multi-table queries, and the like. It's also not widely used anymore, partly because it depends on Taobao's Diamond configuration management system.

#### Atlas

Open-sourced by Qihoo 360, Atlas is a proxy-layer solution. Some companies used to run it, but there's a big catch: the latest community maintenance was over 5 years ago. So very few companies use it today.

#### Sharding-jdbc

Open-sourced by Dangdang, Sharding-jdbc is a client-layer solution and part of [`ShardingSphere`](https://shardingsphere.apache.org), which also provides a proxy-layer solution called Sharding-Proxy. It's been quite widely adopted because it supports rich SQL syntax with relatively few restrictions. As of April 2019, it had already reached version `4.0.0-RC1`, supporting database/table sharding, read-write separation, distributed ID generation, and flexible transactions (best-effort delivery transactions and TCC transactions). Plenty of companies use it (there's a list of registered adopters on the official website going back from 2017 to now), and the community is still actively developing and maintaining it. Personally, I consider it a **solid option you can definitely choose today**.

#### Mycat

Built by refactoring Cobar, Mycat is a proxy-layer solution with very comprehensive features. Right now it's probably the hottest and fastest-growing database middleware out there, with an active community and a number of companies adopting it. Compared to Sharding-jdbc, though, it's a bit younger and slightly less battle-tested.

#### Summary

All things considered, the two realistic options worth evaluating today are Sharding-jdbc and Mycat.

A client-layer solution like Sharding-jdbc has the **advantages of requiring no separate deployment, low ops overhead, no extra network hop through a proxy layer, and very high performance**. The downside is that upgrades require every service to bump its dependency version and redeploy, since every application is **coupled** to the Sharding-jdbc library.

A proxy-layer solution like Mycat has the **downside of needing separate deployment**—you have to operate and maintain a middleware cluster yourself, which increases ops cost. Its **advantage, however, is that it's transparent to every application**, so upgrades and changes can all be handled right inside the middleware layer.

Generally speaking, either option works fine, though personally I recommend Sharding-jdbc for small-to-medium companies: a client-layer solution is lightweight, low-maintenance, doesn't require extra headcount, and smaller companies have lower system complexity and fewer projects anyway. For medium-to-large companies, Mycat (or a similar proxy-layer solution) is usually better—big companies have tons of systems and projects, large teams, and sufficient staffing, so it makes sense to dedicate specialists to research and maintain Mycat while dozens of projects use it transparently.

### Specifically, How Do You Perform Vertical or Horizontal Sharding on a Database?

**Horizontal sharding** means spreading the rows of a single table across multiple tables in multiple databases. Every database has the exact same table schema, except each table holds a different subset of rows—and the union of all those tables equals the complete dataset. The point of horizontal sharding is to distribute data evenly across more databases so multiple DBs can handle higher concurrency and scale out storage capacity.

![database-split-horizon](../../high-concurrency/images/database-split-horizon.png)

**Vertical sharding** means **splitting a table with lots of columns into multiple tables—or even across multiple databases**. Each table/database has a different schema containing a subset of the columns. Typically, you **put the smaller set of frequently accessed columns into one table** and **the larger set of rarely accessed columns into another table**. Why? Because databases have buffer/cache pools: the fewer columns in those hot rows, the more rows fit into memory cache, which gives you much better performance. This is most commonly done at the table level.

![database-split-vertically](../../high-concurrency/images/database-split-vertically.png)

This is actually super common—you don't even need me to tell you, lots of you have probably done it yourselves: splitting one huge table into an `orders` table, an `order_payment` table, and an `order_items` table.

Then there's **table-level splitting**—table sharding—where you turn 1 table into N tables simply to **keep the row count of each table within a bounded range** and preserve SQL performance. Otherwise, the bigger a single table gets, the worse SQL performance becomes. A common target is around 2 million rows per table—don't let it get too huge—though it depends on your workload; it might be 5 million or 1 million. The more complex your SQL queries are, the fewer rows you want per table.

Now, whether you're sharding databases or sharding tables, the database middleware we talked about above can handle it all. Basically, once you shard, **the middleware can automatically route queries to the corresponding database and then to the corresponding table based on a sharding key you specify**, such as `user_id`.

So think carefully about how to shard your own project. Usually, for vertical sharding, you can split tables that have way too many columns at the table level; for horizontal sharding, you can explain that concurrency or data volume exceeded what a single DB could handle, so you sharded—just make sure you've thought through *which field* you shard by. And for table sharding, consider that even after sharding into multiple databases so concurrency and storage capacity are fine, a single table inside each database might still grow too large—so you split that table into multiple tables to keep each table relatively small.

Also, there are two common **sharding strategies**:

-   **Range-based sharding**: each shard holds a contiguous range of data, typically based on something like a **time range**. This is used less often because it easily creates hot-spot issues where almost all traffic hammers the newest shard.
-   **Hash-based sharding**: hashing a specific field to distribute data evenly across shards. This is much more commonly used.

The upside of range-based sharding is that scaling out is super easy—you just pre-create a database for each month, and when a new month starts, writes naturally go to the new database. The downside is that most requests hit the latest data. Whether to use range sharding in production depends on your access pattern.

The upside of hash distribution is that it evenly spreads both data volume and request load across every database. The downside is that scaling out is painful because it requires data migration—existing rows have to be re-hashed and redistributed across the new set of databases or tables.
