# How Do You Implement Rate Limiting? How Do You Do It at Work? Walk Through Concrete Implementations.

## What Is Rate Limiting?

> Rate limiting can be considered a form of service degradation—it restricts the inbound and outbound traffic of a system to protect it from overload. Normally, a system's maximum throughput can be benchmarked ahead of time. To keep the system running stably, once traffic hits the configured threshold, we must throttle incoming traffic and apply measures such as delaying requests, rejecting requests outright, or shedding a portion of traffic.

## Rate-Limiting Algorithms

### Fixed-Window Counter

#### Implementation

Restricts the number of requests allowed within a fixed time window.

```java
import java.util.concurrent.atomic.AtomicInteger;

public class Counter {
    /**
     * Maximum number of allowed requests
     */
    private final int limit = 10;
    /**
     * Time window duration in milliseconds
     */
    private final long timeout = 1000;
    /**
     * Window start timestamp
     */
    private long time;
    /**
     * Current request counter
     */
    private AtomicInteger reqCount = new AtomicInteger(0);

    public boolean limit() {
        long now = System.currentTimeMillis();
        if (now < time + timeout) {
            // Within the current time window
            reqCount.addAndGet(1);
            return reqCount.get() <= limit;
        } else {
            // Exceeded the time window; reset
            time = now;
            reqCount = new AtomicInteger(0);
            return true;
        }
    }
}
```

**Drawback (boundary spike problem):**

Suppose one request arrives at `00:01`, no requests arrive between `00:01` and `00:58`, and then the remaining `n - 1` requests (where `n` is the rate limit) arrive at `00:59`, followed immediately by `n` requests at `01:00` (or `01:01`) in the next minute. Within a 2-second span across the window boundary, `2n - 1` requests hit the system!

For example, if the limit is 60 requests per minute (i.e., 1 request per second capacity) and a user sends 60 requests at `00:59` and another 60 requests at `01:00`, the system gets slammed with 120 requests in 2 seconds (60 requests/sec)—way beyond what it can handle per second.

### Sliding Window

#### Implementation

The sliding window improves on the fixed-window counter by adding finer-grained time buckets—for example, splitting 1 minute into 6 equal buckets of 10 seconds each, with an independent counter per bucket. A request arriving between `00:00` and `00:09` increments that bucket's counter by 1. The finer the sub-windows, the smoother and more accurate the rate-limiting stats become.

```java
package com.example.demo1.service;

import java.util.Iterator;
import java.util.Random;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.stream.IntStream;

public class TimeWindow {
    private ConcurrentLinkedQueue<Long> queue = new ConcurrentLinkedQueue<Long>();

    /**
     * Window interval in seconds
     */
    private int seconds;

    /**
     * Maximum allowed requests in the window
     */
    private int max;

    public TimeWindow(int max, int seconds) {
        this.seconds = seconds;
        this.max = max;

        /**
         * Background thread to continuously clean expired timestamps from the queue
         */
        new Thread(() -> {
            while (true) {
                try {
                    // Wait (seconds - 1) before running cleanup
                    Thread.sleep((seconds - 1) * 1000L);
                } catch (InterruptedException e) {
                    e.printStackTrace();
                }
                clean();
            }
        }).start();

    }

    public static void main(String[] args) throws Exception {

        final TimeWindow timeWindow = new TimeWindow(10, 1);

        // Test with 3 concurrent threads
        IntStream.range(0, 3).forEach((i) -> {
            new Thread(() -> {

                while (true) {

                    try {
                        Thread.sleep(new Random().nextInt(20) * 100);
                    } catch (InterruptedException e) {
                        e.printStackTrace();
                    }
                    timeWindow.take();
                }

            }).start();

        });

    }

    /**
     * Attempt to acquire a permit and record the request timestamp
     */
    public void take() {

        long start = System.currentTimeMillis();
        try {

            int size = sizeOfValid();
            if (size > max) {
                System.err.println("Rate limit exceeded");

            }
            synchronized (queue) {
                if (sizeOfValid() > max) {
                    System.err.println("Rate limit exceeded");
                    System.err.println("Items in queue: " + queue.size() + ", max allowed: " + max);
                }
                this.queue.offer(System.currentTimeMillis());
            }
            System.out.println("Items in queue: " + queue.size() + ", max allowed: " + max);

        }

    }

    public int sizeOfValid() {
        Iterator<Long> it = queue.iterator();
        Long ms = System.currentTimeMillis() - seconds * 1000;
        int count = 0;
        while (it.hasNext()) {
            long t = it.next();
            if (t > ms) {
                // Within the current sliding time window
                count++;
            }
        }

        return count;
    }

    /**
     * Clean up expired timestamps
     */
    public void clean() {
        Long c = System.currentTimeMillis() - seconds * 1000;

        Long tl = null;
        while ((tl = queue.peek()) != null && tl < c) {
            System.out.println("Cleaning expired data");
            queue.poll();
        }
    }

}
```

### Leaky Bucket

#### Implementation

Picture a bucket with a fixed capacity: water flows in at an arbitrary, unpredictable rate, and leaks out the bottom at a constant, controlled rate. When incoming water exceeds the bucket's capacity, it overflows (requests are rejected).

```java
public class LeakBucket {
    /**
     * Last update timestamp
     */
    private long time;
    /**
     * Bucket capacity
     */
    private Double total;
    /**
     * Constant outflow (leak) rate
     */
    private Double rate;
    /**
     * Current water level in the bucket
     */
    private Double nowSize;

    public boolean limit() {
        long now = System.currentTimeMillis();
        nowSize = Math.max(0, (nowSize - (now - time) * rate));
        time = now;
        if ((nowSize + 1) < total) {
            nowSize++;
            return true;
        } else {
            return false;
        }

    }
}
```

### Token Bucket

#### Implementation

Picture a bucket with a fixed capacity where tokens are added at a constant rate. Once the bucket is full, extra tokens are discarded. Each incoming request consumes one token from the bucket; if there are no tokens left, the request is rejected. Unlike the leaky bucket, a token bucket allows controlled bursts up to the bucket capacity.

```java
public class TokenBucket {
    /**
     * Last update timestamp
     */
    private long time;
    /**
     * Bucket capacity
     */
    private Double total;
    /**
     * Token refill rate
     */
    private Double rate;
    /**
     * Current number of tokens in the bucket
     */
    private Double nowSize;

    public boolean limit() {
        long now = System.currentTimeMillis();
        nowSize = Math.min(total, nowSize + (now - time) * rate);
        time = now;
        if (nowSize < 1) {
            // No tokens left in the bucket
            return false;
        } else {
            // Token available
            nowSize -= 1;
            return true;
        }
    }

}
```

## How Rate Limiting Is Used in Production

### Spring Cloud Gateway

-   Spring Cloud Gateway uses Redis for distributed rate limiting out of the box. In real projects, you usually just tune the configuration parameters rather than implementing the algorithms above from scratch.

```xml
<dependency>
    <groupId>org.springframework.cloud</groupId>
    <artifactId>spring-cloud-starter-gateway</artifactId>
</dependency>
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-data-redis-reactive</artifactId>
</dependency>
```

```yaml
spring:
    cloud:
        gateway:
            routes:
                - id: requestratelimiter_route

                  uri: lb://pigx-upms
                  order: 10000
                  predicates:
                      - Path=/admin/**

                  filters:
                      - name: RequestRateLimiter

                        args:
                            redis-rate-limiter.replenishRate: 1 # Tokens added per second
                            redis-rate-limiter.burstCapacity: 3 # Token bucket capacity
                            key-resolver: '#{@remoteAddrKeyResolver}' # SpEL expression resolving the KeyResolver bean

                      - StripPrefix=1
```

```java
@Bean
KeyResolver remoteAddrKeyResolver() {
    return exchange -> Mono.just(exchange.getRequest().getRemoteAddress().getHostName());
}
```

### Sentinel

-   Controls traffic per URL/resource via dynamic rules.

```xml
<dependency>
    <groupId>com.alibaba.cloud</groupId>
    <artifactId>spring-cloud-starter-alibaba-sentinel</artifactId>
</dependency>
```

```yaml
spring:
    cloud:
        nacos:
            discovery:
                server-addr: localhost:8848
        sentinel:
            transport:
                dashboard: localhost:8080
                port: 8720
            datasource:
                ds:
                    nacos:
                        server-addr: localhost:8848
                        dataId: spring-cloud-sentinel-nacos
                        groupId: DEFAULT_GROUP
                        rule-type: flow
                        namespace: xxxxxxxx
```

-   Rule configuration edited in Nacos:

```json
[
    {
        "resource": "/hello",
        "limitApp": "default",
        "grade": 1,
        "count": 1,
        "strategy": 0,
        "controlBehavior": 0,
        "clusterMode": false
    }
]
```

-   `resource`: Target resource name to which the flow control rule applies.
-   `limitApp`: Caller application to limit; `default` means no distinction between callers.
-   `grade`: Threshold type—`0` for thread count (concurrency), `1` for QPS.
-   `count`: Rate-limiting threshold.
-   `strategy`: Rule evaluation mode—direct (the resource itself), associated resource (`refResource`), or entry chain.
-   `controlBehavior`: Throttling action when exceeded (reject directly / warm up / rate-limiting queue).
-   `clusterMode`: Whether cluster-wide rate limiting is enabled.

### Summary

> Both Sentinel and Spring Cloud Gateway are great rate-limiting frameworks. In projects where I haven't integrated [spring-cloud-alibaba](https://github.com/alibaba/spring-cloud-alibaba), I go with **Spring Cloud Gateway**; when using the full Spring Cloud Alibaba stack or Nacos, **Sentinel** gives you a much smoother experience.
