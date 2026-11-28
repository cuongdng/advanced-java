# How Should Primary Key IDs Be Handled After Sharding?

## Interview Question

After database and table sharding, how do you generate primary key IDs?

## What the Interviewer Is Looking For

This is an unavoidable problem as soon as you shard your databases and tables: how do you generate IDs? Once one table is split into multiple tables, you obviously can't have every table auto-incrementing from `1` independently—you need **globally unique** IDs across all shards. So this is something you *must* think through in any real production environment.

## Deep Dive

### Database-Based Approaches

#### Database Auto-Increment ID

In this approach, every time your system needs an ID, it inserts a dummy row (with no real business meaning) into a dedicated table in a dedicated database to obtain an auto-incremented ID, and then uses that ID to insert the actual business record into the target sharded database/table.

The upside is that it's dead simple—anyone can implement it. The **downside is that ID generation happens on a single database**, which quickly becomes a bottleneck under high concurrency. Even if you try to optimize it by building a dedicated ID service that fetches the current max ID, allocates a batch of N IDs in memory, and bumps the max ID in the database by N in one update, **it's still backed by a single database** at the end of the day.

**When it fits**: Remember, you shard for two reasons—either single-DB concurrency is too high, or single-DB data volume is too large. If you sharded **not because concurrency is high, but purely because your data volume got too big** (say peak traffic is only a few hundred requests per second), then using a dedicated single database/table to hand out auto-increment IDs works fine.

#### Database Sequence or Auto-Increment Step Size

You can scale horizontally by configuring database sequences or table `auto_increment_increment` (step size) and `auto_increment_offset` (starting offset).

For example, suppose you have 8 service nodes (or DB instances), each generating IDs with a different starting offset and incrementing by a fixed step size of 8.

![database-id-sequence-step](../../high-concurrency/images/database-id-sequence-step.png)

**When it fits**: When you just need to prevent duplicate IDs, this is fairly simple to implement and can meet performance goals. However, the number of nodes and the step size are fixed upfront—if you ever need to add more ID-generating nodes later, it becomes really awkward to change.

### UUID

The upside of UUIDs is that they are generated locally with no database dependency. The downside is that a UUID is way too long and takes up a lot of storage—making it **terrible for primary key performance**. More importantly, UUIDs are not monotonically ordered, which causes excessive random writes in B+Tree indexes (whereas sequential IDs allow mostly sequential appends). Because inserts can't append cleanly in order, InnoDB has to read random B+Tree pages into memory, insert the record, and flush the dirty page back to disk. When rows are large, this degrades write performance dramatically.

**When it fits**: If you need a random filename, tracking number, or token, UUIDs are great. Just don't use them as database primary keys!

```java
UUID.randomUUID().toString().replace("-", "") -> sfsdf23423rr234sfdaf
```

### Current System Timestamp

This means just grabbing the current timestamp as the ID. The problem? **Under high concurrency**—say thousands of requests per second—**you will definitely get collisions**, so it's completely unusable on its own. Don't even bother considering it directly.

**When it fits**: If you concatenate the current timestamp with several other business fields to form a composite ID, and that works for your business requirements, then it's viable. Combining business attributes with the timestamp can produce a globally unique serial number.

### The Snowflake Algorithm

Snowflake is a distributed ID generation algorithm open-sourced by Twitter (originally implemented in Scala). It generates a 64-bit `long` ID composed of: 1 unused sign bit, 41 bits for a millisecond timestamp, 10 bits for the worker/machine ID, and 12 bits for a per-millisecond sequence number.

-   **1 bit**: Unused. Why? Because in signed binary, a leading `1` means a negative number, and we want all generated IDs to be positive—so the first bit is always `0`.
-   **41 bits**: Timestamp in milliseconds. 41 bits can represent up to $2^{41} - 1$ milliseconds, which translates to roughly 69 years of timestamps.
-   **10 bits**: Worker ID, allowing the ID generator service to be deployed on up to $2^{10} = 1,024$ machines. Those 10 bits are typically split into 5 bits for the datacenter ID and 5 bits for the machine ID—meaning up to $2^5 = 32$ datacenters, with up to $2^5 = 32$ machines per datacenter.
-   **12 bits**: Sequence number for IDs generated within the same millisecond. 12 bits hold values up to $2^{12} - 1 = 4,095$, letting you distinguish up to 4,096 distinct IDs (`0` through `4095`) **within a single millisecond** on the same worker.

```sh
0 | 0001100 10100010 10111110 10001001 01011100 00 | 10001 | 1 1001 | 0000 00000000
```

```java
public class IdWorker {

    private long workerId;
    private long datacenterId;
    private long sequence;

    public IdWorker(long workerId, long datacenterId, long sequence) {
        // sanity check for workerId
        // Check that the datacenter ID and worker ID passed in are within [0, 31]
        if (workerId > maxWorkerId || workerId < 0) {
            throw new IllegalArgumentException(
                    String.format("worker Id can't be greater than %d or less than 0", maxWorkerId));
        }
        if (datacenterId > maxDatacenterId || datacenterId < 0) {
            throw new IllegalArgumentException(
                    String.format("datacenter Id can't be greater than %d or less than 0", maxDatacenterId));
        }
        System.out.printf(
                "worker starting. timestamp left shift %d, datacenter id bits %d, worker id bits %d, sequence bits %d, workerid %d",
                timestampLeftShift, datacenterIdBits, workerIdBits, sequenceBits, workerId);

        this.workerId = workerId;
        this.datacenterId = datacenterId;
        this.sequence = sequence;
    }

    private long twepoch = 1288834974657L;

    private long workerIdBits = 5L;
    private long datacenterIdBits = 5L;

    // Bitwise math: 5 bits can hold at most 31 (i.e., up to 32 worker IDs: 0..31)
    private long maxWorkerId = -1L ^ (-1L << workerIdBits);

    // Same here: 5 bits can hold at most 31 (up to 32 datacenter IDs: 0..31)
    private long maxDatacenterId = -1L ^ (-1L << datacenterIdBits);
    private long sequenceBits = 12L;

    private long workerIdShift = sequenceBits;
    private long datacenterIdShift = sequenceBits + workerIdBits;
    private long timestampLeftShift = sequenceBits + workerIdBits + datacenterIdBits;
    private long sequenceMask = -1L ^ (-1L << sequenceBits);

    private long lastTimestamp = -1L;

    public long getWorkerId() {
        return workerId;
    }

    public long getDatacenterId() {
        return datacenterId;
    }

    public long getTimestamp() {
        return System.currentTimeMillis();
    }

    public synchronized long nextId() {
        // Get the current timestamp in milliseconds
        long timestamp = timeGen();

        if (timestamp < lastTimestamp) {
            System.err.printf("clock is moving backwards.  Rejecting requests until %d.", lastTimestamp);
            throw new RuntimeException(String.format(
                    "Clock moved backwards.  Refusing to generate id for %d milliseconds", lastTimestamp - timestamp));
        }

        if (lastTimestamp == timestamp) {
            // Up to 4096 sequence numbers within the same millisecond;
            // this bitmask ensures the sequence stays within 0..4095 even if a larger initial value was passed
            sequence = (sequence + 1) & sequenceMask;
            if (sequence == 0) {
                timestamp = tilNextMillis(lastTimestamp);
            }
        } else {
            sequence = 0;
        }

        // Record the timestamp (in ms) of the most recent ID generation
        lastTimestamp = timestamp;

        // Shift timestamp left into the 41-bit slot,
        // shift datacenterId left into its 5-bit slot,
        // shift workerId left into its 5-bit slot, and place sequence in the lowest 12 bits;
        // combine into a 64-bit binary number (a positive long in base 10)
        return ((timestamp - twepoch) << timestampLeftShift) | (datacenterId << datacenterIdShift)
                | (workerId << workerIdShift) | sequence;
    }

    private long tilNextMillis(long lastTimestamp) {
        long timestamp = timeGen();
        while (timestamp <= lastTimestamp) {
            timestamp = timeGen();
        }
        return timestamp;
    }

    private long timeGen() {
        return System.currentTimeMillis();
    }

    // --------------- Test ---------------
    public static void main(String[] args) {
        IdWorker worker = new IdWorker(1, 1, 1);
        for (int i = 0; i < 30; i++) {
            System.out.println(worker.nextId());
        }
    }

}
```

So to put it plainly: 41 bits represent the current timestamp in milliseconds; 5 bits hold the **datacenter** ID you pass in (up to 32); another 5 bits hold the **machine/worker** ID you pass in (up to 32); and the remaining 12 bits are a sequence counter that increments up to 4,096 values whenever multiple IDs are requested within the exact same millisecond.

With this utility class, you can spin up your own ID service where every machine in every datacenter initializes an `IdWorker` (starting its sequence at 0). Whenever a request arrives at that machine asking for an ID, the corresponding worker generates one immediately.

Using Snowflake, you can build your own internal ID service—and since 5 + 5 bits are reserved for datacenter and worker IDs, you can even repurpose those bits for other business-meaningful identifiers if you want.

Overall, Snowflake is a rock-solid, battle-tested choice. If you need distributed ID generation under high concurrency, it delivers awesome performance—easily handling tens of thousands of requests per second without breaking a sweat.
