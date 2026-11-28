# Concurrent Contention Issues in Redis

## Interview Questions

What is the concurrent contention problem in Redis? How do you solve it? Are you familiar with CAS-based optimistic locking using Redis transactions?

## What the Interviewer Is Looking For

This is another very common production issue: **multiple clients concurrently writing** to the same key—packets that should have arrived earlier arrive later, resulting in a stale data version overwriting newer data; or multiple clients read the same key, modify its value, and write it back—and if the ordering gets scrambled, the data ends up corrupted.

Moreover, Redis naturally has a built-in CAS-style optimistic locking mechanism to handle this.

## Deep Dive

At a given moment, multiple system instances all try to update the same key. You can implement a distributed lock using ZooKeeper: each instance acquires the distributed lock from ZooKeeper first, ensuring that at any moment only one system instance can operate on that key, while nobody else is allowed to read or write it.

![zookeeper-distributed-lock](../../high-concurrency/images/zookeeper-distributed-lock.png)

Everything you write to the cache originally comes from MySQL and gets written to MySQL as well. Whenever you write to MySQL, store a timestamp alongside it; whenever you query from MySQL, fetch that timestamp too.

Before **every write to the cache, check first** whether the timestamp of your current value is newer than the timestamp of the value already in the cache. If it is, go ahead and write; otherwise, do not overwrite newer data with stale data.
