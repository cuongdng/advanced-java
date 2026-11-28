# Overview of Migrating to Microservices

Migrating a monolithic application to a microservices architecture is a form of application modernization—a process similar to what developers have been doing for generations. In fact, when migrating, we can reuse several battle-tested ideas.

One key strategy: **do not** attempt a Big Bang rewrite (the only time a full rewrite makes sense is when you are building a brand-new, greenfield microservices application from scratch). Rewriting everything from the ground up sounds appealing, but in practice it is fraught with risk and often ends in failure. As Martin Fowler put it:

> "the only thing a Big Bang rewrite guarantees is a Big Bang!"

Instead, you should adopt an incremental migration strategy: gradually build new microservices and integrate them with the legacy monolith. Over time, the proportion of the monolith in the overall architecture shrinks until it either disappears entirely or becomes small enough to function as just another microservice. This strategy is a bit like servicing a car while driving down the highway at 70 mph—challenging, yes, but far less risky than a full rewrite.

Martin Fowler calls this modernization strategy a **Strangler Application**, named after the strangler vine (also known as a strangler fig) found in rainforests. A strangler vine wraps itself around a host tree to climb toward the forest canopy; over time, the host tree dies, leaving behind a tree-shaped lattice of vines. Similarly, you develop new microservices around the legacy application until the legacy application gradually fades out of the picture.

Let's look at the specific actionable strategies.

## Strategy 1 — Stop Digging

The Law of Holes states: when you find yourself in a hole, stop digging. When a monolith has become unmanageable, this is the best advice you can follow. In other words, stop letting the monolith grow any larger: when developing new features, do not add new code to the legacy monolith. Instead, implement new features as standalone microservices, as shown below:

![1](../../micro-services/images/Law-of-Holes.png)

Besides the new service and the legacy application, there are two additional components. The first is a **request router**, which handles incoming HTTP requests—much like the API Gateway mentioned earlier. The router dispatches requests for new features to the newly developed service while forwarding legacy requests to the monolithic application.

The second is **glue code**, which integrates the microservice with the monolith. A microservice can rarely exist in complete isolation and frequently needs access to the monolith's data. The glue code—which may reside in the monolith, in the microservice, or in both—handles data integration, allowing the microservice to read from and write to the monolith's data.

There are three ways a microservice can access the monolith's data:

- Invoke remote APIs exposed by the monolith
- Directly access the monolith's database
- Maintain its own copy of data synchronized from the monolith

Glue code is also known as an **Anti-Corruption Layer (ACL)**, because it protects the microservice's clean, brand-new domain model from being polluted by the legacy monolith's domain model. The glue code translates between the two models. The term *anti-corruption layer* first appeared in Eric Evans's essential book *Domain-Driven Design* and was later distilled into a dedicated whitepaper. Building an anti-corruption layer might seem non-trivial, but it is essential for keeping your new services out of the monolithic mud.

Implementing new features as lightweight microservices brings many benefits: for example, it prevents the monolith from becoming even more unmanageable. The microservices themselves can be developed, deployed, and scaled independently, giving developers a markedly better day-to-day experience.

However, this approach does not fix any of the monolith's own internal problems. To tackle the monolith itself, you have to go deeper and make changes inside it. Let's look at the strategies for doing that.

## Strategy 2 — Split Frontend and Backend

One strategy for reducing a monolith's complexity is to separate the presentation layer from the business logic and data access layers. A typical enterprise application consists of at least three distinct layers:

1. **Presentation layer** — Handles HTTP requests and either responds to REST API calls or serves an HTML-based graphical interface. In an application with a rich user interface, the presentation layer often accounts for a substantial portion of the codebase.

2. **Business logic layer** — The core of the application that executes business rules.

3. **Data access layer** — Interacts with infrastructure components such as databases and message brokers.

There is typically a clean boundary between the presentation layer and the business/data access layers. The business layer exposes a coarse-grained API composed of facades encapsulating business logic elements. This API provides a natural seam for splitting the monolith into two smaller applications: one containing the presentation layer, and the other containing the business and data access logic. After splitting, the presentation application invokes the business logic application remotely. The diagram below illustrates the architecture before and after migration:

![2](../../micro-services/images/Before-and-after-migration.png)

Splitting a monolith this way delivers two main benefits. First, it allows the two parts of the application to be developed, deployed, and scaled independently—in particular, enabling frontend developers to iterate quickly on the UI and run A/B tests. Second, it exposes remote APIs that can also be consumed by new microservices.

However, this strategy is only a partial solution. It is very likely that one or both resulting applications will still be too large to manage easily. To eliminate the remaining monolith, you need a third strategy.

## Strategy 3 — Extract Services

The third migration strategy is to extract existing modules out of the monolith and turn them into standalone microservices. Each time you extract a module into a microservice, the monolith becomes a little simpler; once you have converted enough modules, the monolith ceases to be a problem—either disappearing completely or shrinking down into a single manageable service.

### Prioritizing Which Modules to Convert into Microservices

A massive, complex monolith consists of dozens or even hundreds of modules, each a potential candidate for extraction. Deciding which module to extract first is usually a challenge. It is generally best to start with a module that is relatively easy to extract—this lets developers build up hands-on experience that pays huge dividends in subsequent extraction work.

Converting a module into a microservice is time-consuming, so it helps to prioritize based on the expected return. You usually get the biggest payoff by starting with modules that change frequently. Once a module is converted into a microservice, it can be developed and deployed independently, accelerating development velocity.

Extracting resource-intensive modules is another strong prioritization criterion. For example, extracting an in-memory database module into a microservice is very useful because you can deploy it on hosts with large amounts of RAM. Similarly, extracting a compute-heavy algorithmic module lets you deploy it on CPU-rich hosts. Converting resource-heavy modules into microservices makes the overall application much easier to scale.

Looking for existing coarse-grained boundaries is also helpful when deciding what to extract, as it makes migration much simpler and cleaner. For instance, a module that only communicates with the rest of the application asynchronously via messages already has a clear boundary and can be converted into a microservice quite easily.

### How to Extract a Module

The first step in extracting a module is to define a coarse-grained interface between the module and the monolith. Because the monolith often needs data from the microservice and vice versa, this frequently takes the form of a bidirectional API. Developing such an API is challenging because you have to strike the right balance between complex dependencies and overly fine-grained interface patterns—especially in a business logic layer built with the Domain Model pattern. You will often need to refactor code to untangle those dependencies.

Once the coarse-grained interface is in place, you convert the module into a standalone service. To do this, you write code that enables the monolith and the microservice to exchange information via the API using an inter-process communication (IPC) mechanism. The diagram below compares the architecture before and after migration:

![3](../../micro-services/images/30103116_ZCcM.png)

In this example, module `Z`—which uses module `Y` and whose components are used by module `X`—is the candidate for extraction. The first step of migration is to define a pair of coarse-grained APIs: an inbound interface used by module `X` to invoke module `Z`, and an outbound interface used by module `Z` to invoke module `Y`.

The second step of migration is to turn the module into an independent service. Both the inbound and outbound interfaces are implemented using IPC-based code, and module `Z` is typically integrated into a microservices infrastructure framework to handle cross-cutting concerns during cutover, such as service discovery.

Once the module is extracted, you can develop, deploy, and scale it as an independent service decoupled from the monolith and other services. You can even rewrite the service from scratch; in that case, the API code integrating the service with the monolith acts as an anti-corruption layer that translates between the two domain models. Every service you extract brings you one step closer to a microservices architecture. Over time, the monolith shrinks and simplifies, and your team gains the freedom to add more independent microservices.

Modernizing an existing application into a microservices architecture should not be done through a ground-up rewrite, but rather through incremental migration. Three strategies are worth considering: implementing new features as microservices, separating the presentation layer from the business and data access layers, and extracting existing modules into microservices. Over time, as the number of microservices grows, your development team's agility and productivity will increase dramatically.
