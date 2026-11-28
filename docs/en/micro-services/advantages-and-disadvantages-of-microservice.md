# Advantages and Disadvantages of Microservices Architecture

## Developing a Monolithic Application

Suppose you are about to build a taxi-hailing application to compete with Uber and Hailo. After initial meetings and requirements analysis, you would probably start the new project manually or using a project generator based on Rails, Spring Boot, Play, or Maven. It has a modular hexagonal architecture, as shown below:

![monolithic-application-architecture-diagram](../../micro-services/images/monolithic-application-architecture-diagram.png)

At the core of the application is the business logic, implemented by modules defining services, domain objects, and events. Surrounding the core are adapters that interact with the outside world—including database access components, messaging components that produce and consume messages, and web modules that expose APIs or serve the UI.

Despite having a logically modular design, the application is ultimately packaged and deployed as a **monolith**. The exact packaging format depends on the language and framework: many Java applications are packaged as WAR files deployed on Tomcat or Jetty, while others are packaged as self-contained JARs; similarly, Rails and Node.js applications are packaged as a directory hierarchy.

This style of application development is very common because IDEs and other tools are built to excel at developing a single application. Such applications are also easy to debug and easy to test end-to-end by simply launching the app and running Selenium against the UI. Monolithic applications are also simple to deploy—you just copy the packaged application to a server—and easy to scale horizontally by running multiple copies behind a load balancer. In the early stages, this style works very well.

## Drawbacks of Monolithic Applications

Unfortunately, this simple approach has serious limitations. A small, simple application grows larger over time. In every sprint, the development team picks up new user stories and writes lots of new code. A few years later, that small, simple application has turned into a massive monster. For example, I recently spoke with a developer who was writing a tool just to analyze the dependencies among JAR files in their multi-million-line application. I'm pretty sure that codebase was the product of years of hard work by many developers turning it into a beast.

Once your application becomes a huge, complex monolith, your development team is in for a world of pain. Agile development and deployment grind to a halt, largely because the application is too complex for any single developer to fully understand. As a result, fixing bugs and implementing new features correctly becomes extremely difficult and time-consuming. Team morale suffers too: when code is hard to understand, it stops being modified cleanly, eventually degenerating into a giant, incomprehensible **big ball of mud**.

Monolithic applications also slow down development velocity. The larger the application, the longer it takes to start up. For instance, a recent survey showed startup times sometimes exceeding 12 minutes—and I've even heard of applications taking 40 minutes to start. If developers have to restart the application frequently, they end up spending much of their day waiting, severely hurting productivity.

Moreover, a huge, complex monolith makes continuous deployment difficult. Today, SaaS applications routinely deploy changes multiple times a day, which is very hard to pull off with a monolith. Because the impact of a change isn't well understood, teams are forced to rely heavily on manual testing, making continuous deployment even harder.

Monolithic applications are also difficult to scale when different modules have conflicting resource requirements. For example, one module might perform CPU-intensive work best suited to AWS EC2 Compute Optimized instances, while another might be an in-memory database module better suited to EC2 Memory Optimized instances. Because all modules are deployed together, you are forced to compromise on hardware selection.

Another issue with monoliths is reliability. Because all modules run inside the same process, a bug in any single module—such as a memory leak—can potentially crash the entire process. Since all instances of the application are identical, that single bug undermines the availability of the entire application.

Finally, monolithic applications make it very difficult to adopt new frameworks and languages. Suppose you have two million lines of code written in framework XYZ. Migrating to framework ABC—even if ABC is far better—would be prohibitively expensive in both time and cost. That creates an almost insurmountable barrier, locking you into the choices you made on day one.

To summarize: you start with a successful business-critical application, and eventually it mutates into a massive, unmaintainable monster. Outdated, low-productivity tech makes it hard to hire talented developers. The application can't scale cleanly, reliability suffers, and agile development and deployment become virtually impossible.

So how do you deal with this?

## Microservices Architecture — Tackling Complexity

Many companies—such as Amazon, eBay, and Netflix—have solved these problems by adopting the **microservices architecture** pattern. Instead of building a giant monolithic application, the idea is to decompose the application into a suite of small, interconnected services.

Each microservice typically implements a specific business capability, such as order management or customer management. Every microservice is a mini hexagonal application with its own business logic and adapters. Some microservices expose APIs consumed by other microservices and client applications, while others implement a Web UI. At runtime, each service instance is often a cloud VM or a Docker container.

For example, the system described earlier could be decomposed as follows:

![deal-with-complex things-1](../../micro-services/images/deal-with-complex-things-1.png)

Every functional area of the application is implemented as a microservice, and the web application itself is split into a set of simpler web apps (e.g., one for passengers and one for drivers). Splitting the UI like this makes it easier to deploy tailored experiences for different users, devices, and specialized use cases.

Each backend service exposes a REST API, and many services also consume APIs provided by other services. For example, Driver Management uses a Notification service to alert drivers of potential ride requests, and the UI service invokes other services to render web pages. Services can also communicate via asynchronous, message-based mechanisms. We will explore inter-service communication in detail in subsequent articles.

Some REST APIs are exposed to the mobile apps used by passengers and drivers. However, these clients do not call backend services directly; instead, traffic passes through an **API Gateway**. The API Gateway handles tasks such as load balancing, caching, access control, API metering, and monitoring, and can easily be implemented using NGINX. We'll cover API Gateways in a later article as well.

![deal-with-complex-things-2](../../micro-services/images/deal-with-complex-things-2.png)

In the diagram above, the microservices architecture corresponds to the **Y-axis** of the **Scale Cube**, a three-dimensional scalability model described in *The Art of Scalability*. The other two axes are the **X-axis**, which scales by running multiple identical copies of the application behind a load balancer, and the **Z-axis**, which scales by partitioning data and routing requests to the appropriate shard.

Applications can essentially scale along all three dimensions: the Y-axis decomposes the application into microservices; at runtime, the X-axis runs multiple instances of each service behind a load balancer to increase throughput; and some applications also use the Z-axis to partition services. The diagram below shows how the Trip Management service is deployed using Docker on AWS EC2:

![deal-with-complex-things-3](../../micro-services/images/deal-with-complex-things-3.png)

At runtime, the Trip Management service consists of multiple service instances, each running in a Docker container. For high availability, these containers run across multiple cloud VMs. Sitting in front of the service instances is a load balancer such as NGINX that distributes requests across instances and can also handle caching, access control, API statistics, and monitoring.

The microservices pattern also profoundly affects the relationship between applications and databases. **Unlike the traditional approach where multiple services share a single database, in a microservices architecture each service owns its own database.** This naturally impacts enterprise data modeling and means some data will be duplicated—but if you want the benefits of microservices, having a private database per service is mandatory because it enforces the loose coupling the architecture requires. The diagram below illustrates the database architecture for our sample application:

![deal-with-complex-things-4](../../micro-services/images/deal-with-complex-things-4.png)

Each service has its own database and can choose the database type best suited to its needs—an architecture known as **polyglot persistence**. For example, Driver Management (which needs to find which driver is closest to a passenger) must use a database that supports geospatial queries.

On the surface, microservices look a bit like SOA—both consist of multiple services. One way to view it, however, is that microservices is SOA *without* Web Services (`WS-*`) and an Enterprise Service Bus (ESB). Microservices applications favor simple, lightweight protocols like REST over `WS-*`, avoid ESBs and ESB-like middleware, and reject SOA concepts such as a canonical schema.

## Benefits of Microservices Architecture

The microservices pattern offers several major benefits. First, it **solves the problem of complexity** by decomposing a massive monolith into multiple manageable services. While total functionality stays the same, the application is broken into well-defined chunks, each with a clear boundary enforced by an RPC- or message-driven API. Microservices provide a level of modularity that is hard to sustain in a monolithic codebase, making individual services much easier to develop, understand, and maintain.

Second, it **allows each service to be developed independently by a dedicated team**. Developers are free to choose whatever technologies make sense for building the service and exposing its API. Of course, many companies impose sensible guardrails to avoid chaos, but this freedom means developers aren't stuck using obsolete tech chosen at the start of the project—they can adopt modern stacks. In fact, because individual services are relatively small, rewriting an existing service using newer technology is completely feasible.

Third, the microservices pattern **enables independent deployment of each service**. Developers no longer have to coordinate their deployments with other teams' changes. This dramatically speeds up deployment velocity: UI teams can run A/B tests and ship changes rapidly, making continuous deployment genuinely achievable.

Finally, microservices **allow each service to be scaled independently**. You can deploy just the right number of instances for each service's workload, and even match hardware to each service's resource profile—for example, deploying a CPU-intensive service on EC2 Compute Optimized instances and an in-memory database service on EC2 Memory Optimized instances.

## Drawbacks of Microservices Architecture

As Fred Brooks wrote over 30 years ago, *"there are no silver bullets."* Like any other technology, microservices come with drawbacks. One issue starts with the name itself: "microservice" emphasizes service size, and some developers advocate building tiny services of 10–100 lines of code. While smaller services are often preferable, remember that size is a means to an end, not the goal itself. The real goal of microservices is to effectively decompose the application to enable agile development and deployment.

Another major drawback is that a microservices application is a **distributed system**, which brings inherent complexity. Developers must choose and implement an inter-process communication mechanism—whether RPC or messaging—and write code to handle partial failures such as slow responses or unavailable services. None of this is impossible, of course, but it is noticeably more complex than making in-process method or function calls in a monolith.

Another challenge comes from the **partitioned database architecture**. Business transactions frequently need to update multiple business entities at the same time. In a monolith, this is easy because there is only one database. In a microservices application, you have to update different databases owned by different services. Distributed transactions are often not a good option—not only because of the CAP theorem, but also because today's highly scalable NoSQL databases and message brokers simply don't support them. Ultimately, you have to adopt an **eventual consistency** approach, which raises the bar for developers.

**Testing** a microservices-based application is also much harder. For example, testing the REST API of a Spring Boot monolithic web app is straightforward. By contrast, testing a similar service in a microservices architecture requires launching all the services it depends on (or at least spinning up stubs for them). Again, do not underestimate the complexity introduced by microservices.

Another challenge is **changes that span multiple services**. Suppose you are implementing a feature that requires modifying services A, B, and C, where A depends on B and B depends on C. In a monolith, you just change the relevant modules, integrate them, and deploy once. In a microservices architecture, you have to carefully coordinate rollouts across services—updating service C first, then B, and finally A. Fortunately, most changes affect only a single service, and coordinated multi-service changes are relatively rare.

**Deploying** a microservices application is also far more complex. A monolithic application only needs multiple servers behind a load balancer, with each instance configured to talk to infrastructure services like databases and message brokers. By contrast, a microservices application consists of a large number of services—for example, according to Adrian Cockcroft, Hailo had around 160 services and Netflix had around 600, each with multiple instances. That means vastly more moving parts to configure, deploy, scale, and monitor, plus you need a **service discovery** mechanism (covered in a later article) so services can locate the IP addresses and ports of the services they talk to. Traditional manual approaches simply cannot cope with this level of complexity, so successfully deploying microservices requires strong deployment discipline and a high degree of automation.

One way to automate this is to use a Platform as a Service (PaaS) such as Cloud Foundry, which gives developers a simple way to deploy and manage microservices while packaging away all the underlying infrastructure headaches—allowing systems and networking specialists to enforce best practices and policies inside the PaaS. Another option is to build your own lightweight PaaS foundation, typically starting with a cluster orchestrator such as Mesos or Kubernetes paired with Docker. Later in this series, we will also look at how software-based infrastructure like NGINX can easily provide caching, access control, API metering, and monitoring at the microservices edge.

## Summary

Building complex applications is genuinely hard. A monolithic architecture is a great fit for simple, lightweight applications—but if you use it to build a large, complex application, things get ugly fast. The microservices architectural pattern is well-suited for building complex applications, though it clearly brings its own set of drawbacks and challenges.
