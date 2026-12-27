---
id: webpack-module-federation
language: en
title: "Webpack Module Federation: How It Works, and Dynamic Import"
excerpt: "Module Federation lets separately built Webpack apps share modules at runtime. Local and remote modules, containers, expose, and the build-time and runtime flow alongside dynamic import."
category: Engineering
tags:
  - Webpack
  - Module Federation
  - Dynamic Import
  - Micro Frontend
  - Bundling
date: "2024-11-23"
readTime: "6 min read"
imageUrl: ""
ogImage: "/images/posts/webpack-module-federation/01-module-federation-overview.png"
author:
  name: "Nami"
  avatarUrl: ""
  role: "Author"
engagementScore: "0%"
recommendedPostIds:
  - cjs-esm-tree-shaking
  - why-vite-js-module-history
---

> **Note:** This post was originally published in Korean on 2024-11-23 and has been rewritten to support both English and Korean. Original post (Korean only): [https://nami-socket.tistory.com/54](https://nami-socket.tistory.com/54)

Webpack's Module Federation. The topic caught my eye in an article about modern web development architecture, and I got curious to study it. If you enjoyed my earlier posts on bundlers, this may be a welcome topic too.

[2024.08.10 - Why Vite? A History of JavaScript Modules: CJS, ESM, and Webpack](https://nami-socket.tistory.com/48)

### What is the Module Federation?

Webpack figures out the dependency relationships between js modules and loads them as needed at runtime. But Module Federation is a feature that lets one app load not only the modules included in a single Webpack build, but also remote modules (chunks in Webpack) deployed on other servers.

Zack Jackson is the creator of this concept. It applies the idea of Apollo GraphQL Federation to JS modules.

🎬 [YouTube video](https://www.youtube.com/watch?v=-ei6RqZilYI)

### Webpack Module Federation terminology

#### Module

In Webpack, a module refers to every resource involved in building with Webpack, including code. JS, CSS, HTML, JSON, image files, and so on. When talking about Module Federation, module means JavaScript module. However, other types of resources like CSS and JSON can be bundled as js modules too, so other types of resources can also be called modules.

Looking into the Module Federation part of Webpack, you'll meet Local module and Remote module. Let's get familiar with those concepts first.

**Local module** A module included in a single Webpack build. Outputs from different Webpack builds are different local modules from one another. A local module can only be loaded within a single build.

#### Remote module

A module made by another Webpack build that can be loaded at runtime. In other words, the outputs of build A and build B can be each other's remote modules. Each build can be deployed to its own server, and a remote module can be loaded at runtime as with **Dynamic Imports**.

**Dynamic imports**: Loading a module dynamically when it's needed during code execution. It splits the module into a separate Chunk so it can be loaded only when requested.

#### Container

Each build, where one build represents one web application. A container A can load a remote module of container B, and loading also works in the B-to-A direction.

#### Expose

Webpack's Expose sets the list of remote modules. You can express it as **exported module name : local module path**.

```javascript
new ModuleFederationPlugin({
  name: "app2",
  exposes: {
    "./Button": "./src/Button",
  },
});
```

This means the container named app2 Exposes the local module "./src/Button" as a remote module named "./Button".

![Module Federation overview: loading a module from App 2's Webpack bundle into App 1's bundle](/images/posts/webpack-module-federation/01-module-federation-overview.png)

*Source: [Module Federation Clearly Explained With a Simple Example](https://medium.com/frontend-for-everyone/module-federation-clearly-explained-with-a-simple-example-5aa761bfef8c)*

### Why is it needed?

> Motivation
> Several separate builds should form a single application. These separate builds all act like containers, and they can expose and consume code among one another to create one unified application.
>
> - Webpack Module Federation

A wonderful feature that builds multiple applications separately and integrates them at runtime so they work as one application…!

⇒ It became possible with Webpack configuration alone.

As a service grows larger, even a small change can have a wide blast radius, and predicting that scope gets more complex and difficult. Because Module Federation builds each container separately, it is advantageous in terms of build time, blast radius, and load time.

**Build scope and deploy time** Only the changed container is built and deployed, which saves time.

**Impact** The impact of a change stays within that container, so the scope of verification shrinks too.

(However, if you change the interface of a remote module, the host application needs verification as well.)

**Load time** Only the remote modules of the deployed container are loaded fresh, so the load time right after deployment is relatively short too.

At this point I fell into a swamp of thoughts.

Module Federation is one of the bundler's benefits. But in the way bundlers work that I studied earlier, there is a step during bundling that matches dependencies through static import. After that step, does Module Federation then also do a remote load in a dynamic import way (like Node.js's require())? So it uses both the static and the dynamic approach?

It loads remote modules in a dynamic import way based on static import....

Static Import is used when bundling local modules, and dynamic Import is used when matching remote modules at runtime!

1. Static import ⇒ bundling and optimizing local modules
2. Dynamic import ⇒ matching remote modules and loading them at runtime

### The full flow of Module Federation

I'll split it into build time and runtime.

#### build Time (Webpack configuration and bundling)

1️⃣ Set up Host and Remote

Remote ⇒ specify the modules to be accessed from outside with exposes

Host ⇒ specify the modules to bring in from Remote with remotes

```javascript
// Remote App
new ModuleFederationPlugin({
  name: 'appB',
  filename: 'remoteEntry.js',
  exposes: {
    './Button': './src/components/Button',
  },
});

// Host App
new ModuleFederationPlugin({
  name: 'appA',
  remotes: {
    appB: 'appB@http://localhost:3001/remoteEntry.js',
  },
});
```

2️⃣ Webpack analyzes dependencies and creates bundles

- For each of the Host and Remote apps, Webpack analyzes and creates the static imports.
- Remote creates an entry file called **remoteEntry.js** containing information about the exposed modules. ⇒ This file helps the Host reach the Remote modules at runtime.

#### RunTime (app execution and remote module loading)

1️⃣ Host App runs

2️⃣ Load the Remote entry file (remoteEntry.js)

3️⃣ Host fetches remoteEntry.js with a network request

4️⃣ Load the Remote module with Dynamic import

5️⃣ When the Host requests a dynamic import of a Remote module, Webpack refers to remoteEntry.js and loads the Remote's exposed module.

Example of bringing in the Button module.

```javascript
import('appB/Button').then((module) => {
  const Button = module.default;
  console.log(Button);
});
```

---

## 🤓

I've taken a broad look at the flow of Webpack's Module Federation. As an aside, I originally started reading about modern web development architecture, then browsing Module Federation got me interested in the local module and remote module concepts inside it, and my focus landed there. It was my first look at the concept, so I wrote it as a wide sweep. I'm a bit sorry I couldn't cover the internal workings in detail. Adding it would make it too long, so maybe I'll go deeper on that part in the next post. Because it connected to the things I'd been looking into about bundling, I think I really enjoyed studying it. Studying the flow considered for building local modules and fetching remote modules, I felt certain that, as comfortably as I use it, everything has been considered with care.

### References

- [Improving web page performance with Dynamic import](https://pks2974.medium.com/dynamic-import-%EB%A1%9C%EC%9B%B9%ED%8E%98%EC%9D%B4%EC%A7%80-%EC%84%B1%EB%8A%A5-%EC%98%AC%EB%A6%AC%EA%B8%B0-caf62cc8c375)
- [Kakao Entertainment FE: Webpack Module Federation](https://fe-developers.kakaoent.com/2022/220623-webpack-module-federation/)
- [Webpack: Module Federation (webpack.kr)](https://webpack.kr/concepts/module-federation/)
- [yceffort.kr: Webpack Module Federation](https://yceffort.kr/2020/09/webpack-module-federation)
- [Module Federation for Enterprise (Part 2)](https://dev.to/waldronmatt/module-federation-for-enterprise-part-2-men)
- [maxkim-j.github.io: Module Federation concepts](https://maxkim-j.github.io/posts/module-federation-concepts/)
