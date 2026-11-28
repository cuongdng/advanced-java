# Distributed Locks: Redis vs. ZooKeeper

## Interview Questions

What are the common ways to implement a distributed lock? How do you design a distributed lock with Redis? Can you design one with ZooKeeper? Between these two implementations, which one is more efficient?

## What the Interviewer Is Looking For

That's usually the exact flow of questioning: first ask about ZooKeeper's use cases, then transition naturally into ZooKeeper-related problems like distributed locks—because distributed locks show up all the time in distributed system development.

## Deep Dive

### Redis Distributed Lock

The official algorithm supported by Redis is called `RedLock`.

A distributed lock must satisfy three critical properties:

-   **Mutual exclusion**: Only one client can hold the lock at any given time.
-   **Deadlock-free**: Even if a client crashes while holding the lock, the lock will eventually be released so other clients aren't blocked forever.
-   **Fault tolerance**: As long as a majority of Redis nodes are up, clients can acquire and release locks.

#### Basic Redis Distributed Lock

The simplest way to lock in Redis is creating a key with `SET key value [EX seconds] [PX milliseconds] NX`:

-   `NX`: Only sets the key if it does not already exist. If the `key` already exists in Redis, the operation fails and returns `nil`.
-   `EX seconds`: Sets the key's expiration time in seconds. After `seconds` elapse, the lock auto-expires; before then, other clients trying to set the key fail to acquire the lock.
-   `PX milliseconds`: Same as `EX`, but sets the expiration time in milliseconds.

For example:

```r
SET resource_name my_random_value PX 30000 NX
```

Releasing the lock means deleting the key—typically using a `Lua` script that checks whether the stored value matches yours before deleting:

```lua
-- When releasing the lock, compare the value stored at the key with the value passed in; only delete if they match.
if redis.call("get",KEYS[1]) == ARGV[1] then
    return redis.call("del",KEYS[1])
else
    return 0
end
```

Why use `my_random_value`? Suppose Client A acquires the lock, then stalls for a long time (e.g., over 30 seconds). Meanwhile, the lock auto-expires and Client B acquires the lock. When Client A finally wakes up and goes to release the lock, blindly running `DEL` would delete Client B's lock! Using a unique random value plus the atomic `Lua` script prevents a client from accidentally deleting another client's lock.

Still, a single Redis instance won't cut it in production—it's a single point of failure (SPOF). And with standard Redis master-slave asynchronous replication, if the master crashes before replicating the lock key to the slave, the slave gets promoted to master *without* the lock key—and another client can immediately set the key and acquire the same lock!

#### The RedLock Algorithm

Imagine a setup with 5 independent Redis master instances (no replication between them). To acquire a lock, a client executes the following steps:

1. Record the current timestamp in milliseconds.
2. Sequentially attempt to acquire the lock on all 5 master instances using the same key and random value, with a short per-node timeout—typically tens of milliseconds (much smaller than the lock's auto-release TTL; e.g., if TTL is 10 seconds, the request timeout might be `5–50` ms).
3. Try to acquire the lock on a **majority of nodes**—with 5 nodes, that means at least 3 nodes (`n / 2 + 1`).
4. Calculate total elapsed time spent acquiring the lock. The lock is considered acquired only if the client succeeded on a majority of instances *and* total elapsed time is less than the lock validity time.
5. If acquisition fails (either fewer than `n / 2 + 1` nodes or elapsed time exceeded TTL), unlock/delete the key on *all* instances (even those where acquisition failed or timed out).
6. While another client holds the lock, callers must **keep polling/retrying** to acquire it.

![redis-redlock](../../distributed-system/images/redis-redlock.png)

[Official Redis docs](https://redis.io/) describe both Redis distributed lock approaches in detail at https://redis.io/topics/distlock .

### ZooKeeper Distributed Lock

A ZooKeeper distributed lock can be quite straightforward: a client attempts to create an **ephemeral znode**. If creation succeeds, it holds the lock. Other clients attempting to create the same znode fail, so they **register a watcher** on that znode and wait. Releasing the lock means deleting the znode; as soon as it's deleted, ZooKeeper notifies waiting clients, and one of them can acquire the lock.

```java
/**
 * ZooKeeperSession
 */
public class ZooKeeperSession {

    private static CountDownLatch connectedSemaphore = new CountDownLatch(1);

    private ZooKeeper zookeeper;
    private CountDownLatch latch;

    public ZooKeeperSession() {
        try {
            this.zookeeper = new ZooKeeper("192.168.31.187:2181,192.168.31.19:2181,192.168.31.227:2181", 50000, new ZooKeeperWatcher());
            try {
                connectedSemaphore.await();
            } catch (InterruptedException e) {
                e.printStackTrace();
            }

            System.out.println("ZooKeeper session established......");
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    /**
     * Acquire a distributed lock
     *
     * @param productId
     */
    public Boolean acquireDistributedLock(Long productId) {
        String path = "/product-lock-" + productId;

        try {
            zookeeper.create(path, "".getBytes(), Ids.OPEN_ACL_UNSAFE, CreateMode.EPHEMERAL);
            return true;
        } catch (Exception e) {
            while (true) {
                try {
                    // Equivalent to registering a watcher on the node to check whether it exists
                    Stat stat = zk.exists(path, true);

                    if (stat != null) {
                        this.latch = new CountDownLatch(1);
                        this.latch.await(waitTime, TimeUnit.MILLISECONDS);
                        this.latch = null;
                    }
                    zookeeper.create(path, "".getBytes(), Ids.OPEN_ACL_UNSAFE, CreateMode.EPHEMERAL);
                    return true;
                } catch (Exception ee) {
                    continue;
                }
            }

        }
        return true;
    }

    /**
     * Release a distributed lock
     *
     * @param productId
     */
    public void releaseDistributedLock(Long productId) {
        String path = "/product-lock-" + productId;
        try {
            zookeeper.delete(path, -1);
            System.out.println("release the lock for product[id=" + productId + "]......");
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    /**
     * Watcher for establishing the zk session
     */
    private class ZooKeeperWatcher implements Watcher {

        public void process(WatchedEvent event) {
            System.out.println("Receive watched event: " + event.getState());

            if (KeeperState.SyncConnected == event.getState()) {
                connectedSemaphore.countDown();
            }

            if (this.latch != null) {
                this.latch.countDown();
            }
        }

    }

    /**
     * Static inner class holding the singleton
     */
    private static class Singleton {

        private static ZooKeeperSession instance;

        static {
            instance = new ZooKeeperSession();
        }

        public static ZooKeeperSession getInstance() {
            return instance;
        }

    }

    /**
     * Get the singleton instance
     *
     * @return
     */
    public static ZooKeeperSession getInstance() {
        return Singleton.getInstance();
    }

    /**
     * Convenience method to initialize the singleton
     */
    public static void init() {
        getInstance();
    }

}
```

Alternatively, you can use **ephemeral sequential znodes** (to avoid the thundering herd problem):

When multiple clients compete for a lock, they line up in a queue. Whoever created the smallest sequential znode holds the lock, executes its work, and deletes its node. Every other client only watches **the znode immediately ahead of it**. As soon as a client releases the lock, ZooKeeper notifies only the next client in line, which checks that it's now first and acquires the lock.

```java
public class ZooKeeperDistributedLock implements Watcher {

    private ZooKeeper zk;
    private String locksRoot = "/locks";
    private String productId;
    private String waitNode;
    private String lockNode;
    private CountDownLatch latch;
    private CountDownLatch connectedLatch = new CountDownLatch(1);
    private int sessionTimeout = 30000;

    public ZooKeeperDistributedLock(String productId) {
        this.productId = productId;
        try {
            String address = "192.168.31.187:2181,192.168.31.19:2181,192.168.31.227:2181";
            zk = new ZooKeeper(address, sessionTimeout, this);
            connectedLatch.await();
        } catch (IOException e) {
            throw new LockException(e);
        } catch (KeeperException e) {
            throw new LockException(e);
        } catch (InterruptedException e) {
            throw new LockException(e);
        }
    }

    public void process(WatchedEvent event) {
        if (event.getState() == KeeperState.SyncConnected) {
            connectedLatch.countDown();
            return;
        }

        if (this.latch != null) {
            this.latch.countDown();
        }
    }

    public void acquireDistributedLock() {
        try {
            if (this.tryLock()) {
                return;
            } else {
                waitForLock(waitNode, sessionTimeout);
            }
        } catch (KeeperException e) {
            throw new LockException(e);
        } catch (InterruptedException e) {
            throw new LockException(e);
        }
    }

    public boolean tryLock() {
        try {
            // Passes locksRoot + "/" + productId
            // Suppose productId represents a product id, e.g., 1
            // locksRoot = /locks
            // e.g., /locks/10000000000, /locks/10000000001, /locks/10000000002
            lockNode = zk.create(locksRoot + "/" + productId, new byte[0], ZooDefs.Ids.OPEN_ACL_UNSAFE, CreateMode.EPHEMERAL_SEQUENTIAL);

            // Check whether the newly created node is the smallest node
            // locks: 10000000000, 10000000001, 10000000002
            List<String> locks = zk.getChildren(locksRoot, false);
            Collections.sort(locks);

            if (lockNode.equals(locksRoot + "/" + locks.get(0))) {
                // If it is the smallest node, the lock is acquired
                return true;
            }

            // Otherwise, find the node immediately smaller than ours
            int previousLockIndex = -1;
            for (int i = 0; i < locks.size(); i++) {
                if (lockNode.equals(locksRoot + "/" +locks.get(i))){
                    previousLockIndex = i - 1;
                    break;
                }
            }

            this.waitNode = locks.get(previousLockIndex);
        } catch (KeeperException e) {
            throw new LockException(e);
        } catch (InterruptedException e) {
            throw new LockException(e);
        }
        return false;
    }

    private boolean waitForLock(String waitNode, long waitTime) throws InterruptedException, KeeperException {
        Stat stat = zk.exists(locksRoot + "/" + waitNode, true);
        if (stat != null) {
            this.latch = new CountDownLatch(1);
            this.latch.await(waitTime, TimeUnit.MILLISECONDS);
            this.latch = null;
        }
        return true;
    }

    public void unlock() {
        try {
            // Delete node /locks/10000000000
            // Delete node /locks/10000000001
            System.out.println("unlock " + lockNode);
            zk.delete(lockNode, -1);
            lockNode = null;
            zk.close();
        } catch (InterruptedException e) {
            e.printStackTrace();
        } catch (KeeperException e) {
            e.printStackTrace();
        }
    }

    public class LockException extends RuntimeException {
        private static final long serialVersionUID = 1L;

        public LockException(String e) {
            super(e);
        }

        public LockException(Exception e) {
            super(e);
        }
    }
}
```

However, ephemeral znodes come with their own subtle pitfall: ZooKeeper relies on periodic session heartbeats to keep a client alive. If a client enters a long GC pause, ZooKeeper may think the client died, expire its session, delete the ephemeral node, and grant the lock to another client. Once the paused client finishes GC, it still believes it holds the lock—resulting in multiple clients holding the lock simultaneously. ([#209](https://github.com/doocs/advanced-java/issues/209))

To mitigate this, tune your JVM carefully to minimize long stop-the-world GC pauses.

### Comparing Redis vs. ZooKeeper Distributed Locks

-   A **Redis distributed lock** requires clients to **keep polling/retrying** to acquire the lock, which burns extra CPU and network overhead.
-   A **ZooKeeper distributed lock** simply registers a watcher if the lock isn't available—no busy polling required, resulting in lower waiting overhead.

Another point: if the client holding a Redis lock crashes due to a bug, other clients have to wait until the key's TTL expires before the lock is released. With ZooKeeper, because the lock uses an ephemeral znode, the moment the client crashes and its session expires, the znode vanishes and the lock is automatically released.

Also, notice how fiddly RedLock is—iterating across nodes, tracking elapsed milliseconds, cleaning up partial locks... ZooKeeper's distributed lock semantics are clean and straightforward to implement.

So without overcomplicating things, based on those two factors alone, in my practical experience ZooKeeper distributed locks are more reliable than Redis distributed locks, with a cleaner and simpler model.
