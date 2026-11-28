# How Do You Implement Read-Write Separation?

## Interview Questions

Have you implemented MySQL read-write separation? How do you implement MySQL read-write separation? How does MySQL master-slave replication work under the hood? How do you solve MySQL master-slave replication lag?

## What the Interviewer Is Looking For

Once you're dealing with high concurrency, read-write separation is pretty much mandatory. Why? Because for most internet companies—websites, mobile apps, you name it—traffic is heavily **read-heavy and write-light**. So the natural setup is to write to one master database, attach multiple slave (replica) databases to it, and serve read queries across those multiple slaves—instantly boosting your read concurrency capacity, right?

## Deep Dive

### How Do You Implement MySQL Read-Write Separation?

It's actually very straightforward: it's built on **master-slave replication** architecture. Simply put, you set up one master database with multiple slave databases attached to it. Your application sends all writes strictly to the master, and the master automatically replicates the changes over to the slaves, which handle reads.

### How Does MySQL Master-Slave Replication Work?

The master writes every data change to its binary log (**binlog**). After a slave connects to the master, an **I/O thread** on the slave copies the master's binlog events over the network and writes them into its local **relay log**. Then, an **SQL thread** on the slave reads events from the relay log and replays them—essentially re-executing those SQL changes locally—so the slave's data stays consistent with the master's.

![mysql-master-slave](../../high-concurrency/images/mysql-master-slave.png)

Here's a crucial detail: on a single-threaded slave, applying events from the master is **serialized**—meaning concurrent writes executed in parallel on the master get replayed one by one on the slave. Because the slave has to copy logs over the network and execute SQL serially, under high concurrency the slave *will* lag behind the master—there is **replication lag**. That's why it's super common to write something to the master and immediately try to read it from a slave, only to find it isn't there yet until tens or even hundreds of milliseconds later.

And there's another catch: if the master suddenly crashes before recent binlog events finish replicating to the slaves, those latest changes won't exist on the slaves—meaning data could be lost.

To address these two issues, MySQL provides two mechanisms: **semi-synchronous replication** to prevent data loss on master crashes, and **parallel replication** to reduce master-slave replication lag.

-   **Semi-synchronous (`semi-sync`) replication**: After the master writes a transaction to its binlog, it immediately pushes the log to the slaves; a slave writes the event to its local relay log and sends back an ACK to the master. The master only considers the write committed and returns success to the client after receiving an ACK from **at least one slave**.
-   **Parallel replication**: The slave spawns multiple worker threads to read and replay relay log events for different databases (schemas) in parallel—achieving database-level parallelism.

### MySQL Master-Slave Replication Lag (Key Production Insight)

We actually hit a real production bug caused by master-slave replication lag—a minor production incident, in fact.

Here's what happened. One of our engineers wrote code like this: insert a record, immediately query that record back, and then update it. During peak production hours, write concurrency hit around 2,000/s, and master-slave replication lag climbed to a few dozen milliseconds. Every day in production, a handful of records that were supposed to have an important status updated simply never got updated during peak traffic. Users complained to customer support, and customer support escalated it to us.

We ran the MySQL command:

```sql
show slave status
```

and checked `Seconds_Behind_Master` to see how far behind the master the slave was lagging.

Generally, if master-slave replication lag becomes severe, here are the standard ways to deal with it:

-   **Shard the database**: Split one master into multiple masters so write concurrency per master drops several-fold—at that point replication lag becomes negligible.
-   **Enable MySQL parallel replication**: Replicate multiple databases in parallel on the slave. (Note: if write concurrency to a *single* database is extremely high—say 2,000 writes/s on one DB—database-level parallel replication won't help much.)
-   **Rewrite the application logic**: Developers need to be careful—don't insert a row and expect to immediately read it back from a read replica.
-   **Force critical reads to the master**: If a flow genuinely *must* insert a row, read it right away, and act on it immediately, **route that specific read directly to the master**. (**Not recommended** as a general habit—if you do this everywhere, you defeat the entire purpose of read-write separation!)
