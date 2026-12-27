---
id: why-vite-js-module-history
language: en
title: "Why Vite? A History of JavaScript Modules: CJS, ESM, and Webpack"
excerpt: "From browsers that could not understand modules, through CommonJS, Webpack, ES Modules, Rollup, and esbuild, to how Vite came to be — why we use Vite, told through the history of JS modularization."
category: Engineering
tags:
  - Vite
  - Webpack
  - Rollup
  - ES Modules
  - CommonJS
  - Bundler
date: "2024-08-10"
readTime: "10 min read"
imageUrl: ""
ogImage: "/images/posts/why-vite-js-module-history/01-npm-trends-downloads.png"
author:
  name: "Nami"
  avatarUrl: ""
  role: "Author"
engagementScore: "0%"
recommendedPostIds:
  - left-pad-bundling-importance
  - cjs-esm-tree-shaking
  - webpack-module-federation
---

> **Note:** This post was originally published in Korean on 2024-08-10 and has been rewritten to support both English and Korean. Original post (Korean only): [https://nami-socket.tistory.com/48](https://nami-socket.tistory.com/48)

Lately work has kept me very busy. For the past few weeks I've been giving a tech talk once a week on a topic I pick.

Even on things I had studied before, I couldn't explain them properly, and much of what I thought I knew was wrong. Some of it was already on this Tistory blog, along with velog, so I'm reposting it, swallowing my embarrassment. The reason I bother is first, to remind myself that I can always be wrong, and second, for the drive that comes from confirming that the me of today understands more than the me of the past did.

[https://velog.io/@chocoallergie/F-Lab-모각코-챌린지-60일차-Vite](https://velog.io/@chocoallergie/F-Lab-%EB%AA%A8%EA%B0%81%EC%BD%94-%EC%B1%8C%EB%A6%B0%EC%A7%80-60%EC%9D%BC%EC%B0%A8-Vite)

Last week I gave a talk on why we use Vite. Now let's go over that earlier post and study it again.

## The world before Vite: browsers at the dawn

To explain why we use Vite, we first have to understand how Vite came to exist. In the beginning, browsers did not support ES Modules. In other words, scripts could not export modules to one another. Today we can easily import and export shared modules with import and export, but that wasn't always true. Web services grew exponentially more complex, and managing the vast amount of code became difficult.

Loading script files into an HTML file could expose every variable to the global scope, and loading several scripts caused collisions when variable names overlapped. Developers split code across files with various strategies and shared modules between script files through global objects like window and jQuery. Source modules had to be processed and connected into files the browser could execute: **crawling** and **bundling** were the answer.

**Crawling**

- The process of collecting data from a website
- Analyzing HTML, CSS, JavaScript, and so on to extract the information you want

**Bundling**

- Combining modularized source code into a file the browser can execute

People began doing more in the browser and expected better service. More preprocessing was needed — transforming code for each user environment, optimizing file size, and more — and an automation system to handle it all was in demand.

Automation tools like grunt and gulp appeared one after another, and the age of webpack arrived.

![npm trends download chart](/images/posts/why-vite-js-module-history/01-npm-trends-downloads.png)

*Source: npm trends*

(Webpack is still going strong..!)

### The history of JavaScript modularization

#### CommonJS

> CommonJS is a volunteer working group organized to use JavaScript not only in browsers but also in server-side and desktop applications. The "Common" in CommonJS can be understood as a will to make JavaScript a general-purpose language, not one used only in browsers.
>
> JavaScript 표준을 위한 움직임: CommonJS와 AMD
> [https://d2.naver.com/helloworld/12864](https://d2.naver.com/helloworld/12864)

Since JavaScript was born in 1996, efforts to use JS outside the browser have never stopped. The rise of Ajax in 2005 brought more attention, and the V8 engine Google released in 2008 drew a lot of interest. It was far faster than earlier JS engines and performed well enough outside the browser. That breathed life into server-side JS as well: in 2009 Kevin Dangoor posted the idea of server-side JavaScript on his blog and started gathering people, and the CommonJS group that formed released CommonJS API 0.1 just three months later.

```javascript
// foo.js

const math = require('./math.js')
console.log(math.sum(1, 2))

// math.js

const { PI } = Math

exports.sum = (a, b) => a + b

exports.circumference = (r) => 2 * PI * r
```

As in the code above, you can reference another module with require, and add to the module's root through a special object called exports.

Node.js is the best-known example of a module loading system built on the CommonJS module specification.

Node.js has supported ES Modules reliably since 13.2.0 (Node.js v9 and below have trouble with ES Module compatibility). If the nearest parent package.json of a .js file does not specify a type field, the default is still the CommonJS module system.

Lodash, the representative CommonJS library, does not assign a type in its package.json.

If you want to go deeper alongside CommonJS, looking into AMD is a good idea too!

#### Webpack

Browsers had no support for CommonJS. CommonJS was an excellent solution for Node.js projects, but browsers didn't support modules. So bundlers and tools that made CommonJS runnable were created: Browserify, RequireJS, SystemJS, and others. ES Modules existed by then (released in ES6), but browser support was incomplete. Wouldn't it be nice to have something that let you write modules and handle resources and assets at the same time?

In 2012, Tobias Koppers released webpack v1.0 as a tool that efficiently combines js files.

webpack v2.0 shipped in 2016 with ES6 support and drew great interest from the community.

webpack v3.0 shipped in 2017 with performance improvements and new features, and people started to rave.
webpack v4.0 shipped in 2018, and as React and Angular arrived and SPAs surged, the bundler's role became even heavier — the so-called "age of the great webpack" had arrived.

> webpack is a static module bundler for modern JavaScript applications. When webpack processes your application, it internally builds a dependency graph that maps every module your project needs and generates one or more bundles.
> - Webpack, "Concepts"

Webpack's identity lies in the bundler's purpose: "combining". The question "can't we combine and manage the bundles?" is what inevitably pushed webpack into the spotlight.

![webpack module bundling diagram](/images/posts/why-vite-js-module-history/02-webpack-module-bundling.png)

**Easy to use**

Since 4.0.0, webpack needs no config file to bundle a project. It assumes `src/index.js` as the entry point and outputs a minified, optimized result for production to `dist/main.js`. You can still configure it further as needed: create `webpack.config.js` and webpack uses it automatically.

**A strong developer community**

As the chart above shows, webpack is still going strong, supported by a strong developer community. A rich set of plugins and loaders is developed in the open.

[https://github.com/webpack/webpack](https://github.com/webpack/webpack)

**HMR (Hot Module Replacement) & Code Splitting**

These are webpack's signature features. HMR replaces changed modules immediately during development without refreshing the app. Used with DevServer, it swaps in changed modules automatically while the dev server runs.

Code Splitting splits a web app's code into small chunks and loads them only when needed. It plays an important role in performance optimization and user experience.

If you want to learn more, see the webpack official site..! Its documentation is very good. (Links below.)

#### ES Modules

ESM is the official JavaScript module system supported by ECMAScript, introduced in ES6. It's the way we commonly write code today: import and export..! Intuitive and simple. Isn't being the standard its strongest part?

Is the age of CommonJS over? You could.. say so. Many libraries today are implemented in the native ES Module format. Library authors always had to consider both CommonJS and ES Modules, which also doubled the size. However light the dependencies are, a large node_modules becomes a heavy burden when shipping dual exports.

Tree shaking being difficult is another drawback. (Tree shaking, put simply, is shaking a tree so the old leaves fall: removing unused dead code to reduce the final bundle size.) With CommonJS, a module is exported whole through `module.exports`, so it's hard to tell exactly which functions or variables go unused. And because `require()` loads modules dynamically at run time, build tools struggle to statically analyze the code's dependencies. I'll write a separate post on that.

You've probably never used require yourself. (I hadn't,,) Node.js v20.16.0 (the LTS version as of 2024) supports importing both CommonJS modules and ES Modules with import. Just look at webpack: it used CommonJS internally, but with v5 out now, the Module Methods recommend ES Modules from ES6.

![ES modules vs CommonJS in the Node.js docs](/images/posts/why-vite-js-module-history/03-nodejs-esm-commonjs-doc.png)

*Node.js official website*

![Module Methods in the webpack docs](/images/posts/why-vite-js-module-history/04-webpack-module-methods.png)

*webpack official website*

### Rollup

![Rollup bundling diagram](/images/posts/why-vite-js-module-history/05-rollup-diagram.png)

*Rollup.js*

A module bundler that began development in 2017 alongside the rise of webpack. It is highly extensible and builds the same source code for a variety of environments. It introduces itself as turning small pieces of code into large, complex apps or libraries.

> Dividing a project into smaller individual pieces usually makes software development easier. It removes unexpected interactions and dramatically reduces the complexity of the problem to solve.
> ... (omitted)...
> In addition to enabling the use of ES modules, Rollup statically analyzes the code it imports and excludes everything that is not actually used. This lets you build on top of existing tools and modules without adding extra dependencies or bloating the project.
>
> - Rollup official website

Webpack used CommonJS internally, whereas Rollup was written in TypeScript (ES6) and could build in the ES Module format. And as we saw with tree shaking, Rollup could easily drop unneeded code because it uses ES6 code. An official plugin could also convert CJS code to ES6 code. With these strengths recognized, many next-generation bundlers benchmarked against Rollup.

### ESBuild

> The current build tools for the web are 10-100x slower. The main goal of the esbuild bundler project is to bring about a new era of build tool performance, and in the process create an easy-to-use modern bundler.
> - ESBuild

![esbuild benchmark chart](/images/posts/why-vite-js-module-history/06-esbuild-benchmark.png)

*esbuild's tremendous speed*

ESBuild is 10-100 times faster than existing bundling tools. Why is it so fast? The official site gives several reasons.

- It is written in Go and compiled to native code. (All the bundlers above bundle in JS)
- It uses parallelism heavily.
- Everything was written from scratch.. (Many bundlers use the TS compiler as their parser, but esbuild saw even that as a drag on performance.)
- Memory is used efficiently.

## Vite: unifying files with ESBuild and bundling with Rollup

One of the reasons we went through Rollup and esbuild above is that Vite doesn't work alone. It is very clever: it gets performance from ESBuild and flexibility through Rollup. ([Vite also answered directly why it doesn't use ESBuild for bundling, which many people had asked.](https://ko.vitejs.dev/guide/why.html#why-not-bundle-with-esbuild))

It was created by Evan You, the founder of Vue.js, and is introduced as a next-generation FE development tool. [The official docs explain very well why you should use Vite.](https://ko.vitejs.dev/guide/why.html#why-not-bundle-with-esbuild)

What struck me most is what happens when the dev server first starts. Bundler-based tools have to finish crawling and building all the source code in the app before they can serve a page. Vite improves dev server startup by splitting the app's modules into two categories, **dependencies** and **source code**.

**1. Dependencies** (plain JS code that won't change during development) — pre-bundled with ESBuild

**2. Source code** (non-plain JS code that changes often, like JSX, CSS, or Vue/Svelte components) — served as native ES Modules and processed only when actually used on the current screen.

![Bundle-based dev server](/images/posts/why-vite-js-module-history/07-bundle-based-dev-server.png)

*How bundler-based tools work (Webpack, etc.)*

![Native ESM-based dev server](/images/posts/why-vite-js-module-history/08-native-esm-dev-server.png)

*How Vite works on ES Modules*

To sum up, Vite uses the very fast ESBuild for pre-bundling, runs on ES Modules so that editing a module replaces only the parts related to it, and uses Rollup at build time for bundling optimized for flexibility.

> Is there any reason not to use Vite, which is this fast?
> - Vite

---

Looking back over the history of JS modularization is remarkable. I walked the whole road traveled for build optimization. Seeing how Vite takes existing pieces and assembles them to cover each one's weaknesses makes it look new. Now I can explain well why we use Vite and how it came about. I'd also like to learn more about tree shaking in CommonJS and ES Modules.. As always, studying development never ends...

🙌

### References

- [Vite official docs: Why Vite](https://ko.vitejs.dev/guide/why.html)
- [bepyan.github.io/blog/2023/bundlers](https://bepyan.github.io/blog/2023/bundlers)
- [npmtrends: esbuild vs grunt vs gulp vs rollup vs vite vs webpack](https://npmtrends.com/esbuild-vs-grunt-vs-gulp-vs-rollup-vs-vite-vs-webpack)
- [yceffort.kr: What is CommonJS](https://yceffort.kr/2023/05/what-is-commonjs)
- [JavaScript 표준을 위한 움직임: CommonJS와 AMD (NAVER D2)](https://d2.naver.com/helloworld/12864)
- [CommonJS vs ES Modules in Node.js (LogRocket)](https://blog.logrocket.com/commonjs-vs-es-modules-node-js/)
- [ingg.dev/webpack](https://ingg.dev/webpack/)
- [webpack: Hot Module Replacement](https://webpack.js.org/concepts/hot-module-replacement/)
- [webpack: Code Splitting](https://webpack.js.org/guides/code-splitting/)
- [Rollup: Introduction](https://rollupjs.org/introduction/)
- [Laravel News: Introduction to Rollup.js](https://laravel-news.com/introduction-to-rollup-js)
- [vitejs/vite discussion #7622](https://github.com/vitejs/vite/discussions/7622)
- [esbuild FAQ: Why is esbuild fast?](https://esbuild.github.io/faq/#why-is-esbuild-fast)
