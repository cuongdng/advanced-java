# Microservices Technology Stack

## Technology Stack

### Microservice Development

Purpose: Rapidly build services.

- Spring
- Spring MVC
- Spring Boot

[Spring](https://spring.io/) is currently an indispensable framework for Java web developers, and Spring Boot—which dramatically simplifies Spring configuration—is the mainstream development framework in the industry today.

### Microservice Registration & Discovery

Purpose: Discover services, register services, and centrally manage service instances.

#### Eureka

- **Eureka Server**: Provides the service registry; each service node registers itself with Eureka Server upon startup.
- **Eureka Client**: Simplifies interaction with Eureka Server.
- **Spring Cloud Netflix**: [GitHub](https://github.com/spring-cloud/spring-cloud-netflix), [Documentation](https://cloud.spring.io/spring-cloud-netflix/reference/html/)

#### Zookeeper

> ZooKeeper is a centralized service for maintaining configuration information, naming, providing distributed synchronization, and providing group services.

[Zookeeper](https://github.com/apache/zookeeper) is a centralized service for maintaining configuration information, naming, distributed synchronization, and group services.

#### Difference Between Zookeeper and Eureka

Zookeeper guarantees **CP**, whereas Eureka guarantees **AP**:

- **C**: Data Consistency
- **A**: Service Availability
- **P**: Partition Tolerance (tolerance to network partition failures). In any distributed system, at most two of these three guarantees can be satisfied simultaneously.

### Microservice Configuration Management

Purpose: Centrally manage configuration across one or more services.

#### [Disconf](https://github.com/knightliao/disconf)

Distributed Configuration Management Platform — a general-purpose component/platform focused on configuration management for distributed systems, providing unified configuration management services as a complete ZooKeeper-based distributed configuration solution.

#### [SpringCloudConfig](https://github.com/spring-cloud/spring-cloud-config)

#### [Apollo](https://github.com/ctripcorp/apollo)

Apollo is an open-source distributed configuration center developed by Ctrip's framework team. It can centrally manage configurations across different environments and clusters, push configuration updates to applications in real time, and provides standardized permissions and governance workflows for microservices configuration management.

### Authentication & Authorization

Purpose: Enforce system security rules and policies so that users can access—and only access—the exact resources they are authorized for.

#### [Spring Security](https://spring.io/projects/spring-security)

#### [Apache Shiro](http://shiro.apache.org/)

> Apache Shiro™ is a powerful and easy-to-use Java security framework that performs authentication, authorization, cryptography, and session management. With Shiro’s easy-to-understand API, you can quickly and easily secure any application – from the smallest mobile applications to the largest web and enterprise applications.

### Batch Processing

Purpose: Process large volumes of similar data or jobs in batches.

#### [Spring Batch](https://spring.io/projects/spring-batch)

### Scheduled Tasks

> Purpose: Execute jobs on a schedule.

#### [Quartz](http://www.quartz-scheduler.org/)

### Microservice Invocation (Protocols)

> Communication protocols

#### REST

- Exchange data by sending REST requests over HTTP/HTTPS.

#### RPC

- Remote Procedure Call
- A protocol that allows a program to request a service from another program on a remote computer over a network without having to understand the underlying network details. RPC does not depend on a specific transport protocol—TCP, UDP, etc. can all be used.

#### [gRPC](https://www.grpc.io/)

> A high-performance, open-source universal RPC framework

An RPC framework provides a mechanism enabling applications to communicate following a client/server model, allowing the client to invoke interfaces exposed by the server just like calling local functions.

#### RMI

- Remote Method Invocation
- Pure Java remote invocation

### Service Interface Invocation

> Purpose: Communication between multiple services

#### [Feign (HTTP)](https://github.com/OpenFeign/feign)

Spring Cloud Netflix microservices are exposed as HTTP endpoints, so you can call them using Apache HttpClient or Spring's `RestTemplate`. Feign is an even more convenient HTTP client that lets you invoke remote endpoints as if calling local methods inside your own project.

### Circuit Breaking

> Purpose: Prevent requests from continuing once traffic or failure rates exceed a certain threshold.

#### [Hystrix](https://github.com/Netflix/Hystrix)

> Hystrix is a latency and fault tolerance library designed to isolate points of access to remote systems, services and 3rd party libraries, stop cascading failure and enable resilience in complex distributed systems where failure is inevitable.

#### [Sentinel](https://github.com/alibaba/Sentinel)

> A lightweight powerful flow control component enabling reliability and monitoring for microservices. (A lightweight Java library for flow control, circuit breaking, and service degradation.)

### Service Load Balancing

> Purpose: Reduce pressure on individual servers and increase overall throughput.

#### [Ribbon](https://github.com/Netflix/ribbon)

> Spring Cloud Ribbon is a client-side load-balancing tool based on HTTP and TCP, implemented on top of Netflix Ribbon.

#### [Nginx](https://github.com/nginx/nginx)

Nginx (engine x) is a high-performance HTTP and reverse proxy web server, which also provides IMAP/POP3/SMTP proxy services.

#### Difference Between Nginx and Ribbon

Nginx is **server-side** load balancing, while Ribbon is **client-side** load balancing. Nginx sits in front of application servers like Tomcat, whereas Ribbon operates on inter-service calls (RPC/HTTP) between microservices.

### Message Queues

> Purpose: Decouple business logic and process data asynchronously.

#### [Kafka](http://kafka.apache.org/)

#### [RabbitMQ](https://www.rabbitmq.com/)

#### [RocketMQ](http://rocketmq.apache.org/)

#### [ActiveMQ](http://activemq.apache.org/)

### Log Collection (ELK)

> Purpose: Aggregate logs from all services for log analysis, user profiling, etc.

#### [Elasticsearch](https://github.com/elastic/elasticsearch)

#### [Logstash](https://github.com/elastic/logstash)

#### [Kibana](https://github.com/elastic/kibana)

### API Gateway

> Purpose: Intercept and process external requests before routing them to the actual backend services.

#### [Zuul](https://github.com/Netflix/zuul)

> Zuul is a gateway service that provides dynamic routing, monitoring, resiliency, security, and more.

### Service Monitoring

> Purpose: Display the runtime health and status of each service (CPU, memory, request volume, etc.) in visual or non-visual form.

#### [Zabbix](https://github.com/jjmartres/Zabbix)

#### [Nagios](https://www.nagios.org/)

#### [Metrics](https://metrics.dropwizard.io)

### Distributed Tracing

> Purpose: Clarify the call chains and dependencies between services.

#### [Zipkin](https://github.com/openzipkin/zipkin)

#### [Brave](https://github.com/openzipkin/brave)

### Data Storage

> Purpose: Persist data.

#### Relational Databases

##### [MySQL](https://www.mysql.com/)

##### [Oracle](https://www.oracle.com/index.html)

##### [MSSQL](https://docs.microsoft.com/en-us/sql/?view=sql-server-ver15)

##### [PostgreSQL](https://www.postgresql.org/)

#### Non-Relational Databases

##### [MongoDB](https://www.mongodb.com/)

##### [Elasticsearch](https://github.com/elastic/elasticsearch)

### Caching

> Purpose: Store fast-access data.

#### [Redis](https://redis.io/)

### Database and Table Sharding

> Purpose: Database and table sharding solutions.

#### [ShardingSphere](http://shardingsphere.apache.org/)

#### [Mycat](http://www.mycat.io/)

### Service Deployment

> Purpose: Rapidly deploy, release, and continuously integrate projects.

#### [Docker](http://www.docker.com/)

#### [Jenkins](https://jenkins.io/)

#### [Kubernetes (K8s)](https://kubernetes.io/)

#### [Mesos](http://mesos.apache.org/)
