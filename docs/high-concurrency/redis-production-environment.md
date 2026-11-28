# Redis Production Deployment Architecture

## Interview Questions

How is Redis deployed in your production environment?

## What the Interviewer Is Looking For

The interviewer wants to see whether you actually understand your company's production Redis cluster deployment architecture. If you have no clue, that looks pretty negligent: Is your Redis running a master-slave setup? A cluster setup? Which clustering solution did you use? Did you build in high availability? Did you enable persistence for data recovery? How many GB of memory is allocated to Redis in production? What configuration parameters are tuned? After load testing, how many QPS can your Redis cluster sustain?

Seriously, you need to know all of this inside and out—otherwise it really looks like you haven't thought things through.

## Deep Dive

Say we run Redis Cluster across 10 machines: 5 machines host Redis master instances, and the other 5 machines host Redis slave instances, with one slave attached to each master. The 5 master nodes serve external reads and writes; each node can hit a peak read/write QPS of around 50,000, so the 5 machines together handle up to 250,000 read/write requests per second.

What are the machine specs? 32 GB RAM + 8 CPU cores + 1 TB disk, with 10 GB of memory allocated to each Redis process. Generally in production, you try to keep a single Redis instance's memory under 10 GB—going over 10 GB can start causing issues.

With 5 master machines serving reads and writes, that gives 50 GB of total cache memory.

Because every master instance has an attached slave instance, the setup is highly available: if any master goes down, automatic failover promotes its Redis slave to master and keeps serving reads and writes uninterrupted.

What data are you writing into memory, and how big is each record? Product data, around 10 KB per item. 100 items = 1 MB; 100,000 items = 1 GB. We keep 2 million product records resident in memory, using 20 GB of RAM—less than 50% of total cluster memory. Current peak traffic is around 3,500 requests per second.

Of course, at larger companies, there's usually a dedicated infrastructure team responsible for operating and maintaining the cache clusters.
