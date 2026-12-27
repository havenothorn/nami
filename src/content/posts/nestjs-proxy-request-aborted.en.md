---
id: nestjs-proxy-request-aborted
language: en
title: "NestJS Proxy Migration Diary: Where Did the Request Body Go?"
excerpt: "While moving a proxy server from Express to NestJS I ran into 'BadRequestError: request aborted'. How body-parser consumes the request stream, and how bodyParser: false or fixRequestBody fixes it."
category: Engineering
tags:
  - NestJS
  - Proxy
  - http-proxy-middleware
  - body-parser
  - Node.js
date: "2025-05-19"
readTime: "6 min read"
imageUrl: ""
ogImage: "/images/posts/nestjs-proxy-request-aborted/01-error-flow-diagram.png"
author:
  name: "Nami"
  avatarUrl: ""
  role: "Author"
engagementScore: "0%"
recommendedPostIds:
  - github-actions-docker-deploy
  - jwt-nestjs-auth
---

> **Note:** This post was originally published in Korean on 2025-05-19 and has been rewritten to support both English and Korean. Original post (Korean only): [https://nami-socket.tistory.com/65](https://nami-socket.tistory.com/65)

While migrating from Express to Nest, something unexpected went wrong.

The proxy was the very last piece of the migration, so it only showed up during migration testing: the web client started getting a 400 Bad Request. A ping told me the server was up and running. Was the data form being sent incorrectly? I was tweaking the Axios setup on the front end when it hit me:

"Wait, this worked in Express. Why does it break after moving to Nest? The front end hasn't changed at all."

### Pinpointing the exact error

![Error flow diagram drawn by the author](/images/posts/nestjs-proxy-request-aborted/01-error-flow-diagram.png)

In front of the NestJS-based server sits a Gateway (proxy server). The front end sends a POST request for `/login` to the Gateway, and the Gateway proxies it to the NestJS server's `/login` endpoint through http-proxy-middleware. Along the way, the NestJS server logged the following error:

```text
BadRequestError: request aborted
    at IncomingMessage.onAborted (/node_modules/raw-body/index.js:245:10)
```

According to the log, the error came from raw-body, an internal module of body-parser. The request was aborted, and NestJS's ExceptionHandler turned that into a 400 Bad Request.

> **What is Body-Parser?**
> A Node.js middleware that parses the request body and puts it into `req.body`.
> It reads the body data and converts it into the format you want, such as JSON or text. In doing so, it consumes the request body.
> *A body can only be read once.*

### BadRequestError: request aborted — the common causes

**1️⃣ The request was aborted**
While the server estimates the body length from the Content-Length header or Transfer-Encoding header and waits for the data, the client disconnects or the body ends prematurely in transit.

**2️⃣ The proxy server consumed the request body**
Middleware such as `express.json()` or `body-parser.json()` parsed the body in front of the proxy.

**3️⃣ The Content-Length header does not match the actual body size**
The client or the proxy set Content-Length incorrectly.

**4️⃣ An HTTP parser error, or a missing or wrong header**
When Content-Type is set incorrectly, body-parser cannot parse the body and fails internally.

The front-end code was identical, the NestJS server answered fine on its own, no timeout occurred, and the problem only appeared when the request went through the Gateway proxy. That pointed to case 2.

Once the Gateway server applies Body-parser and parses the front end's request body, the request stream has been consumed once already. When http-proxy-middleware then tries to forward the request to NestJS, the stream has already been read and there is no data left to send.

NestJS waits for body data according to the Content-Length header, but the actual data never arrives, so the request ends. As a result, the raw-body module throws the "BadRequestError: request aborted" exception.

### Solutions

**📌 Disable the global body parser, or apply it conditionally**

```javascript
await NestFactory.create(GatewayModule, {
  cors: true,
  bodyParser: false, // stop Nest from parsing the body
});
```

When NestJS is used as a gateway, pass the `bodyParser: false` option to `NestFactory.create()` to turn off the global body parser.

With this in place, requests on proxied paths like `/login` are forwarded to the NestJS server without the Gateway reading the body, so the original stream stays intact. When building an API gateway in NestJS, there is also a pattern where the proxy is applied only to specific paths and the body parser is applied conditionally to the rest.

**📌 Use fixRequestBody from http-proxy-middleware**

```javascript
import { createProxyMiddleware, fixRequestBody } from 'http-proxy-middleware';

createProxyMiddleware({
  target: 'http://base:7488',
  changeOrigin: true,
  pathRewrite: { '^/login': 'login' },
  on: {
    proxyReq: fixRequestBody,
  },
});
```

> **What is fixRequestBody?**
> A utility function that restores a request body already parsed on the proxy server back to its original form and sends it on to the target server.

fixRequestBody only does something when `req.body` exists. For JSON, it converts the body back to a string with `JSON.stringify`, recalculates the Content-Length header with `Buffer.byteLength`, and writes the body to the `proxyReq` stream.

If `req.body` is missing, or if there is still unread data in the stream, it does nothing and lets the original stream pass through.

### The approach I chose + fixRequestBody updates

I chose fixRequestBody because it was the fastest way to fix the problem at the time. Applying body-parser to the application/json type is simple, but handling multipart/form-data gets very messy: you need a multer-based multipart parser. With fixRequestBody, all I had to do was add a conditional branch so multipart requests were left alone.

```javascript
createProxyMiddleware({
  target: 'http://base:7488/',
  changeOrigin: true,
  pathRewrite: { '^/login': 'login' },
  ...(req.headers['content-type']?.startsWith('multipart/form-data')
    ? {}
    : {
        on: {
          proxyReq: fixRequestBody, // apply only when it is not multipart
        },
      }),
});
```

But when I checked again while writing this post, that part had been updated just 10 days after I applied the code, only two months ago. LUCKY 🍀

![Recent support for multipart/form-data](/images/posts/nestjs-proxy-request-aborted/02-fixrequestbody-multipart-support.png)

Other types, too.

Now that fixRequestBody supports multipart as well, it works reliably for most request types without a conditional branch.

```javascript
  // Use if-elseif to prevent multiple writeBody/setHeader calls:
  // Error: "Cannot set headers after they are sent to the client"
  if (contentType.includes('application/json') || contentType.includes('+json')) {
    writeBody(JSON.stringify(requestBody));
  } else if (contentType.includes('application/x-www-form-urlencoded')) {
    writeBody(querystring.stringify(requestBody));
  } else if (contentType.includes('multipart/form-data')) {
    writeBody(handlerFormDataBodyData(contentType, requestBody));
  } else if (contentType.includes('text/plain')) {
    writeBody(requestBody);
  }
}
```

### Wrap-up

If all you do is proxy, `bodyParser: false` is the clean answer.

If you read the body, or a request type mixes multipart and other formats, restore it safely with fixRequestBody!

---

Looking back at it again was how I found the update. It feels like an even stronger reason to use fixRequestBody.

Still, if you can keep it simple, is there anything easier than setting body-parser to false?

Going back over what I learned at work showed me once more how much valuable study one review can bring.

Lately I feel urgently that I should keep building up my front-end fundamentals again…

I hope I'll find my way back to studying Nest someday!

### References

- [Request stalls when proxying request unless I use http-proxy-middleware (Stack Overflow)](https://stackoverflow.com/questions/70875743/request-stalls-when-proxying-request-unless-i-use-http-proxy-middleware#:~:text=Turns%20out%20the%20problem%20was,data%20but%20it%20never%20arrives)
- [fix-request-body.ts (http-proxy-middleware GitHub)](https://github.com/chimurai/http-proxy-middleware/blob/master/src/handlers/fix-request-body.ts)
- [Nest.js의 Request lifecycle feat. body-parser가 proxy를 망친다 (Velog)](https://velog.io/@changyeonyoo/Nest.js%EC%9D%98-Request-lifecycle-feat.-body-parser%EA%B0%80-proxy%EB%A5%BC-%EB%A7%9D%EC%B9%9C%EB%8B%A4#body-parser%EB%8A%94-%EC%96%B4%EB%94%94%EC%97%90)
- [http-proxy-middleware v2.0.6 - Intercept and Manipulate Requests](https://github.com/chimurai/http-proxy-middleware/tree/v2.0.6?tab=readme-ov-file#intercept-and-manipulate-requests)
- [body-parser middleware in Node.js (GeeksForGeeks)](https://www.geeksforgeeks.org/body-parser-middleware-in-node-js/)
- [body-parser (npm)](https://www.npmjs.com/package/body-parser)
- [How to reproduce BadRequestError: request aborted (Stack Overflow)](https://stackoverflow.com/questions/71610816/how-to-reproduce-badrequesterror-request-aborted#:~:text=My%20issue%20was%20that%20I,Hope%20that%20helps%20somebody)
- [http POST body not attached in the proxied request (Stack Overflow)](https://stackoverflow.com/questions/71781341/http-post-body-not-attached-in-the-proxied-request-using-http-proxy-middleware#:~:text=%2A%20Body,requests)
- [raw-body (npm)](https://www.npmjs.com/package/raw-body)
- [Node.js http.IncomingMessage aborted method (GeeksForGeeks)](https://www.geeksforgeeks.org/node-js-http-incomingmessage-aborted-method/)
