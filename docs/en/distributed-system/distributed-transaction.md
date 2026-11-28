# Distributed Transaction Principles

## Interview Questions

Are you familiar with distributed transactions? How does your team solve distributed transaction problems?

## What the Interviewer Is Looking For

Whenever you mention building distributed systems, distributed transactions are guaranteed to come up. If you know nothing about distributed transactions, you're in trouble—at minimum you need to know what approaches exist, how each works, and what their pros and cons are.

Today, distributed systems are interview table stakes, which means **distributed transactions** are table stakes too. You obviously need transactions in business systems; in a distributed system, that means distributed transactions. Even if you haven't built all of them yourself, you must understand the main patterns and their pitfalls—like network partitions in TCC or consistency/performance issues in XA.

## Deep Dive

There are 6 main approaches to implementing distributed transactions:

-   XA (Two-Phase Commit)
-   TCC (Try-Confirm-Cancel)
-   Saga
-   Local Message Table
-   Reliable Message Eventual Consistency
-   Best-Effort Notification

### Two-Phase Commit (2PC) / XA

The XA approach uses Two-Phase Commit (2PC). There is a **Transaction Manager** coordinating transactions across multiple databases (**Resource Managers**). In Phase 1, the Transaction Manager asks each database: "Are you ready to commit?" If every database replies OK, Phase 2 commits the transaction across all databases; if *any* database responds NOT OK, the Transaction Manager rolls back across all of them.

This approach works best within a monolithic application spanning multiple databases, and because it leans heavily on database-level locking to coordinate complex transactions, performance is terrible—definitely unsuitable for high-concurrency workloads. If you want to try it out, `Spring + JTA` sets it up easily; just look up any quick demo.

In practice, we rarely use XA. Generally, having a **single service reach across multiple databases** violates microservices boundaries. Let's be clear: in modern microservices, a large system is split into dozens or hundreds of services, and the standard architectural rule is that **each service may only access its own dedicated database**.

Direct cross-database connections to another service's DB are strictly forbidden—they break microservice encapsulation. If hundreds of services start poking directly into each other's databases, everything turns into unmanageable spaghetti: other teams corrupt your schema or data, or write-lock your database down.

If you need to modify data owned by another service, you *must* go through **that service's API**—never access another service's database directly.

![distributed-transacion-XA](../../distributed-system/images/distributed-transaction-XA.png)

### TCC

TCC stands for `Try`, `Confirm`, and `Cancel`:

-   **Try phase**: Checks resources across participating services and **locks or reserves** the required capacity/funds.
-   **Confirm phase**: Executes the **actual business operation** across all services using the reserved resources.
-   **Cancel phase**: If any service's business logic fails, **compensating rollback** executes to undo/release every previously reserved/succeeded action.

Honestly, very few teams use TCC, and we only use it sparingly—because **transaction rollback relies entirely on hand-written rollback and compensation code**. That produces huge, ugly compensation logic that's painful to maintain.

Where do we actually use TCC? In **money-sensitive** scenarios—**payments**, **trading**, and financial ledger operations—where we strictly guarantee that a distributed transaction either succeeds completely or rolls back completely, ensuring zero discrepancies in funds.

It also works best when each participating operation executes quickly.

Still, avoid TCC unless you truly need it—hand-writing rollback and compensation paths for every branch is brutal to maintain.

![distributed-transacion-TCC](../../distributed-system/images/distributed-transaction-TCC.png)

### Saga

While core financial systems may choose TCC for strong consistency and high concurrency under short locks, many upper-layer business systems opt for compensating transactions. The Saga pattern was introduced over 30 years ago and has gained widespread attention in recent years alongside microservices, becoming an industry-recognized solution for long-running distributed transactions.

#### Core Principle

Each participant in a business workflow commits its own local transaction; if any participant fails, compensating transactions are executed in reverse order for all previously completed participants. As shown below, the left side illustrates the normal forward flow; when an error occurs at `T3`, the right side triggers the compensation flow, executing compensating actions `C3`, `C2`, and `C1` in reverse to undo the changes made by `T3`, `T2`, and `T1`.

![distributed-transacion-TCC](../../distributed-system/images/distributed-transaction-saga.png)

#### When to Use It

For short-lived, high-concurrency workflows requiring strong consistency—like core financial ledgers—TCC is preferred. In other scenarios, strong consistency isn't needed and **eventual consistency** suffices.

Take systems sitting above the financial core (channel layer, product layer, integration layer): they typically only require eventual consistency, involve many long-running steps, and may even call third-party/external company APIs. Using TCC here would be prohibitively expensive—and you can't force external partners to implement `Try/Confirm/Cancel` endpoints. Plus, long workflows mean long transaction boundaries and prolonged resource locks, tanking concurrency.

So Saga fits scenarios where:

-   Business workflows are long-lived and involve many steps;
-   Participants include external companies or legacy systems that cannot expose the three TCC interfaces.

#### Pros

-   Commits local transactions in one phase—lock-free and high-performance;
-   Participants can execute asynchronously for high throughput;
-   Compensation actions are relatively intuitive to implement (e.g., an inverse update).

#### Cons

-   Does not guarantee transaction isolation (dirty reads/writes between concurrent Sagas are possible unless mitigated at the application level).

### Local Message Table

The Local Message Table pattern was popularized by eBay.

Here's roughly how it works:

1. Within a single local database transaction, System A performs its business update *and* inserts a message row into its local message table;
2. System A then publishes that message to the MQ;
3. When System B receives the message, within a single local transaction it inserts a record into its own local message/dedup table and performs its business operation. If the message was already processed, the insert hits a unique constraint and rolls back, **guaranteeing idempotency (no duplicate processing)**;
4. Once System B succeeds, it updates its local message status and notifies/updates System A's message table status;
5. If System B fails, the message status isn't marked done. System A runs a scheduled job scanning its local message table for unprocessed messages and republishes them to the MQ for System B to retry;
6. This guarantees **eventual consistency**: even if System B fails temporarily, System A keeps retrying until System B succeeds.

The biggest drawback of this approach is **heavy reliance on database message tables to manage transaction state**—how do you scale that under high concurrency? For that reason, it's rarely used in high-throughput systems.

![distributed-transaction-local-message-table](../../distributed-system/images/distributed-transaction-local-message-table.png)

### Reliable Message Eventual Consistency

This skips the local message table altogether and lets the **MQ broker itself handle transactional messaging**—for example, Alibaba's RocketMQ supports transactional messages natively.

Here's the flow:

1. System A first sends a `prepared` (half) message to the MQ. If sending the `prepared` message fails, System A aborts immediately without executing its local transaction;
2. If the `prepared` message succeeds, System A executes its local transaction. On success, it tells the MQ to commit/confirm the message; on failure, it tells the MQ to roll back/discard the message;
3. Once confirmed, the MQ delivers the message to System B, which executes its local transaction;
4. The MQ **periodically polls** System A's callback endpoint for any unresolved `prepared` messages, asking: "Did the local transaction succeed or fail—should I commit or roll back?" System A checks its database to see whether the local transaction committed or rolled back and replies accordingly. This handles the edge case where the local transaction succeeded, but the confirmation message to the MQ was lost;
5. What if System B's local transaction fails? Retry automatically until it succeeds! If it still cannot succeed after retries, either trigger compensating rollbacks for critical financial workflows (e.g., System B rolls back locally and notifies System A to compensate), or fire an alert for manual intervention and reconciliation;
6. This pattern works very well in practice and is widely adopted across Chinese internet companies—either directly via RocketMQ's built-in transaction support, or by wrapping similar logic on top of ActiveMQ/RabbitMQ.

![distributed-transaction-reliable-message](../../distributed-system/images/distributed-transaction-reliable-message.png)

### Best-Effort Notification

Here is how Best-Effort Notification works:

1. After System A completes its local transaction, it sends a message to the MQ;
2. A dedicated **Best-Effort Notification service** consumes from the MQ, persists a log in a database (or buffers it in an in-memory queue), and invokes System B's API;
3. If System B succeeds, we're done. If System B fails, the notification service retries calling System B on a decaying schedule up to `N` attempts—and if it still fails after `N` tries, it gives up (often logging/alerting for reconciliation).

### How Does Your Company Handle Distributed Transactions?

If an interviewer asks you directly, you can say: for ultra-strict financial scenarios, we use **TCC** to guarantee strong consistency; for other distributed workflows, we use **RocketMQ-based Reliable Message Eventual Consistency**.

Pick a strict money-movement scenario where errors are unacceptable and explain how you used TCC; for regular distributed workflows—say, inserting an order and updating inventory in the Inventory service, which isn't as sensitive as cash balances—explain how you used Reliable Message Eventual Consistency.

Quick heads-up: versions prior to RocketMQ 3.2.6 followed the exact callback API described above, while newer versions updated the transaction listener API—we won't go into the API diff details here.

Of course, if you want hands-on practice, you can build your own reliable-message distributed transaction implementation using RocketMQ.
