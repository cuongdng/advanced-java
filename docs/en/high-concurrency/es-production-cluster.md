# Elasticsearch Production Cluster Architecture

## Interview Questions

What is the deployment architecture of your ES production cluster? Roughly how much data is in each index? Roughly how many shards does each index have?

## What the Interviewer Is Looking For

This question—just like similar ones for Redis or MySQL database/table sharding—is guaranteed to come up in interviews: how is it deployed in production? Frankly, there's no deep theory behind this question; the interviewer just wants to see **whether you've actually operated it in a real production environment!**

Candidates who have never worked in real production—never deployed an ES cluster on real servers or ingested tens or hundreds of millions of documents—often have no feel for production sizing and numbers.

If you've only played with a local demo and never touched a real ES cluster, you might freeze up here. Don't panic—answer calmly and matter-of-factly so you sound like someone who has genuinely run this in production.

## Deep Dive

Actually, this one is easy: if you've truly worked with ES in production, you already know your cluster specs—how many nodes, how many indexes, how big each index is, and how many shards each index has.

If you *haven't* operated a production cluster yourself, don't sweat it—here is a realistic baseline setup you can adapt and describe clearly:

-   Our ES production cluster runs on 5 machines, each with 6 CPU cores and 64 GB RAM, giving 320 GB of total cluster memory.
-   Daily incremental data is around 20 million documents (~500 MB/day), so monthly growth is roughly 600 million documents (~15 GB/month). Having run for several months, the cluster currently holds around 100 GB of data in total.
-   We currently have 5 indexes in production (tie these to your own business domain—think about which entities in your project belong in ES), with each index around 20 GB. For that data size, we allocate 8 shards per index (3 more than the default 5 shards).

Giving concrete, consistent numbers like that is all you need.
