# Event-Driven Data Management for Microservices

## 1.1 Microservices and the Distributed Data Management Problem

Monolithic applications typically have a single relational database, which gives the application the benefit of ACID transactions—providing several critical operational guarantees:

1. **Atomicity** – Any change is all-or-nothing.
2. **Consistency** – The database state is always consistent.
3. **Isolation** – Even when transactions execute concurrently, they behave as if executed serially.
4. **Durability** – Once a transaction is committed, it cannot be rolled back.

Thanks to these properties, application logic can be kept simple: begin a transaction, modify (insert, delete, update) multiple rows, and commit the transaction.

Another major advantage of using a relational database is SQL—a powerful, declarative, set-oriented query language. Developers can easily write queries that join data across multiple tables; the RDBMS query optimizer determines the optimal execution plan without requiring you to worry about low-level details like how the data is physically accessed. Moreover, because all of the application's data resides in a single database, querying it is straightforward.

In a microservices architecture, however, data access becomes much more complex because data is private to each microservice and can only be accessed through its API. Encapsulating data access this way keeps microservices loosely coupled and independent of one another. If multiple services accessed the same database directly, schema changes would require coordinating updates across all those services.

Even further, different microservices often use different databases. Applications generate all kinds of data, and a relational database is not always the best fit. In some scenarios, a NoSQL database offers a more convenient data model, better performance, and higher scalability. For example, an application that indexes and searches text might use a search engine like Elasticsearch, while an application handling social graph data might use a graph database like Neo4j. Consequently, microservices-based applications commonly combine SQL and NoSQL databases—an approach known as **polyglot persistence**.

A partitioned, polyglot-persistent data architecture brings many benefits, including loose coupling between services and improved performance and scalability. However, it also introduces significant distributed data management challenges.

The first challenge is how to implement a business transaction that spans multiple services while maintaining data consistency. Consider an online B2B store: the Customer service maintains customer information including credit limits, while the Order service manages orders and must verify that a new order does not exceed the customer's credit limit. In a monolithic application, the Order service could simply use an ACID transaction to check available credit and create the order.

By contrast, in a microservices architecture, the Order and Customer tables are private to their respective services, as shown below:

![service table](../../micro-services/images/Private-table-of-the-corresponding-service.png)

The Order service cannot access the Customer table directly; it can only go through the API exposed by the Customer service. The Order service *could* use distributed transactions—specifically the well-known Two-Phase Commit (2PC). However, 2PC is generally not a viable option in modern applications. According to the CAP theorem, you must choose between availability and ACID consistency, and availability is usually the better choice. Furthermore, many modern technologies—including most NoSQL databases—do not support 2PC at all. Maintaining data consistency across services and databases is a fundamental requirement, so we need an alternative approach.

The second challenge is how to query data that spans multiple services. For example, suppose the application needs to display a customer along with their orders. If the Order service provides an API to fetch orders by customer, the application can perform an application-level join—fetching customer info from the Customer service and the customer's orders from the Order service. But what if the Order service only supports querying orders by primary key (perhaps because it uses a NoSQL database that only supports key-based lookups)? In that case, there is no straightforward way to retrieve the required data.

## 1.2 Event-Driven Architecture

For many applications, the solution is to use an **event-driven architecture**. In this architecture, a microservice publishes an event whenever something notable happens—such as updating a business entity. When other microservices subscribed to those events receive them, they can update their own business entities, which may in turn trigger additional events.

Events can be used to implement business transactions that span multiple services. A transaction typically consists of a series of steps, each performed by a microservice that updates a business entity and publishes an event that triggers the next step. The diagrams below show how an event-driven approach checks credit availability when creating an order, with microservices exchanging events via a Message Broker:

1. The Order service creates an `Order` in the `NEW` state and publishes an `"Order Created Event"`.

![Order-Created-Event](../../micro-services/images/Order-Created-Event.png)

2. The Customer service consumes the `Order Created Event`, reserves credit for the order, and publishes a `"Credit Reserved Event"`.

![Credit-Reserved-Event](../../micro-services/images/Credit-Reserved-Event.png)

3. The Order service consumes the `Credit Reserved Event` and changes the order's state to `OPEN`.

![Status-is-OPEN](../../micro-services/images/Status-is-OPEN.png)

More complex scenarios can introduce additional steps, such as reserving inventory at the same time as checking customer credit.

Provided that (a) each service atomically updates its database and publishes an event, and (b) the message broker guarantees at-least-once delivery, you can implement business transactions across multiple services (even though these are not ACID transactions). This model provides weaker guarantees—namely **eventual consistency**. This transaction model is often referred to as the **BASE model**.

You can also use events to maintain materialized views that pre-join data owned by different microservices. A service responsible for maintaining the view subscribes to the relevant events and updates the view accordingly. For example, a Customer Order View Updater service (maintaining a Customer Order View) subscribes to events published by both the Customer service and the Order service.

![pre-join](../../micro-services/images/pre-join.png)

When the Customer Order View Updater receives a Customer or Order event, it updates the Customer Order View dataset. You can implement the Customer Order View using a document database (such as MongoDB), storing one document per customer. A Customer Order View Query service then handles queries for a customer and their recent orders by reading from this view dataset.

Event-driven architecture has both pros and cons. On the plus side, it enables transactions that span multiple services with eventual consistency and lets applications maintain materialized views. On the minus side, the programming model is more complex than ACID transactions: you must implement compensating transactions to recover from application-level failures—for example, canceling the order if the credit check fails. In addition, the application must cope with inconsistent data, because intermediate changes from in-flight transactions are visible and reads from a materialized view may lag behind recent updates. Another drawback is that subscribers must detect and ignore duplicate events.

## 1.3 Achieving Atomicity

Event-driven architectures also face the problem of atomically updating the database and publishing an event. For example, the Order service must insert a row into the `ORDER` table and publish an `Order Created` event; both operations must happen atomically. If the service crashes after updating the database but before publishing the event, the system ends up in an inconsistent state. The standard way to guarantee atomicity is a distributed transaction spanning both the database and the message broker—but as noted earlier under the CAP theorem, that is not what we want.

### 1.3.1 Publishing Events Using Local Transactions

One way to achieve atomicity is for the event-publishing application to use a multi-step process involving only local transactions. The trick is an `EVENT` table that acts as a message outbox inside the same database storing the business entities. The application begins a (local) database transaction, updates the business entity state, inserts an event into the `EVENT` table, and commits the transaction. A separate application process or thread polls the `EVENT` table, publishes the events to the message broker, and marks them as published in a local transaction, as shown below:

![multi-step process](../../micro-services/images/multi-step-process.png)

The Order service inserts a row into the `ORDER` table and inserts an `Order Created` event into the `EVENT` table. The event-publishing thread or process queries the `EVENT` table for unpublished events, publishes them, and updates the `EVENT` table to mark those events as published.

This approach has both pros and cons. The benefit is that it guarantees event publication without relying on 2PC, and the application publishes business-level events rather than having to infer what happened from low-level changes. The drawback is that it is potentially error-prone because developers must remember to publish events. It can also be challenging for applications using certain NoSQL databases due to their limited transaction and query capabilities.

While this approach uses local transactions to update state and publish events without 2PC, let's look at another way to achieve atomicity by simply updating state.

### 1.3.2 Mining the Database Transaction Log

Another way to achieve atomicity without 2PC is to have a thread or process publish events by mining the database's transaction or commit log. The application updates the database, which records the changes in the database transaction log; a transaction log miner process or thread reads those log entries and publishes them as events to the message broker, as shown below:

![No-2PC-required](../../micro-services/images/No-2PC-required.png)

An example of this approach is LinkedIn's Databus project, which mines Oracle transaction logs and publishes events based on changes. LinkedIn uses Databus to keep various derived stores in sync with the system of record.

Another example is the streams mechanism in AWS DynamoDB, a managed NoSQL database. A DynamoDB stream is a time-ordered sequence of item-level changes (creates, updates, and deletes) made to a table over the past 24 hours; applications can read those changes from the stream and publish them as events.

Transaction log mining also comes with trade-offs. On the upside, it guarantees an event is published for every update without relying on 2PC, and it simplifies application code by decoupling event publishing from business logic. The main downside is that transaction log formats vary across databases—and even across different versions of the same database—and it can be difficult to reconstruct high-level business events from low-level transaction log updates.

Transaction log mining lets applications update the database directly without 2PC. Next, let's look at a radically different approach that avoids updates altogether and relies solely on events.

### 1.3.3 Using Event Sourcing

**Event sourcing** achieves atomicity without 2PC and guarantees consistency of business entities by taking a fundamentally different, event-centric approach. Instead of storing the current state of a business entity, the application persists a sequence of state-changing events. The application reconstructs an entity's current state by replaying its events. Whenever a business entity changes, a new event is appended to the event list. Because saving an event is a single operation, it is inherently atomic.

To see how event sourcing works, consider an `Order` entity as an example. In the traditional approach, each order maps to a row in the `ORDER` table and related rows in, say, `ORDER_LINE_ITEM`. With event sourcing, the Order service persists an order as a sequence of state-changing events—Created, Approved, Shipped, Canceled—where each event contains enough data to reconstruct the order's state.

![Event-sourcing](../../micro-services/images/Event-sourcing.png)

Events are persisted long-term in an event store, which exposes APIs to append and retrieve an entity's events. Similar to the message broker described earlier, the event store also provides APIs to subscribe to events and delivers them to all interested subscribers. The event store serves as the backbone of an event-driven microservices architecture.

Event sourcing offers several major advantages: it solves the key problem in event-driven architectures by guaranteeing that events are reliably published whenever state changes, thereby addressing data consistency across microservices. In addition, because it persists events rather than domain objects, it avoids the object-relational impedance mismatch problem.

It also provides a 100% reliable audit log of all changes to business entities, making it possible to reconstruct an entity's state at any point in time. Furthermore, event sourcing enables business logic to be structured as loosely coupled business entities that communicate by exchanging events—which makes migrating from a monolith to a microservices architecture considerably easier.

Event sourcing also has notable drawbacks: it uses a different and less familiar programming model, so there is a learning curve. Because an event store only natively supports looking up business entities by primary key, you must use **Command Query Responsibility Segregation (CQRS)** to implement queries—meaning applications must handle eventually consistent data.

## 1.4 Summary

In a microservices architecture, each microservice owns its own private dataset, and different services may use different SQL or NoSQL databases. While this database architecture brings strong advantages, it also introduces distributed data management challenges: first, how to maintain consistency for business transactions spanning multiple services; and second, how to query consistent data across multiple services.

The best solution is to adopt an event-driven architecture. One key challenge there is how to atomically update state and publish events, which can be solved using several patterns—including treating the database outbox table as a message queue, transaction log mining, and event sourcing.
