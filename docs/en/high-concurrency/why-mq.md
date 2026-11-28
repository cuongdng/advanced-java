# Why Use a Message Queue?

## Interview Questions

-   Why use a message queue?
-   What are the pros and cons of a message queue?
-   What are the differences between Kafka, ActiveMQ, RabbitMQ, and RocketMQ, and what scenarios is each suited for?

## What the Interviewer Is Looking For

The interviewer is mainly trying to find out three things:

-   **First**, do you actually know *why* your system uses a message queue?

    Plenty of candidates say their project uses Redis or MQ, yet they have no idea why they're using it. Bluntly put, they're using it just for the sake of using it, or someone else designed the architecture and they never once questioned it from start to finish.

    Someone who never asks "why" about their own architecture is someone who doesn't think on the job, and interviewers usually form a pretty poor impression of such candidates. They worry that if they hire you, you'll just blindly grind out ticket work without thinking for yourself.

-   **Second**, since you used a message queue, do you know both the benefits *and* the drawbacks of introducing it?

    If you haven't thought about this, and you blindly slap an MQ into a system, won't you just leave a giant mess behind for the company when something breaks later? If a candidate doesn't consider the downsides and risks of introducing a technology, hiring them is like hiring a landmine-planter—working for a year, leaving landmines everywhere, then jumping ship and leaving endless headaches for the team.

-   **Third**, since you used a particular MQ, did you actually do any evaluation beforehand?

    Don't just pick an MQ like Kafka on a whim or personal preference without ever researching what popular MQs exist in the industry and what each one's strengths and weaknesses are. No MQ is **universally better or worse**—it's all about choosing the right one for the scenario so you can **play to its strengths and avoid its weaknesses**.

    If a candidate who ignores technology selection joins the team and the tech lead asks them to design a system, they might pick tools without evaluating options, and the resulting choice could be a bad fit—once again leaving landmines behind.

## Deep Dive

### Why Use a Message Queue?

What they're really asking is: what are the use cases for a message queue, what specific scenario did your project have, and what problem did MQ solve in that scenario?

When an interviewer asks this, **the answer they want to hear** is: your company had a specific **business scenario** with a specific technical challenge that would have been painful without MQ, and introducing MQ brought concrete benefits.

Let's start with the common use cases for message queues. There are many, but the three core ones are: **decoupling**, **asynchrony**, and **peak shaving**.

#### Decoupling

Consider this scenario: System A sends data to Systems B, C, and D via direct API calls. What if System E now needs this data too? What if System D no longer needs it? The owner of System A is about to lose their mind...

![mq-1](../../high-concurrency/images/mq-1.png)

In this scenario, System A is tightly coupled to all kinds of other systems. System A produces a critical piece of data that many systems need it to deliver. System A constantly has to worry: what if B, C, D, or E goes down? Should I retry? Should I persist the message? Enough to make your hair turn gray!

With an MQ, System A produces a piece of data and sends it to the MQ; whichever system needs the data consumes it from the MQ on its own. If a new system needs the data, it simply starts consuming from the MQ; if a system no longer needs it, it just unsubscribes. That way, System A doesn't have to care who it's sending data to, doesn't have to maintain that integration code, and doesn't have to worry about whether downstream calls succeed, fail, or time out.

![mq-2](../../high-concurrency/images/mq-2.png)

**Summary**: Through an MQ using the Pub/Sub (publish-subscribe) model, System A is completely decoupled from the other systems.

**Interview tip**: Look at the systems you've worked on and check if you have a similar scenario—where one system or module calls multiple other systems or modules in a tangled, hard-to-maintain web. If those calls don't strictly need to be synchronous API calls and can be decoupled asynchronously with an MQ, think about how you could apply MQ there to decouple the architecture, and highlight that on your resume.

#### Asynchrony

Consider another scenario: System A receives a request and needs to write to its own local database, plus write to Systems B, C, and D. Its local DB write takes 3ms, while Systems B, C, and D take 300ms, 450ms, and 200ms respectively. The total latency is `3 + 300 + 450 + 200 = 953ms`—nearly 1 second! The user is thinking, "What is this garbage, why is it so painfully slow?!" Waiting around 1 second for a browser request is practically unacceptable.

![mq-3](../../high-concurrency/images/mq-3.png)

At most internet companies, user-facing actions are generally expected to finish within 200ms so the delay feels virtually imperceptible.

If **you use an MQ**, System A sends 3 messages in a row to the MQ, say taking 5ms total. From receiving the request to returning a response to the user, System A's total time is `3 + 5 = 8ms`. To the user, they click a button and get a response in 8ms—awesome! This site is so fast and responsive!

![mq-4](../../high-concurrency/images/mq-4.png)

#### Peak Shaving

Every day from 0:00 to 12:00, System A is calm and quiet, handling just 50 concurrent requests per second. Then every day from 12:00 to 13:00, concurrent requests suddenly spike to 5k+ per second. Since the system sits directly on MySQL, all those requests flood into MySQL—around 5k SQL queries per second.

A typical MySQL instance tops out around 2k requests per second. At 5k requests per second, MySQL could get crushed and die outright, crashing the whole system so nobody can use it.

Yet once the rush hour passes in the afternoon, traffic drops back to a trough—maybe 10k users browsing at the same time, generating only 50 requests per second, putting almost zero load on the system.

![mq-5](../../high-concurrency/images/mq-5.png)

If you use an MQ, those 5k requests per second are written into the MQ, while System A processes at most 2k requests per second (since MySQL can handle at most 2k per second). System A steadily pulls requests from the MQ at 2k per second—never exceeding its max throughput—so even during peak traffic, System A will never crash. Meanwhile, with 5k requests/sec entering the MQ and 2k/sec leaving, hundreds of thousands or even millions of requests build up in the MQ over that 1-hour midday peak.

![mq-6](../../high-concurrency/images/mq-6.png)

This temporary backlog during peak hours is completely fine, because once the peak passes, only 50 requests/sec enter the MQ while System A keeps draining it at 2k requests/sec. As soon as the spike ends, System A quickly clears out all the backlogged messages.

### Pros and Cons of a Message Queue

We already covered the pros above—**in the right scenarios, it brings huge benefits**: **decoupling**, **asynchrony**, and **peak shaving**.

Here are the cons:

-   **Reduced system availability**

    The more external dependencies a system introduces, the more ways it can go down. Previously, System A just called B, C, and D directly, and all four systems ran fine. Now you shove an MQ into the middle—what if the MQ goes down? If the MQ dies, the whole system collapses, and you're toast. To learn how to ensure high availability for a message queue, [click here](./how-to-ensure-high-availability-of-message-queues.md).

-   **Increased system complexity**

    By forcing an MQ into the architecture, how do you [ensure messages aren't consumed multiple times](./how-to-ensure-that-messages-are-not-repeatedly-consumed.md)? How do you [handle lost messages](./how-to-ensure-the-reliable-transmission-of-messages.md)? How do you guarantee message ordering? Total headache—a mountain of new problems to deal with.

-   **Consistency issues**

    System A finishes its part and immediately returns success, so everyone assumes the request succeeded. But what if Systems B and D wrote to their databases successfully while System C failed? Now your data is inconsistent!

    So a message queue actually introduces a very complex architecture. You get major benefits, sure, but you also have to build all kinds of extra technical solutions to mitigate the downsides. Once you've built all that, you'll realize: holy cow, system complexity just jumped by an order of magnitude—maybe 10x more complex. Still, when it truly counts, you've gotta use it.

### Pros and Cons of Kafka, ActiveMQ, RabbitMQ, and RocketMQ

| Feature | ActiveMQ | RabbitMQ | RocketMQ | Kafka |
| --- | --- | --- | --- | --- |
| Single-node throughput | Tens of thousands/sec, an order of magnitude lower than RocketMQ & Kafka | Same as ActiveMQ | Hundreds of thousands/sec; supports high throughput | Hundreds of thousands/sec; high throughput, typically paired with big data systems for real-time computation, log collection, etc. |
| Impact of topic count on throughput | | | Can scale to hundreds or thousands of topics with only minor throughput degradation—a major RocketMQ advantage, supporting many topics on the same hardware | Throughput drops sharply when topics go from dozens to hundreds; keep topic count moderate on the same hardware, or add more machines to support large topic counts |
| Latency | Millisecond-level | Microsecond-level—a hallmark of RabbitMQ, offering the lowest latency | Millisecond-level | Sub-millisecond to millisecond-level |
| Availability | High, achieved via master-slave architecture | Same as ActiveMQ | Very high; distributed architecture | Very high; distributed with multi-replica data—losing a few nodes won't lose data or cause downtime |
| Message reliability | Low probability of data loss | Virtually zero loss | Can achieve zero data loss with proper configuration tuning | Same as RocketMQ |
| Feature set | Extremely complete feature set in the MQ space | Built in Erlang; strong concurrency, excellent performance, very low latency | Fairly comprehensive MQ features, plus distributed and easy to scale | Relatively basic features; supports core MQ functionality and is widely used in big data real-time processing and log collection |

Putting all these comparisons together, here is my recommendation:

For typical business systems adopting an MQ, people used ActiveMQ early on, but nowadays it's rarely used—it hasn't been battle-tested at massive throughput and its community isn't very active, so skip it; I personally don't recommend it anymore.

Later, people turned to RabbitMQ. True, Erlang prevents most Java engineers from digging into its internals and truly owning it—meaning for many companies it's somewhat of a black box—but it is open-source, rock-solid, and backed by a very active community.

Today, more and more companies are adopting RocketMQ, which is genuinely great—built by Alibaba, after all—though there is some risk of the community cooling off (RocketMQ has been donated to [Apache](https://github.com/apache/rocketmq), though its GitHub activity isn't super high). If you have strong confidence in your company's engineering capabilities, RocketMQ is great; otherwise stick with RabbitMQ, which has a vibrant open-source community that isn't going anywhere.

So for **small-to-medium companies** with moderate engineering capacity and fewer extreme technical challenges, RabbitMQ is a solid choice. For **large companies** with strong infrastructure engineering teams, RocketMQ is an excellent choice.

And in the **big data space**—real-time stream processing, log collection, etc.—Kafka is the industry standard. You can't go wrong with it: the community is huge and thriving, and it's practically the de facto specification worldwide for that domain.
