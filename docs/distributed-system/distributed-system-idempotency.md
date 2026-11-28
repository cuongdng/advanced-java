# How to Design Idempotency for Distributed Service APIs

## Interview Questions

How do you design idempotency for distributed service APIs (e.g., preventing duplicate deductions)?

## What the Interviewer Is Looking For

Starting with this question, the interviewer is moving into **real-world production issues**.

How do you guarantee idempotency for an API in a distributed system? This is a practical production engineering problem you *must* account for whenever you build distributed systems. What does it mean in practice?

Picture this: you have a service exposing APIs for external callers, deployed across 5 machines, and one of those APIs is a **payment endpoint**. On the frontend, a user somehow **accidentally submits two payment requests** for the same order. Those two requests get routed to two different instances of your service—and boom, the customer gets charged twice for a single order.

Or suppose the Order service calls the Payment service to process a payment, hits a **network timeout**, and triggers the retry mechanism we talked about earlier—bam, it retries the call! Now the Payment service receives the exact same payment request twice, and because of load balancing, the two requests land on different machines. Awkward...

So you *have* to know how to handle this; otherwise, any distributed system you build is a ticking time bomb.

## Deep Dive

This isn't a purely generic technical trick—there's no one-size-fits-all silver bullet. You have to guarantee idempotency **in alignment with your business logic**.

**Idempotency** means that if the exact same request is sent to an API multiple times, the API guarantees the outcome remains accurate—for instance, no duplicate charges, no duplicate rows inserted, and no counters incremented twice. That's idempotency.

Ensuring idempotency essentially boils down to three things:

-   Every request must carry a **unique identifier**. For example, an order payment request naturally includes `order_id`—a single order can be paid at most once, right?
-   After processing each request, you must **persist a record** indicating that this request has already been handled. A common pattern is storing a status in MySQL—such as inserting a payment transaction record for that order before executing the charge.
-   Every time a request arrives, **check whether it has already been processed**. For instance, if an order has already been paid, a payment transaction record already exists. When a duplicate request comes in and tries to insert the payment record first, the `order_id` already exists, the unique key constraint triggers an error, the insert fails, and you know not to charge the customer again.

In real production systems, tailor this to your domain—for example, using Redis or MySQL with `order_id` as the unique key. Only if inserting that payment record succeeds do you proceed with the actual payment deduction.

Specifically, require that paying an order must insert a payment transaction row with a `unique key` on `order_id`. Before executing the payment, insert the payment transaction row so `order_id` is claimed atomically. You can also write a marker into Redis like `set order_id payed`: when a duplicate request arrives later, check Redis for `order_id`—if the value is already `payed`, you know it's already been paid and skip charging again.
