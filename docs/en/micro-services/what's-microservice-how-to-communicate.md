# What Is a Microservice? How Do Microservices Communicate Independently?

## What Is a Microservice?

- A microservices architecture is a distributed system that splits an application along business boundaries into distinct service units to overcome the performance and scalability limitations of monolithic systems.
- Microservices is an architectural style in which a large software application is composed of multiple service units. Each service unit can be deployed independently, and all service units are loosely coupled with one another.

> Origin of the microservices concept: [Microservices](https://martinfowler.com/articles/microservices.html)

## How Do Microservices Communicate Independently?

### Synchronous Communication

#### REST over HTTP

REST requests are the most commonly used communication mechanism in microservices, built on top of the HTTP/HTTPS protocol. Key characteristics of RESTful design include:

1. Every URI represents a resource.
2. Clients operate on server-side resources using four HTTP verbs: `GET` to retrieve a resource, `POST` to create a resource (or update one), `PUT` to update a resource, and `DELETE` to delete a resource.
3. Resources are manipulated through their representations.
4. Representations are typically JSON, XML, or HTML. (In the original text: XML or HTML.)
5. Client-server interactions are stateless between requests—every request from client to server must contain all the information necessary to understand the request.

For example, suppose a service provider exposes the following endpoint:

```java
@RestController
@RequestMapping("/communication")
public class RestControllerDemo {
    @GetMapping("/hello")
    public String s() {
        return "hello";
    }
}
```

Another service that needs to call this endpoint simply sends an HTTP request according to the API documentation and gets the response:

```java
@RestController
@RequestMapping("/demo")
public class RestDemo {
    @Autowired
    RestTemplate restTemplate;

    @GetMapping("/hello2")
    public String s2() {
        String forObject = restTemplate.getForObject("http://localhost:9013/communication/hello", String.class);
        return forObject;
    }
}
```

Through this mechanism, services can communicate cleanly with each other.

#### RPC over TCP

**RPC (Remote Procedure Call)** simply means one node invoking a service provided by another node. Its workflow looks like this:

1. The client executes the call statement and passes the arguments.
2. The local system is invoked to send a network message.
3. The message is transmitted to the remote host.
4. The server receives the message and extracts the arguments.
5. Based on the invocation request and arguments, the server executes the remote procedure (service).
6. Once execution finishes, the result is returned to the server stub/handler.
7. The server stub returns the result and invokes the remote host's network service to send it back.
8. The message is transmitted back to the local host.
9. The client stub receives the message from the local host's network service.
10. The client receives the return data from the call statement.

Let's walk through a concrete Java example.

First, we need a server:

```java
import java.io.IOException;
import java.io.ObjectInputStream;
import java.io.ObjectOutputStream;
import java.lang.reflect.Method;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * RPC server used to register interfaces and implementation classes for remote methods
 */
public class RPCServer {
    private static ExecutorService executor = Executors.newFixedThreadPool(Runtime.getRuntime().availableProcessors());

    private static final ConcurrentHashMap<String, Class> serviceRegister = new ConcurrentHashMap<>();

    /**
     * Register a service
     * @param service
     * @param impl
     */
    public void register(Class service, Class impl) {
        serviceRegister.put(service.getSimpleName(), impl);
    }

    /**
     * Start the server
     * @param port
     */
    public void start(int port) {
        ServerSocket socket = null;
        try {
            socket = new ServerSocket();
            socket.bind(new InetSocketAddress(port));
            System.out.println("Service started");
            System.out.println(serviceRegister);
            while (true) {
                executor.execute(new Task(socket.accept()));
            }
        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            if (socket != null) {
                try {
                    socket.close();
                } catch (IOException e) {
                    e.printStackTrace();
                }
            }
        }
    }

    private static class Task implements Runnable {
        Socket client = null;

        public Task(Socket client) {
            this.client = client;
        }

        @Override
        public void run() {
            ObjectInputStream input = null;
            ObjectOutputStream output = null;
            try {
                input = new ObjectInputStream(client.getInputStream());
                // Read the data written by the peer in order
                String serviceName = input.readUTF();
                String methodName = input.readUTF();
                Class<?>[] parameterTypes = (Class<?>[]) input.readObject();
                Object[] arguments = (Object[]) input.readObject();
                Class serviceClass = serviceRegister.get(serviceName);
                if (serviceClass == null) {
                    throw new ClassNotFoundException(serviceName + " not found!");
                }
                Method method = serviceClass.getMethod(methodName, parameterTypes);
                Object result = method.invoke(serviceClass.newInstance(), arguments);

                output = new ObjectOutputStream(client.getOutputStream());
                output.writeObject(result);
            } catch (Exception e) {
                e.printStackTrace();

            } finally {
                try {
                    // Omitting the output != null check before closing for brevity
                    output.close();
                    input.close();
                    client.close();
                } catch (IOException e) {
                    e.printStackTrace();
                }

            }
        }
    }

}
```

Next, we need a client:

```java
import java.io.ObjectInputStream;
import java.io.ObjectOutputStream;
import java.lang.reflect.InvocationHandler;
import java.lang.reflect.Method;
import java.lang.reflect.Proxy;
import java.net.InetSocketAddress;
import java.net.Socket;

/**
 * RPC client
 */
public class RPCclient<T> {
    /**
     * Sends arguments to RPCServer via dynamic proxy and returns the deserialized result
     */
    public static <T> T getRemoteProxyObj(final Class<T> service, final InetSocketAddress addr) {

        return (T) Proxy.newProxyInstance(service.getClassLoader(), new Class<?>[]{service}, new InvocationHandler() {
            @Override
            public Object invoke(Object proxy, Method method, Object[] args) throws Throwable {

                Socket socket = null;
                ObjectOutputStream out = null;
                ObjectInputStream input = null;
                try {
                    socket = new Socket();
                    socket.connect(addr);

                    // Send the service name, method, parameter types, and arguments to the remote server
                    out = new ObjectOutputStream(socket.getOutputStream());
                    out.writeUTF(service.getSimpleName());
                    out.writeUTF(method.getName());
                    out.writeObject(method.getParameterTypes());
                    out.writeObject(args);

                    input = new ObjectInputStream(socket.getInputStream());
                    return input.readObject();
                } catch (Exception e) {
                    e.printStackTrace();
                } finally {
                    out.close();
                    input.close();
                    socket.close();
                }
                return null;
            }
        });

    }

}
```

Now let's define a remote interface and implementation to test:

```java
public interface Tinterface {
    String send(String msg);
}

public class TinterfaceImpl implements Tinterface {
    @Override
    public String send(String msg) {
        return "send message " + msg;
    }
}
```

And the test runner:

```java
import java.net.InetSocketAddress;


public class RunTest {
    public static void main(String[] args) {
        new Thread(new Runnable() {
            @Override
            public void run() {
                RPCServer rpcServer = new RPCServer();
                rpcServer.register(Tinterface.class, TinterfaceImpl.class);
                rpcServer.start(10000);
            }
        }).start();
        Tinterface tinterface = RPCclient.getRemoteProxyObj(Tinterface.class, new InetSocketAddress("localhost", 10000));
        System.out.println(tinterface.send("rpc test case"));

    }
}
```

Output: `send message rpc test case`.

### Asynchronous Communication

#### Message Queues / Message Middleware

Common message brokers include Kafka, ActiveMQ, RabbitMQ, and RocketMQ, and common protocols include AMQP, MQTT, STOMP, and XMPP. We won't dive deeper into message queues here—check out their official documentation (or the dedicated MQ section in this guide) for details on how to use them.
