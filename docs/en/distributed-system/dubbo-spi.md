# Dubbo's SPI Mechanism

## Interview Questions

What is Dubbo's SPI philosophy?

## What the Interviewer Is Looking For

The interviewer keeps turning up the heat. Once the basics are out of the way and they know you understand Dubbo's fundamentals, they'll throw a slightly trickier question: SPI. First, what is SPI? Second, how is Dubbo's SPI implemented?

Basically, they're gauging how deeply you understand Dubbo's internals.

## Deep Dive

### What Is SPI?

SPI stands for **Service Provider Interface**. Put simply: suppose you have an interface with 3 different implementation classes. At runtime, how does the system decide which implementation class to use for that interface? That's where SPI comes in—it looks at **explicit configuration** or **default configuration**, **locates the matching implementation class**, loads it, and instantiates it for use.

For example:

Suppose you have an interface `A`, with implementations `A1`, `A2`, and `A3`. By configuring `Interface A = Implementation A2`, at runtime the system reads your config and instantiates `A2` to serve requests.

Where is SPI typically used? **Plugin and extension scenarios**. Say you're building an open-source framework for others to use, and you want users to be able to drop in their own plugins to customize or extend behavior—SPI is made for that.

### Java's Built-In SPI in Action

Everyone uses Java's classic SPI pattern all the time—think JDBC.

Java defines a standard set of JDBC interfaces, but Java itself doesn't ship implementations for specific databases.

At runtime, which JDBC implementations does your application actually use? It depends on **the database you configure**: for MySQL, you drop `mysql-jdbc-connector.jar` onto the classpath; for Oracle, you drop `oracle-jdbc-connector.jar` onto the classpath.

When your application calls the JDBC interfaces, Java loads and uses the implementation provided inside whichever driver JAR you included.

### Dubbo's SPI Philosophy

Dubbo also embraces SPI, except instead of using the JDK's built-in `ServiceLoader`, Dubbo implements its own enhanced SPI mechanism.

```java
Protocol protocol = ExtensionLoader.getExtensionLoader(Protocol.class).getAdaptiveExtension();
```

For the `Protocol` interface, Dubbo determines at runtime which `Protocol` implementation to instantiate and use.

It looks up your configured `Protocol`, loads that implementation class into the JVM, instantiates it, and uses it.

That line above appears all over Dubbo's codebase: for most core components, Dubbo keeps one interface and multiple implementations, dynamically resolving the right implementation at runtime from configuration (or falling back to a default if nothing is configured).

```java
@SPI("dubbo")
public interface Protocol {

    int getDefaultPort();

    @Adaptive
    <T> Exporter<T> export(Invoker<T> invoker) throws RpcException;

    @Adaptive
    <T> Invoker<T> refer(Class<T> type, URL url) throws RpcException;

    void destroy();

}
```

Inside Dubbo's own JAR, in `/META-INF/dubbo/internal/com.alibaba.dubbo.rpc.Protocol` (note: `/META_INF/...` in older examples, standard path is `META-INF/dubbo/internal/...`):

```xml
dubbo=com.alibaba.dubbo.rpc.protocol.dubbo.DubboProtocol
http=com.alibaba.dubbo.rpc.protocol.http.HttpProtocol
hessian=com.alibaba.dubbo.rpc.protocol.hessian.HessianProtocol
```

Now you can see how Dubbo's SPI works by default. `@SPI("dubbo")` on `Protocol` tells Dubbo to load implementations via SPI using `"dubbo"` as the default key. The config file is named after the fully qualified interface name, and looking up the key `dubbo` resolves to the default implementation class: `com.alibaba.dubbo.rpc.protocol.dubbo.DubboProtocol`.

If you want to swap out the default implementation dynamically at runtime, you use `@Adaptive`. Notice that two methods on `Protocol` are annotated with `@Adaptive`—meaning Dubbo generates a proxy implementation for those two methods.

What does that mean?

Because those two methods carry `@Adaptive`, Dubbo generates an adaptive proxy class for `Protocol` at runtime. Inside those two proxy methods, the generated code inspects the `protocol` parameter in the `URL` at runtime to extract the key—defaulting to `dubbo`, or using whatever key you specified—and delegates to the corresponding implementation instance.

### How to Extend Dubbo Components Yourself

Let's walk through how to plug in your own Dubbo component.

Create a project that builds into a JAR. Inside `src/main/resources`, create a `META-INF/services` (or `META-INF/dubbo`) directory containing a file named `com.alibaba.dubbo.rpc.Protocol`, with a line like `my=com.bingo.MyProtocol`. Publish that JAR to your Nexus repository.

Then, in your `dubbo provider` project, add a dependency on your custom JAR and configure it in your Spring XML:

```xml
<dubbo:protocol name="my" port="20000" />
```

When the provider starts up, it reads `my=com.bingo.MyProtocol` from your JAR and loads your custom `MyProtocol` implementation. That's the basic pattern—you can swap out a huge number of Dubbo's internal components simply by dropping in your own JAR and adding a line of configuration.

![dubbo-spi](../../distributed-system/images/dubbo-spi.png)

Dubbo exposes tons of extension points like this. Whenever you want to extend something, just package a JAR, have your consumer or provider project depend on it, place a file named after the target interface in the designated directory inside your JAR with `key=ImplementationClass`, and reference that key in the corresponding component config (like `<dubbo:protocol>`) to plug in your own implementation.
