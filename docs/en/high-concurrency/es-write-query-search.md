# How Elasticsearch Writes and Queries Data

## Interview Questions

How does writing data work in ES? How does querying/searching work in ES? Can you explain Lucene under the hood? Do you know how an inverted index works?

## What the Interviewer Is Looking For

When an interviewer asks this, they want to see if you understand ES's core mechanics—because using ES boils down to writing data and searching data. If you have no idea what ES actually does when you send a write or search request, then honestly...

ES is basically a black box to you, right? All you can do is call ES's APIs to read and write. When something breaks in production and you don't know a thing about what's happening underneath, how can the team rely on you?

## Deep Dive

### How ES Writes Data

-   The client picks any node and sends the write request to it; that node acts as the `coordinating node`.
-   The `coordinating node` **routes** the document (by hashing its ID) and forwards the request to the node holding the target `primary shard`.
-   The `primary shard` on that node processes the write and then replicates the data to all its `replica shards` on `replica nodes`.
-   Once the `coordinating node` sees that both the `primary node` and all `replica nodes` have succeeded, it returns the response to the client.

![es-write](../../high-concurrency/images/es-write.png)

### How ES Reads Data (Get by ID)

When looking up a document by `doc id`, ES hashes the `doc id` to figure out which shard it was routed to, and fetches it from that shard:

-   The client sends the request to **any** node, which becomes the `coordinating node`.
-   The `coordinating node` hashes the `doc id` and forwards the request to the target node, using **round-robin** load balancing across the `primary shard` and all its `replica shards`.
-   The target node returns the document to the `coordinating node`.
-   The `coordinating node` returns the document to the client.

### How ES Searches Data (Full-Text Search)

ES's real superpower is full-text search. Suppose you have three documents:

```
Java is so much fun
Java is so hard to learn
J2EE is awesome
```

You search for the keyword `java` to find all documents containing `java`. ES returns: `Java is so much fun` and `Java is so hard to learn`.

-   The client sends the search request to a `coordinating node`.
-   The coordinating node fans out the search request to **every** shard (hitting either its `primary shard` or one of its `replica shards`).
-   **Query phase**: Each shard executes the search locally and returns its top matching results (just `doc id`s and sort scores) to the coordinating node, which merges, sorts, and paginates them to produce the final list of `doc id`s.
-   **Fetch phase**: The coordinating node then fetches the actual full `document` payloads for those final `doc id`s from the respective shards and returns them to the client.

> Write requests always go to the primary shard first and then replicate to all replica shards; read requests can be served by either the primary shard or any replica shard using round-robin load balancing.

### Under the Hood of Writes

![es-write-detail](../../high-concurrency/images/es-write-detail.png)

First, incoming data is written to an in-memory `buffer`—while sitting in the buffer, it is *not* searchable yet—and simultaneously appended to the `translog` file.

When the buffer fills up or a timer triggers, ES performs a `refresh`: it writes the buffer's contents into a new `segment file`—not straight to disk yet, though, but into the `os cache` (OS page cache). That process is `refresh`.

By default, every 1 second, ES flushes the buffer into a **new** `segment file` in the OS cache (assuming the buffer isn't empty—if there's no new data in the buffer, no refresh runs). Each segment file holds the data written during that 1-second window.

Every OS sits an `os cache` (operating system page cache) in front of disk files: before hitting physical disk, writes land in this OS-level memory cache. The moment data is `refresh`ed from ES's buffer into the `os cache`, it becomes searchable!

Why is ES called **near real-time** (`NRT`)? Because `refresh` runs every 1 second by default—so newly written data takes up to 1 second before appearing in search results. You can also manually trigger a `refresh` via ES's RESTful API or Java API to push buffered data into the `os cache` immediately so it's searchable right away. Once the data is written into the `os cache`, the ES memory buffer is cleared (there's no need to keep it there since the operations are already recorded in the `translog`).

This cycle repeats: new data keeps entering the buffer and translog, and each `refresh` creates a new `segment file` and clears the buffer while the `translog` keeps growing. Once the `translog` grows past a threshold size, ES triggers a `commit` operation.

Step one of `commit` is refreshing any remaining data in the buffer into the `os cache` and clearing the buffer. Next, ES writes a `commit point` file to disk listing all associated `segment files`, and calls `fsync` to force-flush everything currently in the `os cache` to physical disk. Finally, it **clears** the current `translog` and starts a fresh one—completing the commit.

This entire commit operation is called `flush`. By default, ES runs `flush` automatically every 30 minutes, or sooner if the `translog` gets too big. You can also call `flush` manually via the ES API to force-`fsync` OS cache data to disk.

What is the `translog` for? Before a `commit` happens, data lives only in the in-memory `buffer` or the `os cache`—both volatile memory. If the machine crashes, everything in memory is lost. Writing every operation into the `translog` lets ES replay the `translog` on restart after a crash to recover the lost operations back into memory and segments.

Wait—the `translog` itself is also written to the `os cache` first and `fsync`ed to disk every 5 seconds by default! That means by default, up to 5 seconds of recent writes sitting only in the buffer or `translog`'s `os cache` can be **lost** if the machine suddenly loses power. Why? Because async `fsync` gives much better write performance at the cost of risking at most 5 seconds of data. You can configure `translog` to `fsync` on every single write request, though write throughput drops significantly:

-   `index.translog.sync_interval`: controls how often the translog is `fsync`ed to disk (minimum `100ms`).
-   `index.translog.durability`: controls whether translog `fsync`s every 5 seconds or on every request. Two values: `request` (`fsync` on every request—ES waits for `fsync` before returning success) and `async` (default—`fsync` every 5 seconds).

Here's a great opportunity in an interview: even if the interviewer didn't explicitly ask how ES can lose data, you can impress them by pointing out that ES is near real-time (1-second refresh latency) *and* can lose up to 5 seconds of data by default if a node crashes while data is only in the memory buffer, translog OS cache, or segment OS cache before `fsync`.

**To summarize**: data enters the memory `buffer`; every 1s it is `refresh`ed into the `os cache`, making it searchable (hence the 1s NRT delay); every 5s the `translog` is `fsync`ed to disk (limiting crash data loss to at most 5s); and when the `translog` gets large enough or every 30 minutes, a `commit`/`flush` pushes everything in the OS cache to `segment files` on physical disk.

> Once data is written into a `segment file`, its inverted index is built right along with it.

### Under the Hood of Deletes and Updates

For a delete, ES generates a `.del` file during commit that marks the `doc` as `deleted`. During search, ES checks the `.del` file to filter out deleted documents.

For an update, ES marks the old `doc` as `deleted` in the `.del` file and writes a brand-new `doc`.

Because each buffer `refresh` creates a new `segment file` (up to one per second by default), `segment files` multiply rapidly. ES periodically runs a background **merge**: it combines multiple smaller `segment files` into one larger segment, **physically purges** any docs marked `deleted`, writes a new `commit point` referencing the merged `segment file`, opens the new segment for search, and deletes the old segment files.

### Lucene Under the Hood

Put simply, Lucene is a Java library (a JAR) packed with algorithms for building and querying inverted indexes. In Java, you can include the Lucene JAR and build search directly on its APIs.

Lucene takes your data, builds the inverted index, and organizes those index data structures on local disk.

### Inverted Index

In a search engine, every document has a document ID, and its content is represented as a set of terms (keywords). For example, after tokenizing Document 1 into 20 keywords, each keyword records how often and at what positions it appears in the document.

An **inverted index** is a mapping from **keyword to document IDs**—each keyword points to the list of documents containing it.

Let's look at an example.

Suppose we have these documents:

| DocId | Doc                                                              |
| ----- | ---------------------------------------------------------------- |
| 1     | Father of Google Maps switches to Facebook                       |
| 2     | Father of Google Maps joins Facebook                             |
| 3     | Google Maps co-founder Lars leaves Google to join Facebook       |
| 4     | Father of Google Maps switches to Facebook over Wave cancellation |
| 5     | Father of Google Maps Lars joins social network Facebook         |

After tokenizing the documents, we get the following **inverted index**:

| WordId | Word       | DocIds        |
| ------ | ---------- | ------------- |
| 1      | Google     | 1, 2, 3, 4, 5 |
| 2      | Maps       | 1, 2, 3, 4, 5 |
| 3      | Father     | 1, 2, 4, 5    |
| 4      | switches   | 1, 4          |
| 5      | Facebook   | 1, 2, 3, 4, 5 |
| 6      | joins      | 2, 3, 5       |
| 7      | co-founder | 3             |
| 8      | Lars       | 3, 5          |
| 9      | leaves     | 3             |
| 10     | over       | 4             |
| ..     | ..         | ..            |

Real-world inverted indexes store additional metadata too, such as document frequency (how many documents in the collection contain a given word).

With this inverted index, the search engine answers queries effortlessly: if a user searches for `Facebook`, it looks up `Facebook` in the inverted index and immediately reads out the matching document IDs.

Keep two important details about inverted indexes in mind:

-   Every term in the inverted index maps to one or more documents.
-   Terms in the inverted index are **sorted in ascending lexicographical (dictionary) order**.

> The table above is just a simplified example and isn't strictly sorted alphabetically.
