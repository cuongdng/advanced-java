# How to Use Caching

## Interview Questions

How do you use caching in your projects? Why use caching? What bad consequences can arise if caching is used improperly?

## What the Interviewer Is Looking For

This is a guaranteed question at internet companies—honestly, if someone doesn't even have a solid grasp of caching, things get pretty awkward.

Whenever caching comes up, the very first questions out of the gate will be: where did you use caching in your project? Why did you need it? Could you do without it? And what negative side effects might show up once you introduce it?

The interviewer wants to see if you've actually thought about what's behind caching. If you just slap a cache onto everything blindly without being able to give a reasonable explanation, you'll leave a terrible impression—they'll think you rarely stop to think and just churn out code.

## Deep Dive

### How is caching used in your projects?

This needs to be tied directly to the business domain of your own project.

### Why use caching?

There are two main purposes for using caching: **high performance** and **high concurrency**.

#### High Performance

Imagine this scenario: you have an operation where a request comes in, and your code grinds through all sorts of complicated MySQL queries, finally spitting out a result after 600ms. Yet that result probably won't change for the next few hours—or even if it does change, the user doesn't need to see the update immediately. So what do you do?

You cache it! Take that result that took 600ms of hard labor to query, toss it into the cache as a key-value pair. Next time someone queries it, don't make MySQL suffer for 600ms—fetch the value directly from the cache by key in 2ms. That's a 300x performance boost.

In short, for results that require complex, time-consuming operations to compute, won't change much afterward, and receive lots of read requests, just put the query result in the cache and read directly from the cache from then on.

#### High Concurrency

A heavyweight database like MySQL simply wasn't designed for playing the high-concurrency game—you *can* push it, sure, but it has poor native support for it. A single MySQL instance already starts throwing alerts when it reaches around `2000 QPS`.

So if your system gets 10,000 requests per second during peak traffic, a single MySQL server will absolutely die on you. At that point, your only option is to introduce a cache—put as much data in the cache as possible instead of hitting MySQL. Caching is simple: at the end of the day it's just `key-value` operations, so a single machine can easily handle tens of thousands or even over a hundred thousand requests per second. Supporting high concurrency is a breeze—a single cache node can handle dozens of times the concurrency of a single MySQL node.

> Caching runs in memory, and memory naturally supports high concurrency.

### What bad consequences can happen after introducing caching?

Common caching pitfalls include:

-   [Dual-Write Consistency Between Cache and Database](./redis-consistence.md)
-   [Cache Avalanche, Cache Penetration, and Cache Breakdown](./redis-caching-avalanche-and-caching-penetration.md)
-   [Concurrent Contention in Cache](./redis-cas.md)

Click the links above to jump straight to each caching problem and its solutions.
