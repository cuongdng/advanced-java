# How to Implement Distributed Sessions

## Interview Questions

How do you implement distributed sessions in a clustered deployment?

## What the Interviewer Is Looking For

The interviewer has already grilled you on Dubbo—once you know Dubbo, you can split a monolith into a distributed system. And right behind splitting into a distributed system comes a whole wave of classic challenges: the biggest ones are **distributed transactions**, **API idempotency**, **distributed locks**, and finally **distributed sessions**.

Of course, distributed systems bring far more headaches than just these—there are tons of them with high complexity—but these are the core ones interviewers almost always hit.

## Deep Dive

What is a Session? Your browser stores a cookie that persists for a period of time, and every request sent to the server includes a special `jsessionid` cookie. Using that ID, the server maintains a corresponding Session object in memory where it can store user state.

Normally, as long as you haven't closed your browser and the cookie is still there, your Session stays alive; once the cookie is gone, the Session is gone. Classic uses include shopping carts and authenticated login state.

No need to belabor that—any Java developer already knows how HTTP Sessions work.

In a single-server monolith, storing Sessions in local server memory works fine. But in a distributed system with dozens of service instances behind a load balancer, **where do you store Session state**?

There are plenty of ways to handle this, and here are the most common ones in practice:

### Go Completely Stateless (No Server-Side Session)

Store user identity in a **JWT Token**, and fetch any additional user/application state from a database or cache as needed. That way, it doesn't matter which backend server handles any given request.

### Tomcat + Redis

This is actually quite convenient: your application code stays unchanged, using Tomcat's standard `HttpSession` API, and you plug in `Tomcat RedisSessionManager` so every Tomcat instance stores Session data in Redis instead of local heap memory.

Configure it in Tomcat's `context.xml`:

```xml
<Valve className="com.orangefunction.tomcat.redissessions.RedisSessionHandlerValve" />

<Manager className="com.orangefunction.tomcat.redissessions.RedisSessionManager"
         host="{redis.host}"
         port="{redis.port}"
         database="{redis.dbnum}"
         maxInactiveInterval="60"/>
```

Just point it at your Redis `host` and `port`, and you're good to go.

```xml
<Valve className="com.orangefunction.tomcat.redissessions.RedisSessionHandlerValve" />
<Manager className="com.orangefunction.tomcat.redissessions.RedisSessionManager"
	 sentinelMaster="mymaster"
	 sentinels="<sentinel1-ip>:26379,<sentinel2-ip>:26379,<sentinel3-ip>:26379"
	 maxInactiveInterval="60"/>
```

You can also point it at a Redis Sentinel cluster as shown above for high-availability Session storage.

### Spring Session + Redis

The second approach couples tightly to Tomcat. If you decide to migrate your web container to Jetty, are you really going to reconfigure everything from scratch for Jetty?

While Tomcat + Redis is easy to drop in, it **heavily depends on the web container**, making your app painful to port to another servlet container—or to modern stacks like Spring Boot and Spring Cloud.

That's why the cleanest Java-native choice today is **Spring Session**—part of the Spring ecosystem that already powers most Java microservices (Spring Cloud, Spring Boot, etc.).

Add the dependencies in `pom.xml`:

```xml
<dependency>
  <groupId>org.springframework.session</groupId>
  <artifactId>spring-session-data-redis</artifactId>
  <version>1.2.1.RELEASE</version>
</dependency>
<dependency>
  <groupId>redis.clients</groupId>
  <artifactId>jedis</artifactId>
  <version>2.8.1</version>
</dependency>
```

Configure it in your Spring XML:

```xml
<bean id="redisHttpSessionConfiguration"
     class="org.springframework.session.data.redis.config.annotation.web.http.RedisHttpSessionConfiguration">
    <property name="maxInactiveIntervalInSeconds" value="600"/>
</bean>

<bean id="jedisPoolConfig" class="redis.clients.jedis.JedisPoolConfig">
    <property name="maxTotal" value="100" />
    <property name="maxIdle" value="10" />
</bean>

<bean id="jedisConnectionFactory"
      class="org.springframework.data.redis.connection.jedis.JedisConnectionFactory" destroy-method="destroy">
    <property name="hostName" value="${redis_hostname}"/>
    <property name="port" value="${redis_port}"/>
    <property name="password" value="${redis_pwd}" />
    <property name="timeout" value="3000"/>
    <property name="usePool" value="true"/>
    <property name="poolConfig" ref="jedisPoolConfig"/>
</bean>
```

Register the filter in `web.xml`:

```xml
<filter>
    <filter-name>springSessionRepositoryFilter</filter-name>
    <filter-class>org.springframework.web.filter.DelegatingFilterProxy</filter-class>
</filter>
<filter-mapping>
    <filter-name>springSessionRepositoryFilter</filter-name>
    <url-pattern>/*</url-pattern>
</filter-mapping>
```

Example controller code:

```java
@RestController
@RequestMapping("/test")
public class TestController {

    @RequestMapping("/putIntoSession")
    public String putIntoSession(HttpServletRequest request, String username) {
        request.getSession().setAttribute("name",  "leo");
        return "ok";
    }

    @RequestMapping("/getFromSession")
    public String getFromSession(HttpServletRequest request, Model model){
        String name = request.getSession().getAttribute("name");
        return name;
    }
}
```

That's all it takes: Spring Session is configured to back Sessions with Redis, and `springSessionRepositoryFilter` intercepts incoming requests to wrap `HttpServletRequest` so all `getSession()` operations transparently read from and write to Redis. Meanwhile, your application code keeps using the standard `HttpSession` API.

There are many ways to implement distributed sessions, and these are just the most common ones: Tomcat + Redis was popular early on despite coupling tightly to Tomcat, while in recent years Spring Session (or stateless JWTs) has become the standard approach.
