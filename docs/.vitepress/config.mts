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
  lang: "en-US",
  title: "advanced-java",
  description: "Complete Guide to Advanced Knowledge for Java Engineers",
  ignoreDeadLinks: true,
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
          { text: "Home", link: "/" },
          { text: "High Concurrency", link: "/high-concurrency/mq-interview.md" },
          {
            text: "Distributed Systems",
            link: "/distributed-system/distributed-system-interview.md",
          },
          {
            text: "High Availability",
            link: "/high-availability/hystrix-introduction.md",
          },
          {
            text: "Microservices",
            link: "/micro-services/microservices-introduction.md",
          },
          { text: "Big Data", link: "/big-data/find-common-urls.md" },
          { text: "Original Repo", link: "https://github.com/doocs/advanced-java" },
        ],
        sidebar: [
          {
            text: "High-Concurrency Architecture",
            collapsed: true,
            items: [
              {
                text: "Message Queue",
                link: "/high-concurrency/mq-interview.md",
                collapsed: true,
                items: [
                  {
                    text: "Why Use a Message Queue?",
                    link: "/high-concurrency/why-mq.md",
                  },
                  {
                    text: "Ensuring High Availability of Message Queues",
                    link: "/high-concurrency/how-to-ensure-high-availability-of-message-queues.md",
                  },
                  {
                    text: "Preventing Duplicate Message Consumption",
                    link: "/high-concurrency/how-to-ensure-that-messages-are-not-repeatedly-consumed.md",
                  },
                  {
                    text: "Ensuring Reliable Message Delivery",
                    link: "/high-concurrency/how-to-ensure-the-reliable-transmission-of-messages.md",
                  },
                  {
                    text: "Ensuring Message Ordering",
                    link: "/high-concurrency/how-to-ensure-the-order-of-messages.md",
                  },
                  {
                    text: "Message Queue Latency & Expiration Issues",
                    link: "/high-concurrency/mq-time-delay-and-expired-failure.md",
                  },
                  {
                    text: "Designing a Message Queue",
                    link: "/high-concurrency/mq-design.md",
                  },
                ],
              },
              {
                text: "Search Engine",
                collapsed: true,
                link: "/high-concurrency/es-introduction.md",
                items: [
                  {
                    text: "ES Distributed Architecture Principles",
                    link: "/high-concurrency/es-architecture.md",
                  },
                  {
                    text: "How ES Writes & Queries Data",
                    link: "/high-concurrency/es-write-query-search.md",
                  },
                  {
                    text: "Optimizing ES Query Performance",
                    link: "/high-concurrency/es-optimizing-query-performance.md",
                  },
                  {
                    text: "ES Production Cluster Architecture",
                    link: "/high-concurrency/es-production-cluster.md",
                  },
                ],
              },
              {
                text: "Cache",
                collapsed: true,
                items: [
                  {
                    text: "How Caching Is Used",
                    link: "/high-concurrency/why-cache.md",
                  },
                  {
                    text: "Redis vs. Memcached",
                    link: "/high-concurrency/redis-single-thread-model.md",
                  },
                  {
                    text: "Redis Data Types & Use Cases",
                    link: "/high-concurrency/redis-data-types.md",
                  },
                  {
                    text: "Redis Expiration Policies & LRU",
                    link: "/high-concurrency/redis-expiration-policies-and-lru.md",
                  },
                  {
                    text: "Redis High Concurrency & High Availability",
                    link: "/high-concurrency/how-to-ensure-high-concurrency-and-high-availability-of-redis.md",
                  },
                  {
                    text: "Redis Master-Slave Architecture",
                    link: "/high-concurrency/redis-master-slave.md",
                  },
                  {
                    text: "Redis Persistence Mechanisms",
                    link: "/high-concurrency/redis-persistence.md",
                  },
                  {
                    text: "Redis Sentinel High Availability",
                    link: "/high-concurrency/redis-sentinel.md",
                  },
                  {
                    text: "Redis Cluster Mode Principles",
                    link: "/high-concurrency/redis-cluster.md",
                  },
                  {
                    text: "Cache Avalanche, Penetration & Breakdown",
                    link: "/high-concurrency/redis-caching-avalanche-and-caching-penetration.md",
                  },
                  {
                    text: "Cache-Database Dual-Write Consistency",
                    link: "/high-concurrency/redis-consistence.md",
                  },
                  {
                    text: "Redis Concurrent Contention & CAS",
                    link: "/high-concurrency/redis-cas.md",
                  },
                  {
                    text: "Redis Production Deployment",
                    link: "/high-concurrency/redis-production-environment.md",
                  },
                  {
                    text: "Redis Rehash Process",
                    link: "/high-concurrency/redis-rehash.md",
                  },
                ],
              },
              {
                text: "Database & Table Sharding",
                collapsed: true,
                items: [
                  {
                    text: "Why Shard Databases & Tables?",
                    link: "/high-concurrency/database-shard.md",
                  },
                  {
                    text: "Smooth Migration to Sharding",
                    link: "/high-concurrency/database-shard-method.md",
                  },
                  {
                    text: "Dynamic Sharding Scale-Out & Scale-In",
                    link: "/high-concurrency/database-shard-dynamic-expand.md",
                  },
                  {
                    text: "Global Primary Key ID Generation",
                    link: "/high-concurrency/database-shard-global-id-generate.md",
                  },
                ],
              },
              {
                text: "Read-Write Separation",
                items: [
                  {
                    text: "Implementing MySQL Read-Write Separation",
                    link: "/high-concurrency/mysql-read-write-separation.md",
                  },
                ],
              },
              {
                text: "High-Concurrency Systems",
                items: [
                  {
                    text: "Designing a High-Concurrency System",
                    link: "/high-concurrency/high-concurrency-design.md",
                  },
                ],
              },
              {
                text: "Rate Limiting",
                items: [
                  {
                    text: "Rate Limiting Implementations",
                    link: "/high-concurrency/how-to-limit-current.md",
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
                link: "/distributed-system/distributed-system-interview.md",
              },
              {
                text: "System Splitting",
                items: [
                  {
                    text: "Why Split a System?",
                    link: "/distributed-system/why-dubbo.md",
                  },
                ],
              },
              {
                text: "Distributed Service Framework",
                collapsed: true,
                items: [
                  {
                    text: "How Dubbo Works",
                    link: "/distributed-system/dubbo-operating-principle.md",
                  },
                  {
                    text: "Dubbo Serialization Protocols",
                    link: "/distributed-system/dubbo-serialization-protocol.md",
                  },
                  {
                    text: "Dubbo Load Balancing & Fault Tolerance",
                    link: "/distributed-system/dubbo-load-balancing.md",
                  },
                  {
                    text: "Dubbo's SPI Design Philosophy",
                    link: "/distributed-system/dubbo-spi.md",
                  },
                  {
                    text: "Service Governance Solutions",
                    link: "/distributed-system/dubbo-service-management.md",
                  },
                  {
                    text: "Interface Idempotency Design",
                    link: "/distributed-system/distributed-system-idempotency.md",
                  },
                  {
                    text: "Request Ordering Design",
                    link: "/distributed-system/distributed-system-request-sequence.md",
                  },
                  {
                    text: "Designing a Dubbo-Like RPC Framework",
                    link: "/distributed-system/dubbo-rpc-design.md",
                  },
                  {
                    text: "What Is the 'P' in the CAP Theorem?",
                    link: "/distributed-system/distributed-system-cap.md",
                  },
                ],
              },
              {
                text: "Distributed Locks",
                collapsed: true,
                items: [
                  {
                    text: "Zookeeper Use Cases",
                    link: "/distributed-system/zookeeper-application-scenarios.md",
                  },
                  {
                    text: "Redis vs. Zookeeper Distributed Locks",
                    link: "/distributed-system/distributed-lock-redis-vs-zookeeper.md",
                  },
                ],
              },
              {
                text: "Distributed Transactions",
                items: [
                  {
                    text: "Distributed Transaction Principles",
                    link: "/distributed-system/distributed-transaction.md",
                  },
                ],
              },
              {
                text: "Distributed Sessions",
                items: [
                  {
                    text: "Implementing Distributed Sessions",
                    link: "/distributed-system/distributed-session.md",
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
                    link: "/high-availability/hystrix-introduction.md",
                  },
                  {
                    text: "Detail Page Architecture Design",
                    link: "/high-availability/e-commerce-website-detail-page-architecture.md",
                  },
                  {
                    text: "Thread Pool Isolation",
                    link: "/high-availability/hystrix-thread-pool-isolation.md",
                  },
                  {
                    text: "Semaphore Isolation",
                    link: "/high-availability/hystrix-semphore-isolation.md",
                  },
                  {
                    text: "Fine-Grained Isolation Strategies",
                    link: "/high-availability/hystrix-execution-isolation.md",
                  },
                  {
                    text: "Execution Internals",
                    link: "/high-availability/hystrix-process.md",
                  },
                  {
                    text: "Request Cache",
                    link: "/high-availability/hystrix-request-cache.md",
                  },
                  {
                    text: "Local Cache Fallback",
                    link: "/high-availability/hystrix-fallback.md",
                  },
                  {
                    text: "Circuit Breaker Principles",
                    link: "/high-availability/hystrix-circuit-breaker.md",
                  },
                  {
                    text: "Thread Pool Isolation & Rate Limiting",
                    link: "/high-availability/hystrix-thread-pool-current-limiting.md",
                  },
                  {
                    text: "Timeout Protection Mechanism",
                    link: "/high-availability/hystrix-timeout.md",
                  },
                ],
              },
              {
                text: "Circuit Breaking & Degradation",
                items: [
                  {
                    text: "Sentinel vs. Hystrix",
                    link: "/high-availability/sentinel-vs-hystrix.md",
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
                    link: "/micro-services/microservices-introduction.md",
                  },
                  {
                    text: "From Monolith to Microservices",
                    link: "/micro-services/migrating-from-a-monolithic-architecture-to-a-microservices-architecture.md",
                  },
                  {
                    text: "Event-Driven Data Management",
                    link: "/micro-services/event-driven-data-management-for-microservices.md",
                  },
                  {
                    text: "Choosing a Deployment Strategy",
                    link: "/micro-services/choose-microservice-deployment-strategy.md",
                  },
                  {
                    text: "Advantages & Disadvantages of Microservices",
                    link: "/micro-services/advantages-and-disadvantages-of-microservice.md",
                  },
                ],
              },
              {
                text: "Spring Cloud Architecture",
                collapsed: true,
                items: [
                  {
                    text: "Inter-Microservice Communication",
                    link: "/micro-services/what's-microservice-how-to-communicate.md",
                  },
                  {
                    text: "Microservices Tech Stack",
                    link: "/micro-services/micro-services-technology-stack.md",
                  },
                  {
                    text: "Microservices Governance Strategies",
                    link: "/micro-services/micro-service-governance.md",
                  },
                  {
                    text: "Eureka Service Registration & Discovery",
                    link: "/micro-services/how-eureka-enable-service-discovery-and-service-registration.md",
                  },
                ],
              },
            ],
          },
          {
            text: "Massive Data Processing",
            collapsed: true,
            items: [
              { text: "Find Identical URLs", link: "/big-data/find-common-urls.md" },
              { text: "Find High-Frequency Words", link: "/big-data/find-top-100-words.md" },
              { text: "Find Top Visited IP", link: "/big-data/find-top-1-ip.md" },
              {
                text: "Find Non-Repeating Integers",
                link: "/big-data/find-no-repeat-number.md",
              },
              {
                text: "Check If a Number Exists",
                link: "/big-data/find-a-number-if-exists.md",
              },
              {
                text: "Find Hottest Query Strings",
                link: "/big-data/find-hotest-query-string.md",
              },
              {
                text: "Count Distinct Phone Numbers",
                link: "/big-data/count-different-phone-numbers.md",
              },
              {
                text: "Find the Median",
                link: "/big-data/find-mid-value-in-500-millions.md",
              },
              {
                text: "Sort Query Strings by Frequency",
                link: "/big-data/sort-the-query-strings-by-counts.md",
              },
              {
                text: "Find Top 500 Numbers",
                link: "/big-data/find-rank-top-500-numbers.md",
              },
              {
                text: "Top-K Problem Patterns",
                link: "/big-data/topk-problems-and-solutions.md",
              },
            ],
          },
        ],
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
