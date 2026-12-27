---
id: cjs-esm-tree-shaking
language: en
title: "CommonJS vs. ES Modules and Tree-shaking: Why ES Modules?"
excerpt: "What tree-shaking is, why it is easier in static languages, and how ES Modules' construct–instantiate–evaluate phases and live bindings (versus CommonJS value copies) make ESM so much easier to tree-shake."
category: Engineering
tags:
  - Tree Shaking
  - CommonJS
  - ES Modules
  - Bundling
  - JavaScript
date: "2024-09-11"
readTime: "8 min read"
imageUrl: ""
ogImage: "/images/posts/cjs-esm-tree-shaking/01-dead-code-vs-tree-shaking.png"
author:
  name: "Nami"
  avatarUrl: ""
  role: "Author"
engagementScore: "0%"
recommendedPostIds:
  - why-vite-js-module-history
  - webpack-module-federation
---

> **Note:** This post was originally published in Korean on 2024-09-11 and has been rewritten to support both English and Korean. Original post (Korean only): [https://nami-socket.tistory.com/50](https://nami-socket.tistory.com/50)

[2024.08.10 - Why Vite? A History of JavaScript Modules: CJS, ESM, and Webpack](https://nami-socket.tistory.com/48)

[2024.08.17 - The 2016 Left-pad Incident: What Rich Harris (Rollup) Taught Us About Why Bundling Matters](https://nami-socket.tistory.com/49)

Reading these posts in order alongside this one will make it easier to follow.

In the previous post I listed how hard tree-shaking is as one of CommonJS's downsides compared with ES Modules. It's not just about import versus require. Let's dig into how things work to find out exactly why that is.

## Tree-shaking: definition and history

- A **"get rid of useless code"** technique applied when optimizing code. It contrasts with dead-code elimination, which works on a single library.
- **dead-code elimination**: removes code that mostly doesn't run, at a fine-grained level.
  - e.g. branches that are always false in conditionals, variables assigned but never used, code in loops that never repeats, and so on
  - It often happens at the **compiler level** for code optimization.
  - ⇒ Relatively small impact, mostly used in static languages (C, C++, Java)
- **Tree-shaking**: removes unused code at the **module level**, targeting **whole modules**. It analyzes the structure of modules such as import/export and removes unused code. It happens **during bundling**.
  - ⇒ Reduces total bundle size, bigger impact, especially important for dynamic languages (JavaScript, Python)
- Dead-code elimination in dynamic languages was a much harder problem than in static languages.
  - Tree-shaking was first mentioned in the 1990s with LISP (a dynamic language). (The idea that every possible execution flow of a program can be expressed as a function call tree, so functions that are never called can be removed.)
  - Since then, in the 2010s it came to be widely used, especially in JavaScript module bundlers. (Rich Harris's Rollup)
  - Hearing Rich Harris explain it makes it much clearer. He says that even if dead code elimination and tree shaking share the same goal, the two are different.

> Instead of cracking eggs and pouring out the contents, imagine putting eggs into a mixing bowl, cracking them there, and making a cake. After you take the cake out of the oven, you have to remove the pieces of eggshell, which is quite tricky, so most of the eggshell is left in. Dead code removal consists of taking the finished product and imperfectly removing unwanted parts.
>
> Tree-shaking, on the other hand, asks the opposite question. Assuming you want to make a cake, what ingredients do you put in the mixing bowl? Instead of excluding dead code, you include only the code you use. This is a more logical approach to the problem of preventing users from downloading code they don't use.

![Dead code elimination removes unused code from a finished result, while tree shaking only pulls in the code that is used](/images/posts/cjs-esm-tree-shaking/01-dead-code-vs-tree-shaking.png)

*An image showing the difference between dead code elimination and tree-shaking (source: [so-so.dev: Tree Shaking과 Module System](https://so-so.dev/web/tree-shaking-module-system/))*

I get the difference between dead-code elimination and tree-shaking. I want to understand in more detail how that plays out in the characteristics of static and dynamic languages. And why does this difference show up in how dead code and tree shaking apply to CommonJS versus ES Modules in a dynamic language like JS? Let's learn a bit more about static and dynamic languages.

## Static languages and dynamic languages

- **Static Languages** - C, C++, Java, Go, Rust
  - Compile time (the stage where code is converted into machine code before the program runs)
  - The compiler analyzes the whole program **before executing the code** and finds errors or performs optimizations ahead of time.
  - Variable types are fixed in advance and the structure of the code is decided, so most information is settled up front.
  - In languages like C++, you have to declare a variable and state its type.
  - 🌟 Through static analysis you can determine before execution whether code won't run or isn't used, so it is possible to identify and remove dead code.
- **Dynamic Languages** - JavaScript, Python, Ruby, PHP
  - Runtime: **the moment the program actually executes**. In dynamic languages, a variable's type and the flow of code are decided while the program runs.
  - A variable's type can change during execution, and part of the code can be newly created and used at runtime.
  - Because of this, writing code is flexible.
  - In JavaScript you don't state a type when declaring a variable. (A higher chance of errors ⇒ the reason TypeScript came about)
  - 🌟 Module-based languages like JS can use the dependency graph to remove unused modules and use only the modules actually needed.

Let's look concretely at how, when using ES Modules in the dynamic language JS, the module dependency graph is traversed and unnecessary modules are removed.

## Inside the ES Modules system

- The ESM system has three phases: **Construct (Construction), Instantiate, and Evaluate**.

![Summary of the three ES Modules phases: Construction, Instantiation, Evaluation](/images/posts/cjs-esm-tree-shaking/02-es-module-phases.png)

*Summary of the three ESM system phases (source: [hacks.mozilla.org: ES modules: A cartoon deep-dive](https://hacks.mozilla.org/2018/03/es-modules-a-cartoon-deep-dive/))*

- **1. Construction**
  - As the first step, it builds a dependency tree to figure out which modules need to be loaded.
  - It names the file that will be the starting point of the graph, then follows the import statements from that starting point to build the dependency tree.
  - Since the files linked by import can't be used by the browser as they are, they are converted into a **Module Record** structure (data holding export and import information).
  - ⇒ In this process it finds and loads every file and performs parsing to convert them into Module Records.

![Dependency tree where main.js imports counter.js and display.js](/images/posts/cjs-esm-tree-shaking/03-module-dependency-graph.png)

*Building a dependency tree from the files linked by import (source: [hacks.mozilla.org: ES modules: A cartoon deep-dive](https://hacks.mozilla.org/2018/03/es-modules-a-cartoon-deep-dive/))*

![Inside a Module Record: ECMAScriptCode, RequestedModules, ImportEntries](/images/posts/cjs-esm-tree-shaking/04-module-record.png)

*Parsing a Module Record (source: [hacks.mozilla.org: ES modules: A cartoon deep-dive](https://hacks.mozilla.org/2018/03/es-modules-a-cartoon-deep-dive/))*

- **2. Instantiation**
  - Converts Module Records into **Module instances**. A Module instance is a combination of two things: code and state.
  - **code**: a series of instructions, a recipe in itself. On its own it can't do anything and needs values to work with.
  - **state**: the actual value of a variable at a given moment. "Memory" is a more accurate way to put it.
  - In other words, it is the process of finding memory space to allocate all the values to be imported, and having both export and import point to that memory.

![A Module Instance consists of code and state](/images/posts/cjs-esm-tree-shaking/05-module-instance-code-state.png)

*Module Instance (code + state) (source: [hacks.mozilla.org: ES modules: A cartoon deep-dive](https://hacks.mozilla.org/2018/03/es-modules-a-cartoon-deep-dive/))*

- **3. Evaluation**
  - Executes the code and **fills the memory with the actual values** of the variables
  - Each phase can be performed individually and asynchronously.

So ESM analyzes and parses its syntax through import and export, allocates the appropriate memory, and uses it. Does that mean CJS doesn't work that way?

## How CommonJS and ES Modules differ in how they work

- CommonJS has a dynamic structure and works synchronously.
- It imports modules with the require() function and exports them with module.exports. The require() function can be called anywhere in the code. It is a way of **fetching the module at the moment that code runs**, and **code execution stops until that module has loaded.**

![CommonJS require() loads lib at run time and performs property lookup](/images/posts/cjs-esm-tree-shaking/06-commonjs-require-property-lookup.png)

*require (source: [so-so.dev: Tree Shaking과 Module System](https://so-so.dev/web/tree-shaking-module-system/))*

Look at the code above. When accessing lib through lib.someFunc, lib is a dynamic value, so a property lookup has to be performed.

- ESM, by contrast, can statically determine information about lib when importing it, so access can be optimized. Unlike CommonJS, export statements must always be at the top level of the ESM module. Also, as a JS standard it supports asynchronous loading in browser environments, which matters because loading modules in the browser doesn't slow down page loading. Just this makes ESM feel optimized for the browser.

![Static analysis is only possible when a module is imported statically, as in import * as lib from 'lib';](/images/posts/cjs-esm-tree-shaking/07-esm-static-analysis.png)

*import / export (source: [so-so.dev: Tree Shaking과 Module System](https://so-so.dev/web/tree-shaking-module-system/))*

### Bindings, Not Values

- CommonJS fetches and uses the value of a module loaded with require at that moment. But because it doesn't point to the same memory, even if the exporting side changes the value, the requiring side can't use the changed value! ⇒ Focused on **Value**.

![In CommonJS, the exported value is copied and passed to the importing side](/images/posts/cjs-esm-tree-shaking/08-cjs-value-copy.png)

*How CJS works (source: [so-so.dev: Tree Shaking과 Module System](https://so-so.dev/web/tree-shaking-module-system/))*

- On the other hand, in ESM both import and export point to the same memory address, so if the exporting side changes the value, the change is reflected on the importing side too. ⇒ Focused on **Binding**. (You can clearly feel why tree shaking is so much easier.)

![In ESM, import and export point to bindings in the same memory](/images/posts/cjs-esm-tree-shaking/09-esm-live-bindings.png)

*How ESM works (source: [so-so.dev: Tree Shaking과 Module System](https://so-so.dev/web/tree-shaking-module-system/))*

## Conclusion

I'm glad I got to see, from a Rollup bundler's point of view, why ESM was chosen. Both why ESM is inherently so much easier to tree-shake, and that it is optimized for the browser. Lately many libraries are built around ESM to follow the standard, but with Webpack and Node.js there are still many cases where CJS can't be left out depending on the version. And I don't think ESM is suitable all the way to server environments either. I looked at it purely from a browser perspective.. In the end, which one is more appropriate depends on each project's requirements and environment, and you can choose accordingly.

---

### References

- [ES modules: A cartoon deep-dive](https://hacks.mozilla.org/2018/03/es-modules-a-cartoon-deep-dive/)
- [CommonJS and ES Module from a Tree Shaking perspective](https://velog.io/@ckstn0777/Tree-Shaking-%EA%B4%80%EC%A0%90%EC%97%90%EC%84%9C%EC%9D%98-CommonJS%EC%99%80-ES-Module)
- [Tree Shaking and the Module System](https://so-so.dev/web/tree-shaking-module-system/)
- [Tree-shaking versus dead code elimination](https://medium.com/@Rich_Harris/tree-shaking-versus-dead-code-elimination-d3765df85c80)
- [How CommonJS is making your bundles larger](https://web.dev/articles/commonjs-larger-bundles?hl=ko)
- [Tree Shaking (webpack.kr)](https://webpack.kr/guides/tree-shaking/)
- [Tree shaking (MDN)](https://developer.mozilla.org/en-US/docs/Glossary/Tree_shaking)
