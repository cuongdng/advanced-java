# Redis Data Types and Use Cases

## Interview Questions

What data types does Redis have? Which scenarios are each of them best suited for?

## What the Interviewer Is Looking For

Unless the interviewer looks at your resume and sees a relatively junior candidate with under 3 years of experience—someone who may not have studied the tech deeply yet—they won't normally spend time on this kind of question. Otherwise, with interview time being so precious, the interviewer really doesn't want to dwell on basics.

There are really two reasons for asking this:

-   To see if you genuinely have a comprehensive understanding of Redis's capabilities, how they're generally used, and what fits which scenario—just in case all you know is basic KV operations;
-   To see how you've actually used Redis in real projects.

If you fumble this—failing to list several data types or explain any use cases—you're toast. The interviewer will immediately assume all you ever do at work is simple `set` and `get`.

## Deep Dive

Redis primarily has the following data types:

-   Strings
-   Hashes
-   Lists
-   Sets
-   Sorted Sets

> Beyond these 5 data types, Redis also has Bitmaps, HyperLogLogs, Streams, and more.

### Strings

This is the simplest type—just ordinary `set` and `get` for basic KV caching.

```bash
set college szu
```

### Hashes

This is a map-like structure. You typically use it to cache structured data—like an object (provided **the object doesn't nest other objects**)—in Redis, so every time you read or write the cache, you can operate on just a **specific field** inside the hash.

```bash
hset person name bingo
hset person age 20
hset person id 1
hget person name
```

```json
(person = {
  "name": "bingo",
  "age": 20,
  "id": 1
})
```

### Lists

Lists are ordered lists, and you can do all kinds of neat tricks with them.

For example, you can store list-like data structures such as follower lists or article comment lists.

Or you can use the `lrange` command to read elements within a closed interval, enabling paginated queries on top of a list. That's a super handy feature—you can implement simple, high-performance pagination on Redis, like Weibo's infinite pull-to-paginate feeds, running fast page by page.

```bash
# 0 is the start index, -1 is the end index; -1 means the last element of the list, i.e., view all.
lrange mylist 0 -1
```

You can also rig up a simple message queue—shove items in from the head of the list and pop them out from the tail.

```bash
lpush mylist 1
lpush mylist 2
lpush mylist 3 4 5

# 1
rpop mylist
```

### Sets

Sets are unordered collections with automatic deduplication.

You can toss data that needs deduplication straight into a set and let it deduplicate automatically. Sure, you could deduplicate quickly in JVM memory using a `HashSet`, but what if your system is deployed across multiple machines? Then you need Redis for global set deduplication.

You can also do intersections, unions, and differences on sets. Take intersection, for example: intersect two people's follower lists to find their mutual friends, right?

Put two influencers' followers into two sets and compute the intersection between them.

```bash
#-------Operating on a single set-------
# Add an element
sadd mySet 1

# View all elements
smembers mySet

# Check if a value is present
sismember mySet 3

# Remove one or more elements
srem mySet 1
srem mySet 2 4

# Get the number of elements
scard mySet

# Remove and return a random element
spop mySet

#-------Operating on multiple sets-------
# Move an element from one set to another
smove yourSet mySet 2

# Intersection of two sets
sinter yourSet mySet

# Union of two sets
sunion yourSet mySet

# Elements in yourSet that are not in mySet
sdiff yourSet mySet
```

### Sorted Sets

Sorted Sets are ordered sets—deduplicated *and* sortable. You supply a score when writing an element, and it automatically sorts by score.

```bash
zadd board 85 zhangsan
zadd board 72 lisi
zadd board 96 wangwu
zadd board 63 zhaoliu

# Get the top-ranked users (ascending by default, so use rev for descending)
zrevrange board 0 3

# Get the rank of a specific user
zrank board zhaoliu
```
