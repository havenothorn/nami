---
id: websocket-sse-polling
language: en
title: "WebSocket, Server-Sent Events (SSE), and HTTP Polling"
excerpt: "Starting from a friend's questions, a comparison of WebSocket, SSE, and HTTP polling: how each works, their trade-offs, how easy they are to switch between, and whether they work in a serverless setup."
category: Engineering
tags:
  - WebSocket
  - SSE
  - Polling
  - HTTP
  - Serverless
date: "2024-12-14"
readTime: "8 min read"
imageUrl: ""
ogImage: "/images/posts/websocket-sse-polling/01-albert-questions-chat.png"
author:
  name: "Nami"
  avatarUrl: ""
  role: "Author"
engagementScore: "0%"
recommendedPostIds:
  - point-cloud-webgl-gpu
---

> **Note:** This post was originally published in Korean on 2024-12-14 and has been rewritten to support both English and Korean. Original post (Korean only): [https://nami-socket.tistory.com/55](https://nami-socket.tistory.com/55)

![Chat message from Albert asking about WebSocket, SSE, and polling](/images/posts/websocket-sse-polling/01-albert-questions-chat.png)

*Albert's message*

Albert sent me questions about WebSockets, SSE, and polling. Not only could I not answer any of them properly, I realized that although I'd used WebSockets at work to receive images and JSON in real time, I had never looked into the alternatives I could have considered. Let me study them alongside the questions he sent (leaving out #5).

**Think mainly:**

1. **When to pick web socket over the other (sse, polling, etc). Any other options?** When should you choose WebSocket over other approaches (SSE, polling, etc.)? What other options are there?
2. **The catch when choosing either?** What are the pros and cons of each approach?
3. **How easy it is to pivot if shit hits the fan?** How easy is it to switch to another approach when things go wrong?
4. **Is it doable in a serverless setup?** Can it be implemented in a serverless environment?
5. **Your hands on experience with WebSockets? Or just a friend to discuss it openly** Do you have hands-on experience with WebSockets? Or do you just need a friend to talk about this comfortably?

## HTTP Polling

![HTTP polling sequence diagram: the client repeatedly asks "changed?"](/images/posts/websocket-sse-polling/02-http-polling-sequence.png)

*Source: [Woowa Techcourse Tecoble: Server-Sent Events](https://tecoble.techcourse.co.kr/post/2022-10-11-server-sent-events/)*

Polling is a method in which one program periodically checks the state of another program to avoid collisions or synchronize processing, and sends or receives data once a condition is met. It is the most common pattern for HTTP connections, where the client and server exchange responses at a fixed interval (a set time). The reason we exchange responses with the server this way is that the web, by its very nature, cannot support the persistent connection that real-time communication requires. (HTTP/1.1 introduced persistent connections that reuse the TCP/IP connection — keep-alive or connection re-use — which improved performance somewhat, but in most cases the connection is eventually closed after an inactivity timeout.)

There are two constraints to building real-time applications on the HTTP protocol.

✔️ The client initiates the connection.

The server has to wait for requests and cannot account for the moment when data changes on the server and needs to be announced.

✔️ It is stateless.

Because the connection between server and client is not maintained, it is hard to effectively exchange only the minimum information while preserving the existing context and state. The headers in an HTTP request/response message take up a lot of space, so when short messages are continuously exchanged as in a chat application, network bandwidth is wasted heavily and the tail ends up bigger than the body.

In other words, a short polling interval puts a load on server performance. When the information hasn't changed, there will be many unnecessary responses and overhead. And if the interval is long, real-time responsiveness suffers.

Polling can be useful for server data that updates at a steady, generous interval.

![Long-polling sequence diagram: the server holds the connection open and responds as soon as data changes](/images/posts/websocket-sse-polling/03-long-polling-sequence.png)

*Source: [Woowa Techcourse Tecoble: Server-Sent Events](https://tecoble.techcourse.co.kr/post/2022-10-11-server-sent-events/)*

There is also a technique called Long-Polling, in which the server keeps the connection open for a long time. It appeared to improve on polling's inefficiency. When an event occurs (when changed data exists), a response is sent immediately, so real-time responsiveness is very high, and unlike streaming, it can be used regardless of the web browser environment. It is suitable when real-time delivery of messages matters more than data that changes frequently, but the server state does not change often. Also, both Polling and Long-Polling fail to optimize long-lived connections. To do so requires maintaining the list of open connections and requests.

As an alternative, we use WebSocket or Server-Sent Events (SSE).

## WebSocket

![Illustration of full-duplex communication, where two endpoints send and receive data at the same time](/images/posts/websocket-sse-polling/04-full-duplex-communication.png)

*Source: [Wikimedia Commons: FullDuplex](https://upload.wikimedia.org/wikipedia/commons/7/72/FullDuplex.JPG)*

WebSocket is a computer communication protocol that provides a full-duplex communication channel (an electronic communication system in which information is exchanged between two endpoints) over a single TCP connection. To open a WebSocket connection, the client sends a GET request to the server just as in ordinary HTTP communication. At this point it includes headers used only by WebSockets, such as Connection and Upgrade. Once the server answers with the 101 Switching Protocols status code, messages can be exchanged in both directions from then on.

```http
GET /chat HTTP/1.1
Host: www.test.com
Connection: Upgrade
Upgrade: websocket
Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==
Sec-WebSocket-Version: 13
```

```http
HTTP/1.1 101 Switching Protocols
Connection: Upgrade
Upgrade: websocket
Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=
```

![Sequence diagram of the WebSocket handshake followed by repeated bidirectional data exchange](/images/posts/websocket-sse-polling/05-websocket-handshake-flow.png)

*Source: [Sendbird: WebSocket vs. HTTP communication protocols](https://sendbird.com/developer/tutorials/websocket-vs-http-communication-protocols)*

✔️ **Bidirectional communication**

Both client and server can send and receive data at the same time over a persistent connection that stays open for a long time. Because this type of communication has less overhead than HTTP polling, it brings several benefits for real-time features in an application.

✔️ **Compatible with existing HTTP ports (80, 443)**

Because the initial connection is made through a handshaking process following a regular HTTP Request ⇒ it connects over the existing 80 and 443 ports. It also allows bidirectional communication without opening a firewall, and HTTP matters such as CORS and authentication can be handled the same way as before. This gives it strong security and compatibility, and SSL/TLS can be applied for secure communication.

✔️ **Low overhead**

After setting up the connection with only an HTTP Handshake at the start, data is sent without headers. Compared with HTTP Polling, there is no request-response overhead. With WebSockets, data is sent as soon as it is available. The client doesn't need to keep asking for it either. As a result, overhead and latency in network traffic become much shorter.

✔️ **Stateful Connection**

A persistent connection can maintain session state, so interaction is possible without repeated authentication compared with other approaches. The user context can also be used continuously.

⚠️ Note that the initial setup is complex. It requires additional code on the server and client, connection management for clients that go inactive must be built too, and the cost of keeping connections open cannot be ignored. And in a serverless environment, handling large numbers of connections can increase costs as well.

## Server-Sent Events (SSE)

![SSE flow diagram: the client subscribes, then the server sends events](/images/posts/websocket-sse-polling/06-server-sent-events-flow.png)

*Source: [Server-Sent Events with Spring Boot and ReactJS](https://turkogluc.com/server-sent-events-with-spring-boot-and-reactjs/)*

Traditionally, a web page has to send a request to the server to receive new data. The page asks the server for data. But while developing web applications, there are cases where the server needs to deliver data even without a client request. For example, news feeds or comment notifications — cases where server changes must be pushed to the web browser in real time!

SSE is a Server Push technology that lets a client receive automatic updates from the server over an HTTP connection. Once the client connection is set up, the server can send data to the client whenever a change happens. In most cases this is more efficient than Long Polling, where you have to request again for every response.

✔️ **One-way communication**

Data can only be sent from the server to the client. It is suitable when the client doesn't send data and only the server's data needs to be pushed to update the client. For example, splitting a long-running request into partial responses, and so on.

✔️ **Text-based protocol**

SSE runs on top of the HTTP protocol, so sending binary data requires additional encoding.

✔️ **Automatic Reconnection**

When the connection drops, the browser automatically tries to reconnect. It can use the Last-Event-ID header to resume from the point where the connection broke.

✔️ **Low overhead**

Built on HTTP, it is simple to set up and highly compatible with web browsers. Compared with WebSocket, the setup is less complex, and you sometimes see SSE chosen because of its gentler learning curve. That's because no special protocol or server implementation is needed.

⚠️ Note that without HTTP/2 multiplexing support, many SSE connections can put a load on the server. And it is hard to consider if you want bidirectional communication.

## Can Polling, SSE, and WebSocket be switched between each other?

#### HTTP Polling ⇌ SSE

✅ Unidirectional data transfer

⚠️ SSE works over a persistent connection and doesn't need periodic requests. If you switch from SSE to Polling, requests become mandatory, so the performance benefit can disappear.

#### HTTP Polling ⇌ WebSocket

⚠️ Polling is based on a request/response interval, whereas a persistent connection like WebSocket requires redesigning the app logic.

⚠️ Of course, it is possible if you set the request interval short. But as explained above, the load increases, making it inefficient.

#### SSE ⇌ WebSocket

✅ Both maintain a persistent connection and deliver data.

✅ Both are HTTP-based, so the network setup is similar. (Switching to WebSocket can be easy, while the reverse can be hard.)

⚠️ If bidirectional communication is needed, SSE cannot implement it.

⚠️ WebSocket supports binary data, while SSE is suited to text.

The conclusion is.. implement it well from the start for the purpose at hand.

## Can it be applied in a serverless environment? YES

At first I mistakenly thought serverless meant there is no server at all..!!!!! Let's learn about serverless first.

Serverless is one of the cloud computing models: an architecture that lets developers build and run applications without having to manage servers. It allocates server resources dynamically — for example, when there are no users, no resources are allocated and it waits; when a request comes in, resources are allocated to handle it, then it goes back to waiting.

Costs are also economical because you are billed only for the resources actually used, excluding idle time, and the servers are fully managed by the cloud provider (AWS, etc.), so developers don't have to worry about servers at all.

![API Gateway WebSocket API sending requests to AWS Lambda](/images/posts/websocket-sse-polling/07-api-gateway-websocket-lambda.png)

*Source: [Serverless Land: API Gateway WebSocket API + Lambda](https://serverlessland.com/patterns/apigw-websocket-api-lambda?ref=search)*

WebSocket, Polling, and SSE can all be applied in a serverless environment. But they differ in setup difficulty and purpose.

Polling works on HTTP Request/Response, so it connects most naturally with serverless functions (API Gateway + Lambda). But because it makes periodic requests, the cost can come out high. SSE is also HTTP-based and relatively easy to connect. For WebSocket, the AWS Gateway WebSocket API has made it much easier than before; still, compared with Polling and SSE, there is a lot more to configure, so connecting it is still.. the hardest of the three.

---

## 🧐

First, I could study this anew thanks to Albert. Thx!!!! I'll end the post hoping this is a proper answer for Albert.
Because I had only used WebSocket briefly at work, I hadn't considered alternatives like SSE and Polling; now I can think about which approach to apply for which purpose. Also, reading up on WebSocket made me want to learn WebRTC. If I get the chance, I'd like to post about building a simple application with WebRTC.

I also regret that my basic knowledge of serverless was too thin to explain it properly. I'll try to fill that in later too...! Realizing once again that I need to study AWS..

### References

- [Inpa: Polling, Long Polling, Server-Sent Event, WebSocket summary](https://inpa.tistory.com/entry/WEB-%F0%9F%93%9A-Polling-Long-Polling-Server-Sent-Event-WebSocket-%EC%9A%94%EC%95%BD-%EC%A0%95%EB%A6%AC)
- [usingsystem.tistory.com/45](https://usingsystem.tistory.com/45)
- [Sendbird: WebSocket vs. HTTP communication protocols](https://sendbird.com/developer/tutorials/websocket-vs-http-communication-protocols)
- [Wikipedia: Server-sent events](https://en.wikipedia.org/wiki/Server-sent_events)
- [Woowa Techcourse Tecoble: Server-Sent Events](https://tecoble.techcourse.co.kr/post/2022-10-11-server-sent-events/)
- [kwseo.github.io: SSE](https://kwseo.github.io/2017/03/25/sse/)
- [dev-coco.tistory.com/171](https://dev-coco.tistory.com/171)
