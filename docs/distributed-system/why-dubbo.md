# Why Split a System?

## Interview Questions

Why split a system? How do you go about splitting a system? After splitting, can you get by without Dubbo?

## What the Interviewer Is Looking For

This question kicks off the distributed systems portion of the interview. Nowadays, distributed systems are practically table stakes—no company skips asking about them. If you don't know distributed systems, your resume won't even make it past screening; nobody will call you in for an interview.

Why is it like this? It comes down to how the entire tech industry has evolved.

Years ago—around early 2010, as I recall—very few people in the IT industry talked about distributed systems, let alone microservices. Of course, giants like BAT (Baidu, Alibaba, Tencent) already ran distributed architectures with massive numbers of services due to system complexity, though back then those microservices were mostly built on homegrown frameworks.

Truth be told, back in that era, everyone was focused on SSH2—small and mid-sized companies almost all played with Struts2, Spring, and Hibernate, and only slightly later moved on to the Spring MVC + Spring + MyBatis stack. That was the state of the industry at the time: Oracle was red-hot, Oracle DBAs were in huge demand, and Oracle performance tuning was every developer's trump card. Nobody even mentioned big data, while OCP and OCM certification bootcamps were booming.

But as time marched on, more and more companies began adopting distributed system architectures. One project had a pivotal influence on the entire industry: Alibaba's Dubbo. **To a certain extent, Alibaba really pushed the industry's engineering practices forward here.**

Precisely because of Alibaba's Dubbo, countless small and mid-sized companies were able to split their monoliths into separate services. Each engineer owned a service, there were no more code merge conflicts, services were autonomous, teams could pick whatever tech they wanted inside their own service, and when a release only touched one service, you just deployed that single service—no more coordinating everyone for massive end-to-end integration tests and releasing hundreds of thousands or even millions of lines of code at once.

Fast-forward to today, and it's great to see that distributed systems have become the standard interview baseline—every everyday developer is expected to understand them. That's real progress for the industry and for software engineers as a whole. And since distributed systems are now standard, interviewers are definitely going to test you on them—because most companies run distributed or microservice architectures today.

## Deep Dive

### Why Should We Split a System?

If you search online, you'll find super fragmented, overly complicated, nitpicky lists of reasons. Let me give you a much more visceral picture:

If you **don't split**—imagine a monolith with hundreds of thousands of lines of code maintained by 20 developers in a single codebase. It's an absolute tragedy. You're constantly hitting code conflicts while editing; resolving merge conflicts eats up tons of time; every time I change my code and you call into it, your code has to be re-tested too—total nightmare. Then every single release pushes hundreds of thousands of lines of code out together. Everyone has to sit there with their hearts in their throats preparing for launch, running endless checklists and troubleshooting weird edge cases for a massive deployment—both painful and exhausting. And if I want to upgrade to the latest Spring version? Nope, can't do it—it might break your code, so I don't dare touch core dependencies.

Suppose a system has 200,000 lines of code, and Developer A changes 1,000 lines. When release day comes, the entire 200,000-line monolith ships together. That means any part of those 200,000 lines could behave unexpectedly in production. All 20 developers have to sit nervously in front of their monitors after deployment, combing through logs to verify their own slice isn't broken.

Developer A checks the 10,000 lines they own, sees everything looks fine, and heads home. Unfortunately, while deploying, A accidentally tweaked a shared configuration on the production box—and suddenly the 20,000 lines owned by B and C start blowing up.

Dozens of people maintaining one giant monolith of hundreds of thousands of lines: every release takes weeks of prep—release -> deploy -> verify your own module.

**Once you split it**, the whole world clears up. That 200,000-line system gets broken into 20 services—roughly 10,000 to 20,000 lines each, each deployed on its own machine. 20 projects, 20 Git repositories, 20 developers—everyone maintains their own service with completely independent code that has nothing to do with anyone else's. Zero code conflicts—bliss. You only test your own code—bliss. You only deploy your own small service—bliss. You can upgrade your internal tech stack however you want as long as you keep your API contract unchanged—pure bliss.

So in one sentence: for mid-to-large projects with hundreds of thousands of lines of code and dozens of engineers, failing to split the system results in **abysmally low development efficiency** and endless headaches. Once split, everyone focuses on their own small piece and can move fast independently. Splitting into a distributed system dramatically boosts engineering velocity for complex systems and large teams.

At the same time, **a word of caution**: once you split a monolith into a distributed system, a whole flood of distributed-system problems comes rushing in right behind it. That's why all the remaining interview questions revolve around **the tough technical challenges introduced by distributed systems**.

### How Do You Split a System?

You could blow this question up into a huge theoretical lecture on Domain-Driven Design (DDD), or keep it practical. I don't want to feed you overly academic definitions that you can't naturally explain in an interview—let's keep it straightforward so you know how to answer clearly on the spot.

Splitting a system into distributed services—into a microservices architecture—takes **multiple iterations**. It's not like an architect waves a wand on day one, splits everything perfectly once, and nobody ever splits anything again.

Round 1: Suppose a team keeps growing. One service starts out at 10,000 lines maintained by 1 developer. As business logic grows more complex, that service balloons to 100,000 lines with 5 developers. Round 2: 1 service -> 5 services, 20,000 lines each, 1 developer owning each service.

With multiple developers per service vs. ideal ownership: say you have dozens of engineers, ideally 1 person owns 1 service (or 2–3 small ones). When a particular service's scope explodes and its codebase swells to 100,000 lines, the poor engineer owning it can't handle it alone anymore. So they split it into 5 services, hold the fort solo for a bit, then hire 2 new teammates and mentor them—now 3 people own 5 services (two of them handle 2 services each, one handles 1).

My personal rule of thumb: keep a single service around 10,000 lines of code—20,000 to 30,000 lines tops.

Most systems go through **multiple rounds of splitting**. In the first round, you separate major functional modules—for example, splitting an e-commerce monolith into an Order service, Product service, Procurement service, Warehouse service, User service, and so on.

Later on, each of those services becomes complex in its own right. For instance, the Procurement service might split into a Supplier Management service and a Purchase Order Management service; the Order service might split into a Shopping Cart service, a Pricing service, and an Order Management service.

Going too deep here can get endless, so this concrete example gives you the feel for it. **The core idea is: split Pragmatically in Round 1 based on current complexity, and split further as specific services outgrow their boundaries.** Just frame your answer around an example from the systems you've actually worked on.

### Can You Skip Dubbo After Splitting?

Of course you can. At worst, your services can just talk to each other over plain HTTP endpoints built with Spring MVC—what's stopping you? Nothing, except it creates real pain: maintaining raw HTTP calls across services gets expensive fast. You have to handle **timeout retries**, **load balancing**, and all sorts of messy operational concerns yourself. For example, if your Order service calls the Product service and the Product service runs on 5 machines, how do you distribute requests evenly across those 5 machines? That's load balancing. Sure, you *could* build all of that yourself, but it's miserable work.

Put plainly, Dubbo is an RPC framework: in your local code you just invoke a Java interface method, and Dubbo proxies that call over the network to a remote machine, automatically handling load balancing, dynamic detection of service instances coming online or going offline, timeout retries, and all that plumbing for you. So you don't have to reinvent the wheel—just use Dubbo.
