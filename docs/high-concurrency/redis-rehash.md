# The Redis Rehash Process

## Interview Questions

Are you familiar with how Redis performs rehashing?

## What the Interviewer Is Looking For

This is a relatively low-frequency interview topic for Redis, but when you're walking an interviewer through `HashMap` rehashing or `ConcurrentHashMap` rehashing, you can proactively mention that you don't just know those—you also understand how rehashing works in Redis.

Redis is famous for its speed and high performance. We know Redis starts out with limited initial capacity, and when capacity runs short, it has to resize. How does it resize? Does it migrate all data in one go? If there are tens or hundreds of millions of entries, moving everything at once would definitely block Redis from executing commands. That's why it's well worth understanding Redis's rehash process.

## Deep Dive

As everyone knows, Redis is primarily used to store key-value pairs (`Key-Value Pair`). Key-value storage is implemented via a dictionary (`dict`), and under the hood Redis implements dictionaries using hash tables—storing the dictionary's key-value entries as nodes inside the hash table. Similar to Java's `HashMap`, a key is mapped via a hash function to a slot in the hash table.

The dictionary data structure in Redis looks like this:

```c
// Data structure corresponding to a dictionary; refer to Redis source code for hash table details, omitted here
typedef struct dict {
    dictType *type;  // Dictionary type
    void *privdata;  // Private data
    dictht ht[2];    // 2 hash tables—this is the key data structure for rehashing, showing dicts are backed by hash tables
    long rehashidx;  // Key flag for the rehash process; -1 means rehashing is not currently in progress
    int iterators;   // Number of active iterators currently running
} dict;
```

When expanding or shrinking a hash table, Redis needs to rehash all key-value pairs currently in the existing hash table into the new hash table. The process works as follows:

### 1. Allocate space for the dictionary's backup hash table.

If performing an **expansion**, the size of the backup hash table is the first power of 2 ($2^n$) greater than or equal to `ht[0].used * 2` (twice the number of key-value pairs in the table being expanded). For example, `5 * 2 = 10`, so the backup hash table's capacity becomes the first power of 2 greater than or equal to 10, which is `16`.

If performing a **shrink**, the size of the backup hash table is the first power of 2 ($2^n$) greater than or equal to `ht[0].used` (the number of key-value pairs currently in the table).

### 2. Progressive Rehashing

When the dataset is massive (tens or hundreds of millions of entries), rehashing is **not** done all at once—it is performed **progressively**. The advantage of **progressive rehashing** is that it avoids stalling or impacting the server.

The essence of progressive rehashing:

1. Using `rehashidx`, the computational work of rehashing key-value pairs is amortized across every add, delete, lookup, and update operation on the dictionary, avoiding the huge spike in work caused by centralized one-shot rehashing.
2. While rehashing is in progress, every time an add, delete, lookup, or update operation is executed on the dictionary, in addition to performing the requested operation, Redis also rehashes all key-value pairs sitting at bucket index `rehashidx` in the original hash table over into the backup hash table. Once that bucket is done, Redis increments `rehashidx` by `1`.
