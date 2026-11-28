import { defineConfig, type HeadConfig } from "vitepress";

// Minimal typing for build-time env access (avoids needing @types/node).
declare const process: { env: Record<string, string | undefined> };

// Set GA_MEASUREMENT_ID (e.g. G-XXXXXXXXXX) in Vercel > Project Settings > Environment Variables
// to enable Google Analytics 4. If unset, no analytics script is injected.
const gaId = process.env.GA_MEASUREMENT_ID;

// Optional: set SITE_URL, or let Vercel's production URL be used for the sitemap.
const siteUrl =
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : undefined);

export default defineConfig({
  title: "advanced-java",
  ignoreDeadLinks: true,
  locales: {
    root: {
      label: "简体中文",
      lang: "zh-CN",
      themeConfig: {
        docFooter: {
          prev: "上一篇",
          next: "下一篇",
        },
        editLink: {
          pattern: "https://github.com/cuongdng/advanced-java/edit/main/docs/:path",
          text: "在 GitHub 编辑",
        },
        nav: [
          { text: "首页", link: "/" },
          { text: "高并发架构", link: "/high-concurrency/mq-interview.md" },
          {
            text: "分布式系统",
            link: "/distributed-system/distributed-system-interview.md",
          },
          {
            text: "高可用架构",
            link: "/high-availability/hystrix-introduction.md",
          },
          {
            text: "微服务架构",
            link: "/micro-services/microservices-introduction.md",
          },
          { text: "海量数据处理", link: "/big-data/find-common-urls.md" },
          { text: "原作者仓库", link: "https://github.com/doocs/advanced-java" },
        ],
        sidebar: [
          {
            text: "高并发架构",
            collapsed: true,
            items: [
              {
                text: "消息队列",
                link: "/high-concurrency/mq-interview.md",
                collapsed: true,
                items: [
                  {
                    text: "为什么使用消息队列？",
                    link: "/high-concurrency/why-mq.md",
                  },
                  {
                    text: "如何保证消息队列的高可用？",
                    link: "/high-concurrency/how-to-ensure-high-availability-of-message-queues.md",
                  },
                  {
                    text: "如何保证消息不被重复消费？",
                    link: "/high-concurrency/how-to-ensure-that-messages-are-not-repeatedly-consumed.md",
                  },
                  {
                    text: "如何保证消息的可靠性传输？",
                    link: "/high-concurrency/how-to-ensure-the-reliable-transmission-of-messages.md",
                  },
                  {
                    text: "如何保证消息的顺序性？",
                    link: "/high-concurrency/how-to-ensure-the-order-of-messages.md",
                  },
                  {
                    text: "如何解决消息队列的延时及过期问题？",
                    link: "/high-concurrency/mq-time-delay-and-expired-failure.md",
                  },
                  {
                    text: "如何设计一个消息队列？",
                    link: "/high-concurrency/mq-design.md",
                  },
                ],
              },
              {
                text: "搜索引擎",
                collapsed: true,
                link: "/high-concurrency/es-introduction.md",
                items: [
                  {
                    text: "ES 的分布式架构原理",
                    link: "/high-concurrency/es-architecture.md",
                  },
                  {
                    text: "ES 写入数据原理",
                    link: "/high-concurrency/es-write-query-search.md",
                  },
                  {
                    text: "ES 查询性能优化",
                    link: "/high-concurrency/es-optimizing-query-performance.md",
                  },
                  {
                    text: "ES 生产集群架构",
                    link: "/high-concurrency/es-production-cluster.md",
                  },
                ],
              },
              {
                text: "缓存",
                collapsed: true,
                items: [
                  {
                    text: "缓存的使用方式",
                    link: "/high-concurrency/why-cache.md",
                  },
                  {
                    text: "Redis 和 Memcached 区别",
                    link: "/high-concurrency/redis-single-thread-model.md",
                  },
                  {
                    text: "Redis 数据类型和场景",
                    link: "/high-concurrency/redis-data-types.md",
                  },
                  {
                    text: "Redis 过期策略",
                    link: "/high-concurrency/redis-expiration-policies-and-lru.md",
                  },
                  {
                    text: "Redis 高并发与高可用",
                    link: "/high-concurrency/how-to-ensure-high-concurrency-and-high-availability-of-redis.md",
                  },
                  {
                    text: "Redis 主从架构",
                    link: "/high-concurrency/redis-master-slave.md",
                  },
                  {
                    text: "Redis 持久化机制",
                    link: "/high-concurrency/redis-persistence.md",
                  },
                  {
                    text: "哨兵集群实现高可用",
                    link: "/high-concurrency/redis-sentinel.md",
                  },
                  {
                    text: "Redis 集群模式原理",
                    link: "/high-concurrency/redis-cluster.md",
                  },
                  {
                    text: "缓存雪崩穿透击穿",
                    link: "/high-concurrency/redis-caching-avalanche-and-caching-penetration.md",
                  },
                  {
                    text: "缓存与数据库一致性",
                    link: "/high-concurrency/redis-consistence.md",
                  },
                  {
                    text: "Redis 并发竞争问题",
                    link: "/high-concurrency/redis-cas.md",
                  },
                  {
                    text: "Redis 生产部署方案",
                    link: "/high-concurrency/redis-production-environment.md",
                  },
                ],
              },
              {
                text: "分库分表",
                collapsed: true,
                items: [
                  {
                    text: "为什么要分库分表？",
                    link: "/high-concurrency/database-shard.md",
                  },
                  {
                    text: "分库分表如何平滑过渡？",
                    link: "/high-concurrency/database-shard-method.md",
                  },
                  {
                    text: "动态扩缩容方案",
                    link: "/high-concurrency/database-shard-dynamic-expand.md",
                  },
                  {
                    text: "主键 ID 如何处理？",
                    link: "/high-concurrency/database-shard-global-id-generate.md",
                  },
                ],
              },
              {
                text: "读写分离",
                items: [
                  {
                    text: "如何实现读写分离？",
                    link: "/high-concurrency/mysql-read-write-separation.md",
                  },
                ],
              },
              {
                text: "高并发系统",
                items: [
                  {
                    text: "如何设计一个高并发系统？",
                    link: "/high-concurrency/high-concurrency-design.md",
                  },
                ],
              },
              {
                text: "限流",
                items: [
                  {
                    text: "限流实现方式",
                    link: "/high-concurrency/how-to-limit-current.md",
                  },
                ],
              },
            ],
          },
          {
            text: "分布式系统",
            collapsed: true,
            items: [
              {
                text: "面试连环炮",
                link: "/distributed-system/distributed-system-interview.md",
              },
              {
                text: "系统拆分",
                items: [
                  {
                    text: "为什么要拆分系统？",
                    link: "/distributed-system/why-dubbo.md",
                  },
                ],
              },
              {
                text: "分布式服务框架",
                collapsed: true,
                items: [
                  {
                    text: "Dubbo 工作原理",
                    link: "/distributed-system/dubbo-operating-principle.md",
                  },
                  {
                    text: "Dubbo 序列化协议",
                    link: "/distributed-system/dubbo-serialization-protocol.md",
                  },
                  {
                    text: "Dubbo 负载与容错策略",
                    link: "/distributed-system/dubbo-load-balancing.md",
                  },
                  {
                    text: "Dubbo 的 SPI 思想",
                    link: "/distributed-system/dubbo-spi.md",
                  },
                  {
                    text: "服务治理方案",
                    link: "/distributed-system/dubbo-service-management.md",
                  },
                  {
                    text: "接口幂等性设计",
                    link: "/distributed-system/distributed-system-idempotency.md",
                  },
                  {
                    text: "接口顺序性设计",
                    link: "/distributed-system/distributed-system-request-sequence.md",
                  },
                  {
                    text: "设计 Dubbo 类似的 RPC 框架",
                    link: "/distributed-system/dubbo-rpc-design.md",
                  },
                  {
                    text: "CAP 定理中的 P 是什么？",
                    link: "/distributed-system/distributed-system-cap.md",
                  },
                ],
              },
              {
                text: "分布式锁",
                collapsed: true,
                items: [
                  {
                    text: "Zookeeper 应用场景",
                    link: "/distributed-system/zookeeper-application-scenarios.md",
                  },
                  {
                    text: "Redis vs Zookeeper 实现分布式锁",
                    link: "/distributed-system/distributed-lock-redis-vs-zookeeper.md",
                  },
                ],
              },
              {
                text: "分布式事务",
                items: [
                  {
                    text: "分布式事务原理",
                    link: "/distributed-system/distributed-transaction.md",
                  },
                ],
              },
              {
                text: "分布式会话",
                items: [
                  {
                    text: "如何实现分布式 Session？",
                    link: "/distributed-system/distributed-session.md",
                  },
                ],
              },
            ],
          },
          {
            text: "高可用架构",
            collapsed: true,
            items: [
              {
                text: "Hystrix 高可用",
                collapsed: true,
                items: [
                  {
                    text: "Hystrix 介绍",
                    link: "/high-availability/hystrix-introduction.md",
                  },
                  {
                    text: "详情页架构设计",
                    link: "/high-availability/e-commerce-website-detail-page-architecture.md",
                  },
                  {
                    text: "线程池隔离",
                    link: "/high-availability/hystrix-thread-pool-isolation.md",
                  },
                  {
                    text: "信号量隔离",
                    link: "/high-availability/hystrix-semphore-isolation.md",
                  },
                  {
                    text: "细粒度隔离策略",
                    link: "/high-availability/hystrix-execution-isolation.md",
                  },
                  {
                    text: "执行原理",
                    link: "/high-availability/hystrix-process.md",
                  },
                  {
                    text: "Request Cache 缓存",
                    link: "/high-availability/hystrix-request-cache.md",
                  },
                  {
                    text: "本地降级缓存",
                    link: "/high-availability/hystrix-fallback.md",
                  },
                  {
                    text: "断路器原理",
                    link: "/high-availability/hystrix-circuit-breaker.md",
                  },
                  {
                    text: "限流与线程池隔离",
                    link: "/high-availability/hystrix-thread-pool-current-limiting.md",
                  },
                  {
                    text: "Timeout 保护机制",
                    link: "/high-availability/hystrix-timeout.md",
                  },
                ],
              },
              {
                text: "熔断与降级",
                items: [
                  {
                    text: "Sentinel vs Hystrix",
                    link: "/high-availability/sentinel-vs-hystrix.md",
                  },
                ],
              },
            ],
          },
          {
            text: "微服务架构",
            collapsed: true,
            items: [
              {
                text: "微服务概念",
                collapsed: true,
                items: [
                  {
                    text: "微服务架构描述",
                    link: "/micro-services/microservices-introduction.md",
                  },
                  {
                    text: "从单体到微服务",
                    link: "/micro-services/migrating-from-a-monolithic-architecture-to-a-microservices-architecture.md",
                  },
                  {
                    text: "事件驱动数据管理",
                    link: "/micro-services/event-driven-data-management-for-microservices.md",
                  },
                  {
                    text: "选择部署策略",
                    link: "/micro-services/choose-microservice-deployment-strategy.md",
                  },
                ],
              },
              {
                text: "Spring Cloud 架构",
                collapsed: true,
                items: [
                  {
                    text: "微服务间通信机制",
                    link: "/micro-services/what's-microservice-how-to-communicate.md",
                  },
                  {
                    text: "微服务技术栈",
                    link: "/micro-services/micro-services-technology-stack.md",
                  },
                  {
                    text: "微服务治理策略",
                    link: "/micro-services/micro-service-governance.md",
                  },
                  {
                    text: "Eureka 服务注册发现",
                    link: "/micro-services/how-eureka-enable-service-discovery-and-service-registration.md",
                  },
                ],
              },
            ],
          },
          {
            text: "海量数据处理",
            collapsed: true,
            items: [
              { text: "查找相同 URL", link: "/big-data/find-common-urls.md" },
              { text: "查找高频词", link: "/big-data/find-top-100-words.md" },
              { text: "找出最多访问 IP", link: "/big-data/find-top-1-ip.md" },
              {
                text: "找出不重复整数",
                link: "/big-data/find-no-repeat-number.md",
              },
              {
                text: "判断数是否存在",
                link: "/big-data/find-a-number-if-exists.md",
              },
              {
                text: "查询最热门查询串",
                link: "/big-data/find-hotest-query-string.md",
              },
              {
                text: "统计不同手机号",
                link: "/big-data/count-different-phone-numbers.md",
              },
              {
                text: "找出中位数",
                link: "/big-data/find-mid-value-in-500-millions.md",
              },
              {
                text: "根据频率排序查询串",
                link: "/big-data/sort-the-query-strings-by-counts.md",
              },
              {
                text: "找出前 500 个数",
                link: "/big-data/find-rank-top-500-numbers.md",
              },
            ],
          },
        ],
      },
    },
    en: {
      label: "English",
      lang: "en-US",
      link: "/en/",
      themeConfig: {
        docFooter: {
          prev: "Previous page",
          next: "Next page",
        },
        editLink: {
          pattern: "https://github.com/cuongdng/advanced-java/edit/main/docs/:path",
          text: "Edit this page on GitHub",
        },
        nav: [
          { text: "Home", link: "/en/" },
          { text: "High Concurrency", link: "/en/high-concurrency/mq-interview.md" },
          {
            text: "Distributed Systems",
            link: "/en/distributed-system/distributed-system-interview.md",
          },
          {
            text: "High Availability",
            link: "/en/high-availability/hystrix-introduction.md",
          },
          {
            text: "Microservices",
            link: "/en/micro-services/microservices-introduction.md",
          },
          { text: "Big Data", link: "/en/big-data/find-common-urls.md" },
          { text: "Original Repo", link: "https://github.com/doocs/advanced-java" },
        ],
        sidebar: [
          {
            text: "High-Concurrency Architecture",
            collapsed: true,
            items: [
              {
                text: "Message Queue",
                link: "/en/high-concurrency/mq-interview.md",
                collapsed: true,
                items: [
                  {
                    text: "Why Use a Message Queue?",
                    link: "/en/high-concurrency/why-mq.md",
                  },
                  {
                    text: "Ensuring High Availability of Message Queues",
                    link: "/en/high-concurrency/how-to-ensure-high-availability-of-message-queues.md",
                  },
                  {
                    text: "Preventing Duplicate Message Consumption",
                    link: "/en/high-concurrency/how-to-ensure-that-messages-are-not-repeatedly-consumed.md",
                  },
                  {
                    text: "Ensuring Reliable Message Delivery",
                    link: "/en/high-concurrency/how-to-ensure-the-reliable-transmission-of-messages.md",
                  },
                  {
                    text: "Ensuring Message Ordering",
                    link: "/en/high-concurrency/how-to-ensure-the-order-of-messages.md",
                  },
                  {
                    text: "Message Queue Latency & Expiration Issues",
                    link: "/en/high-concurrency/mq-time-delay-and-expired-failure.md",
                  },
                  {
                    text: "Designing a Message Queue",
                    link: "/en/high-concurrency/mq-design.md",
                  },
                ],
              },
              {
                text: "Search Engine",
                collapsed: true,
                link: "/en/high-concurrency/es-introduction.md",
                items: [
                  {
                    text: "ES Distributed Architecture Principles",
                    link: "/en/high-concurrency/es-architecture.md",
                  },
                  {
                    text: "How ES Writes & Queries Data",
                    link: "/en/high-concurrency/es-write-query-search.md",
                  },
                  {
                    text: "Optimizing ES Query Performance",
                    link: "/en/high-concurrency/es-optimizing-query-performance.md",
                  },
                  {
                    text: "ES Production Cluster Architecture",
                    link: "/en/high-concurrency/es-production-cluster.md",
                  },
                ],
              },
              {
                text: "Cache",
                collapsed: true,
                items: [
                  {
                    text: "How Caching Is Used",
                    link: "/en/high-concurrency/why-cache.md",
                  },
                  {
                    text: "Redis vs. Memcached",
                    link: "/en/high-concurrency/redis-single-thread-model.md",
                  },
                  {
                    text: "Redis Data Types & Use Cases",
                    link: "/en/high-concurrency/redis-data-types.md",
                  },
                  {
                    text: "Redis Expiration Policies & LRU",
                    link: "/en/high-concurrency/redis-expiration-policies-and-lru.md",
                  },
                  {
                    text: "Redis High Concurrency & High Availability",
                    link: "/en/high-concurrency/how-to-ensure-high-concurrency-and-high-availability-of-redis.md",
                  },
                  {
                    text: "Redis Master-Slave Architecture",
                    link: "/en/high-concurrency/redis-master-slave.md",
                  },
                  {
                    text: "Redis Persistence Mechanisms",
                    link: "/en/high-concurrency/redis-persistence.md",
                  },
                  {
                    text: "Redis Sentinel High Availability",
                    link: "/en/high-concurrency/redis-sentinel.md",
                  },
                  {
                    text: "Redis Cluster Mode Principles",
                    link: "/en/high-concurrency/redis-cluster.md",
                  },
                  {
                    text: "Cache Avalanche, Penetration & Breakdown",
                    link: "/en/high-concurrency/redis-caching-avalanche-and-caching-penetration.md",
                  },
                  {
                    text: "Cache-Database Dual-Write Consistency",
                    link: "/en/high-concurrency/redis-consistence.md",
                  },
                  {
                    text: "Redis Concurrent Contention & CAS",
                    link: "/en/high-concurrency/redis-cas.md",
                  },
                  {
                    text: "Redis Production Deployment",
                    link: "/en/high-concurrency/redis-production-environment.md",
                  },
                  {
                    text: "Redis Rehash Process",
                    link: "/en/high-concurrency/redis-rehash.md",
                  },
                ],
              },
              {
                text: "Database & Table Sharding",
                collapsed: true,
                items: [
                  {
                    text: "Why Shard Databases & Tables?",
                    link: "/en/high-concurrency/database-shard.md",
                  },
                  {
                    text: "Smooth Migration to Sharding",
                    link: "/en/high-concurrency/database-shard-method.md",
                  },
                  {
                    text: "Dynamic Sharding Scale-Out & Scale-In",
                    link: "/en/high-concurrency/database-shard-dynamic-expand.md",
                  },
                  {
                    text: "Global Primary Key ID Generation",
                    link: "/en/high-concurrency/database-shard-global-id-generate.md",
                  },
                ],
              },
              {
                text: "Read-Write Separation",
                items: [
                  {
                    text: "Implementing MySQL Read-Write Separation",
                    link: "/en/high-concurrency/mysql-read-write-separation.md",
                  },
                ],
              },
              {
                text: "High-Concurrency Systems",
                items: [
                  {
                    text: "Designing a High-Concurrency System",
                    link: "/en/high-concurrency/high-concurrency-design.md",
                  },
                ],
              },
              {
                text: "Rate Limiting",
                items: [
                  {
                    text: "Rate Limiting Implementations",
                    link: "/en/high-concurrency/how-to-limit-current.md",
                  },
                ],
              },
            ],
          },
          {
            text: "Distributed Systems",
            collapsed: true,
            items: [
              {
                text: "Rapid-Fire Interview Questions",
                link: "/en/distributed-system/distributed-system-interview.md",
              },
              {
                text: "System Splitting",
                items: [
                  {
                    text: "Why Split a System?",
                    link: "/en/distributed-system/why-dubbo.md",
                  },
                ],
              },
              {
                text: "Distributed Service Framework",
                collapsed: true,
                items: [
                  {
                    text: "How Dubbo Works",
                    link: "/en/distributed-system/dubbo-operating-principle.md",
                  },
                  {
                    text: "Dubbo Serialization Protocols",
                    link: "/en/distributed-system/dubbo-serialization-protocol.md",
                  },
                  {
                    text: "Dubbo Load Balancing & Fault Tolerance",
                    link: "/en/distributed-system/dubbo-load-balancing.md",
                  },
                  {
                    text: "Dubbo's SPI Design Philosophy",
                    link: "/en/distributed-system/dubbo-spi.md",
                  },
                  {
                    text: "Service Governance Solutions",
                    link: "/en/distributed-system/dubbo-service-management.md",
                  },
                  {
                    text: "Interface Idempotency Design",
                    link: "/en/distributed-system/distributed-system-idempotency.md",
                  },
                  {
                    text: "Request Ordering Design",
                    link: "/en/distributed-system/distributed-system-request-sequence.md",
                  },
                  {
                    text: "Designing a Dubbo-Like RPC Framework",
                    link: "/en/distributed-system/dubbo-rpc-design.md",
                  },
                  {
                    text: "What Is the 'P' in the CAP Theorem?",
                    link: "/en/distributed-system/distributed-system-cap.md",
                  },
                ],
              },
              {
                text: "Distributed Locks",
                collapsed: true,
                items: [
                  {
                    text: "Zookeeper Use Cases",
                    link: "/en/distributed-system/zookeeper-application-scenarios.md",
                  },
                  {
                    text: "Redis vs. Zookeeper Distributed Locks",
                    link: "/en/distributed-system/distributed-lock-redis-vs-zookeeper.md",
                  },
                ],
              },
              {
                text: "Distributed Transactions",
                items: [
                  {
                    text: "Distributed Transaction Principles",
                    link: "/en/distributed-system/distributed-transaction.md",
                  },
                ],
              },
              {
                text: "Distributed Sessions",
                items: [
                  {
                    text: "Implementing Distributed Sessions",
                    link: "/en/distributed-system/distributed-session.md",
                  },
                ],
              },
            ],
          },
          {
            text: "High-Availability Architecture",
            collapsed: true,
            items: [
              {
                text: "Hystrix High Availability",
                collapsed: true,
                items: [
                  {
                    text: "Introduction to Hystrix",
                    link: "/en/high-availability/hystrix-introduction.md",
                  },
                  {
                    text: "Detail Page Architecture Design",
                    link: "/en/high-availability/e-commerce-website-detail-page-architecture.md",
                  },
                  {
                    text: "Thread Pool Isolation",
                    link: "/en/high-availability/hystrix-thread-pool-isolation.md",
                  },
                  {
                    text: "Semaphore Isolation",
                    link: "/en/high-availability/hystrix-semphore-isolation.md",
                  },
                  {
                    text: "Fine-Grained Isolation Strategies",
                    link: "/en/high-availability/hystrix-execution-isolation.md",
                  },
                  {
                    text: "Execution Internals",
                    link: "/en/high-availability/hystrix-process.md",
                  },
                  {
                    text: "Request Cache",
                    link: "/en/high-availability/hystrix-request-cache.md",
                  },
                  {
                    text: "Local Cache Fallback",
                    link: "/en/high-availability/hystrix-fallback.md",
                  },
                  {
                    text: "Circuit Breaker Principles",
                    link: "/en/high-availability/hystrix-circuit-breaker.md",
                  },
                  {
                    text: "Thread Pool Isolation & Rate Limiting",
                    link: "/en/high-availability/hystrix-thread-pool-current-limiting.md",
                  },
                  {
                    text: "Timeout Protection Mechanism",
                    link: "/en/high-availability/hystrix-timeout.md",
                  },
                ],
              },
              {
                text: "Circuit Breaking & Degradation",
                items: [
                  {
                    text: "Sentinel vs. Hystrix",
                    link: "/en/high-availability/sentinel-vs-hystrix.md",
                  },
                ],
              },
            ],
          },
          {
            text: "Microservices Architecture",
            collapsed: true,
            items: [
              {
                text: "Microservices Concepts",
                collapsed: true,
                items: [
                  {
                    text: "Microservices Architecture Overview",
                    link: "/en/micro-services/microservices-introduction.md",
                  },
                  {
                    text: "From Monolith to Microservices",
                    link: "/en/micro-services/migrating-from-a-monolithic-architecture-to-a-microservices-architecture.md",
                  },
                  {
                    text: "Event-Driven Data Management",
                    link: "/en/micro-services/event-driven-data-management-for-microservices.md",
                  },
                  {
                    text: "Choosing a Deployment Strategy",
                    link: "/en/micro-services/choose-microservice-deployment-strategy.md",
                  },
                  {
                    text: "Advantages & Disadvantages of Microservices",
                    link: "/en/micro-services/advantages-and-disadvantages-of-microservice.md",
                  },
                ],
              },
              {
                text: "Spring Cloud Architecture",
                collapsed: true,
                items: [
                  {
                    text: "Inter-Microservice Communication",
                    link: "/en/micro-services/what's-microservice-how-to-communicate.md",
                  },
                  {
                    text: "Microservices Tech Stack",
                    link: "/en/micro-services/micro-services-technology-stack.md",
                  },
                  {
                    text: "Microservices Governance Strategies",
                    link: "/en/micro-services/micro-service-governance.md",
                  },
                  {
                    text: "Eureka Service Registration & Discovery",
                    link: "/en/micro-services/how-eureka-enable-service-discovery-and-service-registration.md",
                  },
                ],
              },
            ],
          },
          {
            text: "Massive Data Processing",
            collapsed: true,
            items: [
              { text: "Find Identical URLs", link: "/en/big-data/find-common-urls.md" },
              { text: "Find High-Frequency Words", link: "/en/big-data/find-top-100-words.md" },
              { text: "Find Top Visited IP", link: "/en/big-data/find-top-1-ip.md" },
              {
                text: "Find Non-Repeating Integers",
                link: "/en/big-data/find-no-repeat-number.md",
              },
              {
                text: "Check If a Number Exists",
                link: "/en/big-data/find-a-number-if-exists.md",
              },
              {
                text: "Find Hottest Query Strings",
                link: "/en/big-data/find-hotest-query-string.md",
              },
              {
                text: "Count Distinct Phone Numbers",
                link: "/en/big-data/count-different-phone-numbers.md",
              },
              {
                text: "Find the Median",
                link: "/en/big-data/find-mid-value-in-500-millions.md",
              },
              {
                text: "Sort Query Strings by Frequency",
                link: "/en/big-data/sort-the-query-strings-by-counts.md",
              },
              {
                text: "Find Top 500 Numbers",
                link: "/en/big-data/find-rank-top-500-numbers.md",
              },
              {
                text: "Top-K Problem Patterns",
                link: "/en/big-data/topk-problems-and-solutions.md",
              },
            ],
          },
        ],
      },
    },
  },
  themeConfig: {
    search: {
      provider: "local",
    },
    footer: {
      message:
        'Original repository: <a href="https://github.com/doocs/advanced-java" target="_blank" rel="noopener">doocs/advanced-java</a> (original content by Zhonghua Shishan / 中华石杉) · Released under CC-BY-SA-4.0.',
      copyright: `Original Copyright © 2018-${new Date().getFullYear()} <a href="https://github.com/doocs" target="_blank" rel="noopener">Doocs</a>`,
    },
    logo: "/icon.png",
    socialLinks: [
      {
        icon: "github",
        link: "https://github.com/doocs/advanced-java",
        ariaLabel: "Original repository (doocs/advanced-java)",
      },
      {
        icon: "github",
        link: "https://github.com/cuongdng/advanced-java",
        ariaLabel: "English fork (cuongdng/advanced-java)",
      },
    ],
  },
  head: [
    ["link", { rel: "icon", type: "image/png", href: "/favicon-32x32.png" }],
    ...(gaId
      ? ([
          [
            "script",
            {
              async: "",
              src: `https://www.googletagmanager.com/gtag/js?id=${gaId}`,
            },
          ],
          [
            "script",
            {},
            `window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', '${gaId}');`,
          ],
        ] as HeadConfig[])
      : []),
  ],
  cleanUrls: true,
  ...(siteUrl ? { sitemap: { hostname: siteUrl } } : {}),
  vite: {
    build: {
      // Local search index (~860 kB) is lazy-loaded; size is expected for this doc set.
      chunkSizeWarningLimit: 1000,
    },
  },
});
