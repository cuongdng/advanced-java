# Introduction to Search Engines

## The Story of Lucene and ES

Lucene is the most advanced, feature-rich search library out there. However, building directly on top of Lucene is very complex—even implementing simple features requires writing tons of Java code and deeply understanding its internals.

Elasticsearch (ES) is built on top of Lucene, hiding Lucene's complexity behind clean, easy-to-use RESTful APIs and Java APIs (plus official clients in many other languages).

-   Distributed document store
-   Distributed search and analytics engine
-   Distributed by design, capable of scaling to petabytes of data

## Core Concepts of ES

### Near Realtime

Near real-time (NRT) means two things:

-   There is a slight delay (about 1 second) from the moment data is written until it becomes searchable
-   Searches and aggregations executed on ES return in seconds (often sub-second)

### Cluster

A cluster contains one or more nodes. Which cluster a node belongs to is determined by configuration. For small-to-medium applications, starting out with a single-node cluster is completely normal.

### Node

A node is a single server/instance in a cluster. Each node has a name (assigned randomly by default) and joins a cluster named `elasticsearch` by default. If you spin up a bunch of nodes with default settings, they'll automatically discover each other and form an `elasticsearch` cluster—and of course, a single node can form a cluster on its own too.

### Document & Field

A document is the smallest unit of data in ES. A document might represent a customer record, a product category, or an order, and is typically represented in JSON. Each `type` within an `index` can store many documents. A document contains multiple `fields`, where each field holds a piece of data.

```json
{
    "product_id": "1",
    "product_name": "iPhone X",
    "product_desc": "Apple smartphone",
    "category_id": "2",
    "category_name": "Electronics"
}
```

### Index

An index holds a collection of documents with similar structures—for example, a product index. An index contains many documents and represents a logical category of similar or identical documents.

### Type

Within an index, you can define one or more types—logical partitions inside an index. For instance, a `products` index could have multiple types: daily essentials, electronics, fresh groceries, etc., where documents under each type may have slightly different fields.

### Shard

A single machine can't hold massive amounts of data, so ES lets you split an index's data into multiple `shards` distributed across multiple servers. Shards enable horizontal scaling—storing more data and spreading search and analytics operations across multiple machines in parallel to boost throughput and performance. Every shard is itself a complete Lucene index.

### Replica

Any server can fail or crash at any moment, risking shard loss. That's why you can create multiple `replica` copies for each shard. Replicas provide failover when a primary shard goes down so no data is lost, and extra replicas also boost search throughput and performance. `primary shards` are set once when the index is created and cannot be changed afterward (default: 5), while `replica shards` can be adjusted anytime (default: 1). By default, each index has 10 shards total (5 primary + 5 replica), meaning the minimum high-availability cluster size is 2 servers.

Put simply, shards are divided into primary shards and replica shards—often abbreviated as "shard" and "replica" respectively.

![es-cluster-0](../../high-concurrency/images/es-cluster-0.png)

## ES Core Concepts vs. DB Core Concepts

| ES       | DB       |
| -------- | -------- |
| index    | Database |
| type     | Table    |
| document | Row      |

That's a simple analogy to help you map the concepts.
