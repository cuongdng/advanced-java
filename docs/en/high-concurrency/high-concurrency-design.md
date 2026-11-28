# How to Design a High-Concurrency System

## Interview Question

How do you design a high-concurrency system?

## What the Interviewer Is Looking For

Honestly, if an interviewer asks you this question, you need to pull out all the stops and give it everything you've got. Why? Look at job descriptions nowadays—almost all of them say "Experience with high-concurrency systems preferred."

Think about it: if you genuinely have battle-tested experience building high-concurrency systems at a big internet company, getting an offer is practically in the bag—and the interviewer would *never* ask you a generic question like "How do you design a high-concurrency system?" That would be pointless.

Suppose you worked on a high-concurrency system at a famous e-commerce company with hundreds of millions of users, billions of daily requests, and peak concurrency of tens or hundreds of thousands of QPS. In that case, the interviewer is going to grill you on the specifics of *your* architecture: What did your architecture look like? How was it deployed? How many servers did you run? How did you use caching? How did you use MQs? How did you scale the database? They'll dig deep into how *you* actually survived that traffic.

Anyone who has truly built high-concurrency systems knows that architecture divorced from real business context is just armchair theory. When you're dealing with complex business logic *plus* massive concurrency, your architecture is never as simple as "just throw Redis and an MQ at it." Real production systems intertwined with messy business requirements are ten times more complicated than textbook "high-concurrency diagrams."

So if an interviewer asks you straight up, "How do you design a high-concurrency system?"—hate to break it to you, **it's almost certainly because you haven't actually worked on one**. Looking at your resume, nothing jumped out in that area, so they're testing whether you've studied it on your own and built up solid foundational knowledge.

Naturally, companies love hiring someone who's already shipped real high-concurrency systems, but those engineers are rare and hard to hire. The next best thing is someone who has deeply studied the principles and trade-offs—way better than someone who knows nothing at all!

So right now is your time to shine—put on a show and demonstrate everything you know about high-concurrency architecture!

## Deep Dive

To really understand high concurrency, you have to start from the root cause: why does high concurrency even become a problem, and why is handling it such a big deal?

Put simply, almost every system starts out talking directly to a database. But as we all know, once a single database hits 2,000–3,000 concurrent requests per second, it's basically on life support. That's why so many companies start out with fairly simple tech stacks, their business takes off like a rocket, and suddenly the system collapses under the load.

Of course it crashes! How could it not? If your MySQL instance suddenly gets slammed with 5,000, 8,000, or 10,000+ QPS, it *will* go down—MySQL simply cannot handle that kind of concurrency on a single node.

And why is high concurrency such a prized skill today? Because more and more people are online, and apps, websites, and backend services routinely face thousands of QPS at peak—and during huge shopping events like Singles' Day (Double 11), traffic can spike to tens or even hundreds of thousands of requests per second.

So when you're facing massive concurrency on top of complex business workflows, how do you handle it? Even if you haven't built one from scratch in production yet, here are the **6 core pillars** you should structure your answer around:

-   Service / System Decomposition
-   Caching
-   Message Queues (MQ)
-   Database and Table Sharding
-   Read-Write Separation
-   Elasticsearch

![high-concurrency-system-design](../../high-concurrency/images/high-concurrency-system-design.png)

### Service / System Decomposition

Split one monolithic system into multiple independent subsystems (for example, using Dubbo or microservices), with each service owning its own database. What used to be one database is now multiple databases, immediately expanding how much concurrency you can handle.

### Caching

You *have* to use caching. Most high-concurrency workloads are **read-heavy and write-light**. Write a copy to both the database and the cache, and serve the vast majority of reads straight from the cache. A single Redis node can effortlessly handle tens of thousands of QPS! So think about your own projects: which read-heavy endpoints take the brunt of your traffic, and how can caching absorb that load?

### Message Queues (MQ)

You *have* to use an MQ. Sometimes you run into write-heavy bursts—say, one business action triggers dozens of database inserts, updates, and deletes in rapid succession. Crazy! Under high concurrency, that will murder your database. And you can't just absorb persistent business writes in Redis—Redis is a cache, keys can get evicted via LRU at any time, its data structures are simple, and it doesn't give you relational ACID transactions. So you still need MySQL for durable storage. What do you do? Dump that flood of write requests into an MQ, let them queue up smoothly, and have **downstream consumers drain and write to MySQL at a steady, controlled pace** within what MySQL can handle. Think about the complex write paths in your own projects and how an MQ can turn synchronous writes into asynchronous writes to skyrocket throughput. A single MQ broker can easily handle tens of thousands of messages per second, as we've discussed earlier.

### Database and Table Sharding

At the end of the day, the database layer still has to scale under high concurrency. So you **split one database into multiple databases** so multiple DB instances share the concurrency load, and you **split one huge table into multiple smaller tables** to keep per-table row counts small and keep SQL queries fast.

### Read-Write Separation

Most databases also have far more reads than writes, so there's no reason to funnel every query onto a single database node. Set up a master-slave architecture: **writes go to the master, reads go to the slaves**. And if **read traffic keeps growing**, you can simply **add more read replicas**.

### Elasticsearch

Elasticsearch (ES) is distributed by design and scales out horizontally with ease—meaning it naturally supports high concurrency because you can always add more nodes to absorb more traffic. Offload simpler queries, aggregations/analytics, and full-text search operations to ES instead of hammering MySQL with heavy `LIKE` queries or complex filtering.

Those 6 points cover the foundational playbook for almost every high-concurrency system. Tie them back to everything we've covered in earlier sections—explain each piece systematically and point out the gotchas to watch out for (cache avalanche/penetration, MQ idempotency/ordering, sharding keys, replication lag, etc.) to show the interviewer you've genuinely thought deeply about how all the pieces fit together.

And to be completely honest with you: what separates a truly great engineer isn't just memorizing a list of technologies or knowing what a textbook high-concurrency diagram looks like. In real, complex business systems, doing high concurrency is 10x to 100x harder than those six bullet points. You have to figure out: Which tables need sharding and which don't? How do you handle joins between sharded and unsharded tables? Which exact data goes into the cache, and how do you structure it to survive traffic spikes? You have to dissect a complex business domain and gradually evolve its architecture to withstand high concurrency. That journey is brutally complex—and once you've actually pulled it off end-to-end, you'll be in huge demand on the job market.

At the end of the day, most companies aren't just looking for someone who knows the theory behind RocketMQ, Kafka, Redis, or Elasticsearch—anyone who studies up can reach that level. What's truly rare and invaluable is an engineer who has stepped in, designed, and battle-hardened high-concurrency architecture on a messy, real-world distributed system with hundreds of thousands of lines of code.
