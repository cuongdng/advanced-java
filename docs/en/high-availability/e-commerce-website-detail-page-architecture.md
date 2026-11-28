# Product Detail Page System Architecture for E-Commerce Websites

## Product Detail Page Architecture for Small E-Commerce Websites

Small e-commerce websites typically render pages using full page staticization. All product information is stored in the database, and a page staticization system populates that data into static templates to generate static HTML pages, which are then pushed to Nginx servers. When a user browses the site, Nginx grabs an already-generated static HTML page and returns it directly, with zero business logic execution involved.

![e-commerce-website-detail-page-architecture-1](../../high-availability/images/e-commerce-website-detail-page-architecture-1.png)

Here is a simple demo of such a page template:

```html
<html>
    <body>
        Product Name: #{productName}<br />
        Product Price: #{productPrice}<br />
        Product Description: #{productDesc}
    </body>
</html>
```

The **upside** of this approach is that every time a user views a page, there is no database interaction and no application code to execute—just serving a static HTML file directly. Speed and performance are blazingly fast.

For small websites with very few pages, this is practical and super simple. In Java, you can use Velocity, FreeMarker, Thymeleaf, etc., build a CMS (Content Management System), and whenever a template changes, click a button—or let the system automatically trigger a job—to re-render everything.

The **downside** is that it only works for small sites, say with dozens to tens of thousands of pages. For a large e-commerce platform with hundreds of millions of pages, imagine having to re-staticize all of them every time a page template changes—does that sound realistic? If every full render takes days, your entire site is basically dead in the water.

## Product Detail Page Architecture for Large E-Commerce Websites

In the product detail page architecture of a large e-commerce website, whenever product data changes, a change message is pushed into a Message Queue (MQ). When the **Cache Service** consumes that message from the MQ and detects a data change, it calls the Data Service API to fetch the updated data, aggregates it, and pushes the assembled data into Redis. Nginx's local cache has a TTL (for example, 10 minutes); once the cached data expires, Nginx fetches the latest cached data from Redis and caches it locally.

When a user browses a product page, Nginx dynamically renders the locally cached data into a local HTML template and returns it to the user.

![e-commerce-website-detail-page-architecture-2](../../high-availability/images/e-commerce-website-detail-page-architecture-2.png)

Although it's not quite as fast as serving a pre-built static HTML file directly, because the data lives in local cache, it's still very fast—the only overhead is dynamically rendering an HTML template. And if the HTML template changes, there's no need to re-staticize every page or send any network requests; you just render the data into the updated local HTML template and return the response.

Under this architecture, we must **guarantee high availability of the system**.

If traffic is very high and both the Nginx local cache expires and the Redis cache gets evicted by the LRU algorithm, a surge of requests will go through the Cache Service to call the Product Service. Now suppose the Product Service API runs into trouble and experiences high latency: all threads in the Cache Service get tied up calling the Product Service API. Every thread blocks for a long time, and massive incoming requests pile up right behind them. Soon the Cache Service has no free threads left to call any other services, causing huge numbers of product detail pages across the site to fail to load properly.

This is a classic example of a failure in the Product Service API exhausting all thread resources in the Cache Service.
