# Choosing a Microservices Deployment Strategy

## Preface

Deploying a monolithic application means running multiple copies of a single large application—typically provisioning `N` servers (physical or virtual) and running `M` application instances. Deploying a monolith isn't always trivial, but it is certainly simpler than deploying a microservices application.

A microservices application can consist of dozens or hundreds of services written in different languages and frameworks. Each service is a mini-application with its own deployment, resource, scaling, and monitoring requirements. For instance, you may need to run a variable number of instances per service based on demand, and each instance must receive its own CPU, memory, and I/O resources. Despite this complexity, deploying services must be fast, reliable, and cost-effective.

There are several microservices deployment patterns. Let's start by discussing the Multiple Service Instances per Host pattern.

## Multiple Service Instances per Host Pattern

One way to deploy microservices is the **Multiple Service Instances per Host** pattern. With this pattern, you provision one or more physical or virtual machines and run multiple service instances on each host. In many ways, this is the traditional approach to application deployment. Each service instance runs on one or more well-known ports on the host, and the hosts are treated like pets.

The diagram below illustrates this architecture:

![deployment-strategy-1](../../micro-services/images/deployment-strategy-1.png)

This pattern has a few variants. One dimension is how many processes make up each service instance—for example, deploying a Java service instance as a web application on an Apache Tomcat server, or running a Node.js service instance composed of one parent process and several worker child processes.

Another dimension is how many service instances run within the same process group—for example, running multiple Java web applications on the same Apache Tomcat server, or running multiple OSGi bundles inside the same OSGi container.

The Multiple Service Instances per Host pattern has both pros and cons. Its main advantage is **resource utilization efficiency**: multiple service instances share a server and its operating system, and efficiency increases even further when multiple instances share a process group (e.g., multiple web apps sharing one Apache Tomcat server and JVM).

Another advantage is **fast deployment**: you simply copy the service artifact to a host and start it. If the service is written in Java, you just copy a JAR or WAR file; for languages like Node.js or Ruby, you copy the source code. Network overhead is minimal.

With little overhead, starting a service is also fast. If the service is a self-contained process, you just launch it; if it runs inside a container process group, you dynamically deploy it into the container or restart the container.

Despite these benefits, Multiple Service Instances per Host has serious drawbacks. A major flaw is **little or no isolation** between service instances unless each instance runs in its own separate process. Even then, if you cannot strictly limit per-instance resource usage—only monitor it—a misbehaving service instance can consume all of the host's memory or CPU.

Multiple service instances running inside the same process have no isolation whatsoever: all instances share the same JVM heap, for instance. One buggy service instance can easily bring down every other service in the same process, and it becomes nearly impossible to accurately monitor the resources consumed by each individual service instance.

Another serious problem is that the operations team must know the detailed deployment procedures for every service. Since services may be written in different languages and frameworks, development teams have a lot to communicate to operations—and that complexity increases the chance of human error during deployment.

As you can see, despite being familiar, the Multiple Service Instances per Host pattern has major shortcomings. Let's look at other deployment strategies that avoid these issues.

## Single Service Instance per Host Pattern

Another way to deploy microservices is the **Single Service Instance per Host** pattern. With this pattern, each service instance runs completely isolated on its own host. There are two different implementations of this pattern: Service Instance per VM and Service Instance per Container.

### Service Instance per VM Pattern

With the **Service Instance per VM** pattern, you package each service as a virtual machine (VM) image, such as an Amazon EC2 AMI. Each running service instance is a VM (e.g., an EC2 instance) launched using that image. The diagram below shows this architecture:

![deployment-strategy-2](../../micro-services/images/deployment-strategy-2.png)

Netflix uses this architecture to deploy its video streaming service, using Aminator to package every service as an EC2 AMI so that each running service instance is an EC2 instance.

There are several tools available for building your own VM images. You can configure your Continuous Integration (CI) server (such as Jenkins) to invoke Aminator to package a service into an EC2 AMI. [Packer.io](https://www.packer.io/) is another option for automated VM image creation; unlike Aminator, it supports a wide range of virtualization platforms including EC2, DigitalOcean, VirtualBox, and VMware.

Boxfuse takes an innovative approach to creating VM images that overcomes several traditional drawbacks: it packages Java applications into minimal VM images that build quickly, boot rapidly, and are more secure because they expose a minimal attack surface.

CloudNative offered a SaaS solution called Bakery for creating EC2 AMIs. Once tests pass, a user's CI server can invoke Bakery to package the service as an AMI—meaning teams don't have to spend time setting up and maintaining their own AMI-building infrastructure.

The Service Instance per VM pattern has many advantages. The primary benefit of VMs is **complete isolation**: every service instance runs independently with its own dedicated CPU and memory, safe from interference by other services.

Another advantage is that you can leverage mature cloud infrastructure such as AWS, which provides valuable built-in capabilities like load balancing and auto-scaling.

A further benefit is that the service's implementation technology is completely encapsulated. Once packaged into a VM, the service becomes a black box: the VM management API becomes the uniform API for deploying any service, making deployment simple and reliable.

The Service Instance per VM pattern also has drawbacks. One disadvantage is **lower resource utilization**: each service instance bears the overhead of an entire VM, including its own operating system. Moreover, in a typical public IaaS environment, VM sizes are standardized, which often leads to underutilized capacity.

Furthermore, public IaaS providers bill per VM regardless of how busy it is. While AWS provides auto-scaling, it can be slow to react to sudden spikes in on-demand traffic, forcing teams to over-provision VMs and driving up deployment costs.

Another drawback is **slow deployment of new service versions**: VM images take time to build because of their size, and VMs take time to boot and initialize their operating systems. That said, this isn't universally true—lightweight VMs such as those created with Boxfuse start up much faster.

A third drawback is the **undifferentiated heavy lifting** placed on the operations team: unless you use tools like Boxfuse, creating and managing large numbers of VMs consumes significant time and effort on infrastructure rather than core business features.

Now let's look at another deployment approach that retains the isolation benefits of VMs while being much more lightweight.

## Service Instance per Container Pattern

With the **Service Instance per Container** pattern, each service instance runs inside its own container. Containers are an operating-system-level virtualization mechanism: a container consists of one or more processes running in a sandbox. From a process's perspective, it has its own port namespace and root filesystem; you can restrict a container's memory and CPU usage, and some container technologies also support I/O limits. Notable container technologies include Docker and Solaris Zones.

The diagram below illustrates this pattern:

![deployment-strategy-3](../../micro-services/images/deployment-strategy-3.png)

Using this pattern requires packaging each service as a container image. A container image is a filesystem image containing the application and all libraries needed to run the service. Some container images include a full Linux root filesystem, while others are stripped-down and lightweight. For example, to deploy a Java service, you build a container image containing the Java runtime, perhaps an Apache Tomcat server, and your compiled Java application.

Once a service is packaged as a container image, you launch one or more containers. Typically, multiple containers run on a single physical or virtual machine, managed by a cluster management system such as Kubernetes or Marathon. The cluster manager treats the hosts as a pool of resources and schedules each container onto a host based on its resource requirements.

The Service Instance per Container pattern has both pros and cons. Its benefits are similar to VMs: service instances are isolated from one another, it is easy to monitor each container's resource consumption, and—like VMs—containers encapsulate the technology used to implement the service, turning the container management API into a uniform service management API.

Unlike VMs, however, containers are **lightweight**. Container images are fast to build—for example, packaging a Spring Boot application into a container image on a laptop takes as little as 5 seconds. Because there is no OS boot process, containers start up very quickly too: as soon as the container starts, the service starts.

Using containers also has drawbacks. Although container infrastructure has evolved rapidly, it has historically been less mature than VM infrastructure; and because containers share the host OS kernel, they are not as strongly isolated or secure as VMs.

In addition, managing container images and container infrastructure introduces significant operational overhead unless you use a managed service such as Google Container Engine or Amazon EC2 Container Service (ECS)—otherwise, you end up having to manage both the container infrastructure and the underlying VM infrastructure.

Third, containers are often deployed on top of VM infrastructure billed per VM, meaning teams may still incur higher costs to handle load spikes.

Interestingly, the line between containers and VMs has become increasingly blurred. As noted earlier, Boxfuse VMs build and boot rapidly, and Clear Containers focused on creating lightweight VMs. Unikernel technology has also drawn significant attention—Docker even acquired Unikernel Systems.

Beyond VMs and containers, **serverless deployment** avoids the drawbacks of both and has attracted growing interest. Let's take a look.

## Serverless Deployment

AWS Lambda is a prime example of serverless deployment, supporting services written in Java, Node.js, and Python. To deploy, you simply package your service as a ZIP file and upload it to AWS Lambda along with metadata specifying the handler function that processes requests (events). AWS Lambda automatically runs as many instances of your microservice as needed to handle incoming requests, and bills you strictly based on execution time and memory consumed. As always, the devil is in the details and AWS Lambda has its limitations—but never having to worry about servers, VMs, or containers is undeniably compelling.

Lambda functions are stateless services that are typically triggered by AWS services in response to events. For example, uploading an image to an S3 bucket can trigger a Lambda function that inserts an item into a DynamoDB images table and publishes a message to a Kinesis stream to kick off image processing. Lambda functions can also be invoked via third-party web services.

There are four ways to trigger a Lambda function:

- Directly, via a web service request
- Automatically, in response to events generated by AWS services such as S3, DynamoDB, Kinesis, or Simple Email Service (SES)
- Automatically, via AWS API Gateway handling HTTP requests from application clients
- On a schedule, via cron-like timers

Clearly, AWS Lambda is a convenient way to deploy microservices. Request-based pricing means you only pay for the workload your business actually processes; and because you don't need to manage infrastructure, developers can focus purely on writing application code.

However, there are significant limitations. It is not suitable for long-running services such as consumers continuously polling messages from a third-party broker. Requests must complete within 300 seconds, and services must be stateless because AWS Lambda may theoretically spin up a separate instance for every request. You must also write services in a supported language, and services must start up quickly or they risk timing out and being terminated.

Deploying a microservices application is no small challenge. With dozens or hundreds of services written in various languages and frameworks, each service is a mini-application with unique deployment, resource, scaling, and monitoring needs. Fortunately, there are proven deployment patterns—including Service Instance per VM and Service Instance per Container—as well as serverless options like AWS Lambda.
