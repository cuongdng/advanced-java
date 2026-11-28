# Service Governance Based on Dubbo

## Interview Questions

How do you implement service governance, service degradation (fallback), failure retries, and timeout retries using Dubbo?

## What the Interviewer Is Looking For

**Service governance**: When an interviewer asks this, they're testing whether you actually think in terms of service governance—because anyone who's built a complex microservices system inevitably runs into it.

**Service degradation (fallback)**: This is a mandatory topic for complex distributed systems. Services call one another back and forth; if one downstream service goes down and you don't degrade gracefully, are you just going to let the whole system crash in a domino effect? That would be a disaster.

**Failure retries**: Network calls fly back and forth constantly in a distributed system. If a call fails once due to a transient network blip, shouldn't it retry?

**Timeout retries**: Same deal—if the network is momentarily sluggish and a request times out, how do you configure and handle retries?

## Deep Dive

### Service Governance

#### 1. Automatic Call-Chain Generation

In a large distributed system—or in modern microservices parlance, **a distributed system composed of a massive number of services**—how do these services call one another? What does the call graph look like? Honestly, after a while nobody can keep it all in their head, because there are simply too many services—hundreds or even thousands.

So in a Dubbo-based distributed system, you need to automatically log calls between services and automatically **generate the service dependency graph and call chains**, visualizing them as a diagram so engineers can actually see what's going on.

![dubbo-service-invoke-road](../../distributed-system/images/dubbo-service-invoke-road.png)

#### 2. Service Traffic & Latency Statistics

You need to automatically track **call volume and latency across interfaces and services**, at two levels:

-   **Interface level**: How many times each endpoint of each service is called per day, along with its TP50 / TP90 / TP99 latency percentiles.
-   **End-to-end call-chain level**: Starting from the ingress gateway, a single request may traverse dozens of downstream services before completing. You need daily call volume and end-to-end TP50 / TP90 / TP99 latency across the entire chain.

Once you have those metrics in place, you can pinpoint exactly where system bottlenecks are and plan scaling and optimizations accordingly.

#### 3. Other Governance Practices

-   Service layering (to prevent circular dependencies)
-   Call-chain failure monitoring and alerting
-   Service authentication and authorization
-   Per-service availability monitoring (API success rate—how many nines? 99.99%, 99.9%, 99%?)

### Service Degradation (Fallback)

Suppose Service A calls Service B, and Service B crashes. Service A retries a few times and it still fails—so it degrades immediately, executes fallback logic, and returns a graceful response to the user.

For example, say we have an interface `HelloService` and its concrete implementation `HelloServiceImpl`:

```java
public interface HelloService {
   void sayHello();
}

public class HelloServiceImpl implements HelloService {
    public void sayHello() {
        System.out.println("hello world......");
    }
}
```

```xml
<?xml version="1.0" encoding="UTF-8"?>
<beans xmlns="http://www.springframework.org/schema/beans"
    xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:dubbo="http://code.alibabatech.com/schema/dubbo"
    xsi:schemaLocation="http://www.springframework.org/schema/beans        http://www.springframework.org/schema/beans/spring-beans.xsd        http://code.alibabatech.com/schema/dubbo        http://code.alibabatech.com/schema/dubbo/dubbo.xsd">

    <dubbo:application name="dubbo-provider" />
    <dubbo:registry address="zookeeper://127.0.0.1:2181" />
    <dubbo:protocol name="dubbo" port="20880" />
    <dubbo:service interface="com.zhss.service.HelloService" ref="helloServiceImpl" timeout="10000" />
    <bean id="helloServiceImpl" class="com.zhss.service.HelloServiceImpl" />

</beans>

<?xml version="1.0" encoding="UTF-8"?>
<beans xmlns="http://www.springframework.org/schema/beans"
    xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
    xmlns:dubbo="http://code.alibabatech.com/schema/dubbo"
    xsi:schemaLocation="http://www.springframework.org/schema/beans        http://www.springframework.org/schema/beans/spring-beans.xsd        http://code.alibabatech.com/schema/dubbo        http://code.alibabatech.com/schema/dubbo/dubbo.xsd">

    <dubbo:application name="dubbo-consumer"  />

    <dubbo:registry address="zookeeper://127.0.0.1:2181" />

    <dubbo:reference id="fooService" interface="com.test.service.FooService"  timeout="10000" check="false" mock="return null">
    </dubbo:reference>

</beans>

```

When an RPC call fails, setting `mock="return null"` returns `null` uniformly.

You can also set `mock="true"` and implement a Mock class in the same package as the interface, following the naming convention `<InterfaceName>Mock`. Inside that Mock class, you put your custom fallback logic:

```java
public class HelloServiceMock implements HelloService {
    public void sayHello() {
        // Fallback logic
    }
}
```

### Failure Retries and Timeout Retries

Failure retry means if a consumer's call to a provider fails—for example, throws an exception—or times out, the consumer can automatically retry. Here is how you configure it:

```xml
<dubbo:reference id="xxxx" interface="xx" check="true" async="false" retries="3" timeout="2000"/>
```

For example:

Suppose a downstream endpoint takes 5 seconds to respond. You can't just sit around waiting forever. With `timeout` configured to 2 seconds, if no response comes back within 2s, you bail out instead of hanging indefinitely.

In an interview, tie these settings back to concrete scenarios from your own company:

-   `timeout`: Typically set to something like `200ms` when your SLA dictates that calls shouldn't take longer than `200ms` to return.
-   `retries`: Usually enabled for read requests—say you're querying data, and if the first attempt fails with an error, Dubbo retries up to the configured count to try reading again.
