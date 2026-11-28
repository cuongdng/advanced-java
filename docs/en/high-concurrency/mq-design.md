# How to Design a Message Queue?

## Interview Questions

If you had to write a message queue from scratch, how would you design its architecture? Walk me through your approach.

## What the Interviewer Is Looking For

When this question comes up, the interviewer is generally evaluating two things:

-   Whether you've studied the internals of at least one message queue in real depth, or grasped its overall architectural design from a high level.
-   Your system design ability: given a classic infrastructure system—a message queue—can you think holistically about the architecture and call out the key design points?

Honestly, most candidates freeze up on questions like this because they've never paused to think about them—**most people just keep their heads down using tools day to day without ever thinking about what's under the hood**. Similar questions include: "If you had to design a Spring framework, how would you do it?", "How would you design a Dubbo framework?", or "How would you design a MyBatis framework?"

## Deep Dive

To answer questions like this, frankly, nobody expects you to have read every line of source code—you just need a solid grasp of the technology's core principles, main components, and overall architecture, and then walk through how you'd design the system using proven open-source patterns as inspiration.

For a message queue system, let's think through it from these key angles:

-   **First, scalability**: The MQ has to scale horizontally—when you need higher throughput or capacity, you should be able to scale out quickly. How? Build a distributed system! Take inspiration from Kafka's design: `broker -> topic -> partition`, where each partition lives on a machine and stores a slice of the data. Running low on capacity? Easy—add more partitions to the topic, migrate data, and add machines. Boom: more storage and higher throughput.
-   **Second, disk persistence**: Should the MQ persist data to disk? Obviously yes—otherwise a process crash wipes out your data. And *how* should it write to disk? **Sequential writes**, which eliminate random disk seek overhead and deliver blazing-fast disk I/O—again, right out of Kafka's playbook.
-   **Third, high availability**: How do you keep the MQ available when nodes fail? Refer back to Kafka's HA mechanism we discussed earlier: multiple replicas -> `leader` & `follower` -> if a broker goes down, elect a new leader and keep serving traffic seamlessly.
-   **Fourth, zero data loss**: Can it support zero data loss? Yes—apply the zero-data-loss strategy we walked through for Kafka earlier (`acks=all`, `replication.factor > 1`, `min.insync.replicas > 1`, producer retries, manual offset commits).

Building a production MQ is obviously super complex, and this is really an open-ended question—the interviewer wants to see if you have the architectural mindset and ability to think big-picture. This single question weeds out a huge chunk of candidates, simply because most people never think beyond calling APIs.
