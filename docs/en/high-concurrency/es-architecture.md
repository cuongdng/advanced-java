# Distributed Architecture Principles of Elasticsearch

## Interview Questions

Can you explain the distributed architecture principles of Elasticsearch (how ES achieves distribution)?

## What the Interviewer Is Looking For

In the search domain, Lucene has long been the most popular search library. Years ago, interviews used to ask: "Do you know Lucene? Do you understand how an inverted index works?" Nowadays that's outdated, because most projects use the Lucene-based distributed search engine—Elasticsearch, or ES for short.

Today, distributed search is practically standard equipment for internet-industry Java systems, with ES leading the pack. Before ES took off, people mostly used Solr, but over the last several years almost every company and project has moved to ES.

So in internet-company interviews, distributed search engines are almost guaranteed to come up—which means ES will come up. If you don't know it, you're seriously behind the curve.

When an interviewer opens on ES, the very first question is usually: "Can you walk me through ES's distributed architecture design?" They're checking whether you understand the fundamentals of how a distributed search engine works.

## Deep Dive

Elasticsearch is designed from the ground up as a distributed search engine, powered by Lucene under the hood. The core idea is launching multiple ES process instances across multiple machines to form an ES cluster.

The **basic unit of data storage in ES is an index**. For example, if you want to store order data in ES, you create an `order_idx` index and write all order data into it—roughly analogous to a database in MySQL.

```
index -> type -> mapping -> document -> field
```

Let's use a straightforward analogy to make this crystal clear—just remember not to treat it as a strict 1-to-1 equivalence; it's only a mental model.

An `index` is roughly like a MySQL database. A `type` doesn't map cleanly to MySQL, though: an index can contain multiple types whose fields are mostly similar with minor differences. Suppose you have an `orders` index holding order records. Just like in MySQL, some orders are for physical goods (a shirt, a pair of shoes) and some are for virtual goods (game cards, mobile top-ups). Most fields are identical, while a few differ slightly.

So inside the `orders` index, you might create two types—one for physical-goods orders and one for virtual-goods orders—sharing most fields while differing on a few.

In many cases, an index only has a single type anyway (**Note**: `mapping types` were completely removed in Elasticsearch 7.x; see the [official documentation](https://github.com/elastic/elasticsearch/blob/6.5/docs/reference/mapping/removal_of_types.asciidoc) for details). When an index does have multiple types, you can think of `index` as a category of tables, each `type` as a specific MySQL table, and `mapping` as that table's **schema definition** (just as creating a table in MySQL requires defining columns and data types). Each record you write into a type is a `document` (a row in a MySQL table), and each document has multiple `fields` (the column values of that row).

![es-index-type-mapping-document-field](../../high-concurrency/images/es-index-type-mapping-document-field.png)

Next, an index can be split into multiple `shards`, each storing a portion of the data. Splitting into shards gives two big benefits: first, **horizontal scalability**—if you have 3 TB of data across 3 shards (1 TB each) and data grows to 4 TB, you can create a new index with 4 shards and migrate the data in; second, **higher performance**—with data spread across shards on multiple servers, operations execute in parallel across multiple machines, boosting throughput and query speed.

Furthermore, each shard's data has multiple backups: every shard has one `primary shard` that handles writes, plus one or more `replica shards`. After a `primary shard` writes data, it replicates that data to its `replica shards`.

![es-cluster](../../high-concurrency/images/es-cluster.png)

With this replica scheme, every shard's data has redundant copies. If one machine goes down, no big deal—other copies of the data are still alive on other machines. Instant high availability!

Across the nodes in an ES cluster, one node is automatically elected as the **master node**, which handles cluster-management tasks such as maintaining index metadata and promoting/switching `primary shard` and `replica shard` roles. If the master node crashes, the remaining nodes elect a new master node.

If a non-master node crashes, the master node promotes the `replica shards` on other healthy nodes to become the new `primary shards` for any primaries that were on the downed node. Later, once you fix and restart the downed machine, the master node reassigns the missing `replica shards` back onto it and syncs subsequent changes so the cluster returns to green health.

Put even more simply: if a non-master node crashes, the primary shards on it are gone—so the master promotes their corresponding replica shards (on other machines) to primary shards. When the crashed machine comes back online, those shards on it rejoin as replica shards, not primaries.

And that is the fundamental distributed architecture design of Elasticsearch.
