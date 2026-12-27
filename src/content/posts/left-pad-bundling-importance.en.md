---
id: left-pad-bundling-importance
language: en
title: "The 2016 Left-pad Incident: What Rich Harris (Rollup) Taught Us About Why Bundling Matters"
excerpt: "One 11-line package, left-pad, brought the npm ecosystem to a halt in 2016. Rollup creator Rich Harris's 'one weird trick' to not break the internet explains why you should bundle your code."
category: Engineering
tags:
  - Bundling
  - left-pad
  - npm
  - Rollup
  - Dependency
date: "2024-08-17"
readTime: "12 min read"
imageUrl: ""
ogImage: "/images/posts/left-pad-bundling-importance/01-medium-comment-broke-the-internet.png"
author:
  name: "Nami"
  avatarUrl: ""
  role: "Author"
engagementScore: "0%"
recommendedPostIds:
  - why-vite-js-module-history
  - cjs-esm-tree-shaking
---

> **Note:** This post was originally published in Korean on 2024-08-17 and has been rewritten to support both English and Korean. Original post (Korean only): [https://nami-socket.tistory.com/49](https://nami-socket.tistory.com/49)

[2024.08.10 - [Development Environment] - Why Vite? JS 모듈화의 역사, CJS, ESM, Webpack](https://nami-socket.tistory.com/48)

A while ago, writing about why we should use Vite introduced me to the Rollup library, the history of JavaScript modules, and the concept of bundling. After that post, I wanted to write another one focused on the differences between ES Modules and CommonJS from a tree-shaking perspective. (It's for a talk next Thursday, so I'll probably post it after that.)

I've always liked digging into things like this, whether movies or books...(tmi) That's how concepts expand and stick in my memory.. I think I enjoy visualizing them in my head.

Anyway, while studying, one article caught my eye. It was written on Medium in 2016 by Rich Harris, the creator of Rollup. It's how I came across the left-pad incident, and I wanted to give a brief introduction to it, connecting it to bundling and practicing English along the way.

Let's look at why bundling matters through the left-pad incident and Rich Harris's article.

---

## On March 22, 2016... npm left-pad incident

Software engineer Azer Koçulu had published around 273 packages to npm, one of which was called 'kik'. One day, in a trademark dispute with a company called 'Kik', the company [very rudely asked](https://archive.md/uNeJ3) him to rename the package. Azer refused, negotiations broke down, and Kik asked npm to arbitrate. npm then handed ownership of the kik package name over to Kik. Furious, Azer deleted every package he had ever published to npm in protest.

Like a butterfly effect, this caused an enormous ripple...

Among the deleted packages, **`left-pad`** was used as a dependency by thousands of other pieces of software and had been downloaded more than 15 million times before it was removed. Those included Babel (a transpiler that keeps code compatible with earlier versions), Webpack (a module bundling system), React (Meta's web library), and React Native (Meta's app library), all critical to the JS ecosystem. Major tech companies using them — Meta, PayPal, Netflix, Spotify, and others — took a hit as well. Anyone trying to build or install a JS project failed with a 404 error. Funnily enough, Kik's own developers faced build problems from the deletion too.

On Medium, Azer posted under the title "I've freed my modules" that he had deleted them as a protest against treating every software project as a vehicle for corporate profit. Another developer recreated the left-pad package, but released it as version 1.0.0 while Azer's package was 0.0.3, so people still had problems.

About two hours after the deletion, npm restored a backup and manually republished the original 0.0.3 version, resolving the issue. It also announced a policy preventing deletion of packages that had released more than 24 hours earlier or that had dependents. Developers of open source projects, including Babel, shipped emergency updates to remove the dependency.

The package that threw the internet into chaos for about two hours was only 11 lines long.

```javascript
module.exports = leftpad;
function leftpad (str, len, ch) {
    str = String(str);
    var i = -1;
    if (!ch && ch !== 0) ch = '';
    len = len - str.length;
    while (++i < len) {
        str = ch + str;
    }
    return str;
}
```

You can tell it uses CommonJS through exports. It takes the original string str, the target length len, and the character ch to pad with as parameters. If ch isn't given, it fills with the empty string ''. It pads by the difference between the target length and the original string's length. If that is negative or 0, it is skipped.

It's a package that pads the front of a string to a given length, and it was apparently used when you needed fixed-width digits or wanted to print strings aligned.

This incident made me feel the structure of software built from small, modularized functions, a hallmark of the JavaScript ecosystem. The fallout was so large that developers exchanged many different opinions and heated words; among them, I'd like to share Rich Harris's article, the creator of Rollup. His article summarizes the left-pad incident and goes on to present a way to prevent it. From here on is Harris's article. 👀

## How to not break the internet with this one weird trick

[Original: Rich Harris](https://medium.com/@Rich_Harris/how-to-not-break-the-internet-with-this-one-weird-trick-e3e2d57fee28)

When you write a JavaScript tool or library, you should bundle your code before publishing it.

A few hours ago, Azer freed his collection on npm over a trademark dispute. Among them was an 11-line utility that pads a string with leading zeros (left-pad), which much of the internet deeply depended on — including Babel and other modules that depended on it.

And so the internet broke.

![GitHub comment: This kind of just broke the internet.](/images/posts/left-pad-bundling-importance/01-medium-comment-broke-the-internet.png)

*This kind of just broke the internet.*

![GitHub comment: The problem with "tiny modules" -- so easy to break the whole NPM ecosystem.](/images/posts/left-pad-bundling-importance/02-medium-comment-tiny-modules.png)

*The problem with tiny modules -- it's so easy to break the whole NPM ecosystem.*

![Laurie Voss's tweet](/images/posts/left-pad-bundling-importance/03-laurie-voss-tweet.png)

*The npm co-founder's position: "Un-un-publishing is an unprecedented action that we're taking given the severity and widespread nature of breakage, and isn't done lightly."*

(There are more screenshots of people's anger and disbelief in the original, but I'll leave them out.)

I feel sympathy for everyone involved in this. It's painful for everyone, and especially for Azer (who owes you nothing). Looking at the [GitHub thread](https://github.com/left-pad/left-pad/issues/4), it's infuriating how easily this problem could have been solved.

**Bundle your code, even if it's not for the browser.**

1. left-pad was unpublished.
2. Babel pins specific versions of its dependencies, and one of them was left-pad.
3. When you install Babel, all the packages Babel depends on are installed too. Including their dependencies.
4. With left-pad deleted, older versions of Babel could no longer be installed properly (that is, they broke). Until left-pad was restored.
5. Because of this, many people blamed left-pad's developer Azer for the incident.

The key here is number 3. Suppose that instead of listing all dependencies in package.json, Babel had listed all of its dependencies in a row and published them as a Bundle. (I only mention Babel because it is the biggest victim of the left-pad affair, and it follows the convention. — What I'm arguing is that this convention doesn't actually make sense.)

If it had been done the way I describe, old versions of Babel would have kept working, and the maintainer would have had time to replace things before the next version came out.

To be clear, as the creator of Rollup I of course believe you should bundle your code. But for the purpose of this article it doesn't matter whether you use Rollup, Webpack, Browserify, or something else. — What matters is the idea, not the specific tool.

It turns out there are quite a lot of benefits beyond avoiding the chaos we just experienced.

**Install times get very short.**

Have you ever installed a package with many dependencies through npm3 on a poor connection? With network requests for dependencies of dependencies exploding, it's a terrible experience. Depending on the publisher, you may even download parts you don't need. With no dependencies, installing is a single tar file download and done.

As an unscientific test, roughly how long does it take to freshly install three packages with similar functionality — Rollup, Webpack, and Browserify?

![Terminal output comparing npm install times](/images/posts/left-pad-bundling-importance/04-npm-install-speed-test.png)

*Install time test*

Browserify, with 47 direct dependencies (and of course many of those have their own dependencies), took 26.4 seconds. Webpack, with 15 dependencies, took almost 30 seconds. Rollup has 3 (all for its built-in CLI, which could even be removed) and took less than 5 seconds. That's a much better experience for developers.

Rollup has dependencies too, but rather than having you download them separately, we pre-bundle them before publishing. (Yes, Rollup bundles Rollup.)

Vite does this too..! Pre-bundling with ESBuild, bundling at build time with Rollup!

**It wastes less disk space.**

As a result of the above, not downloading hundreds of transitive dependencies naturally takes up less disk space. Using npm3, Browserify takes 12.2MB across 2,459 entries. Webpack takes 21MB across 3,093 entries! Rollup takes only 2.5MB across 209 entries. (Of course I know these aren't directly comparable. But you get my point.)

**Startup gets faster.**

Node's 'require' is notoriously slow. (Harris can point to require's speed because Rollup uses ES Modules.) Take Babel as the example again. — When Babel 6 shipped, it was restructured into numerous small modules, so it took about 3 seconds to start, which felt completely unusable. Having gotten used to fast builds, that was truly disappointing. Upgrading to npm3 improved it thanks to the flat node_modules structure. But that's also a shame, because npm2 was much faster.

**Your library is more stable.**

If you have a dependency that uses [semver (Semantic Versioning Specification)](https://semver.org/), changes to that dependency will reach your library's users. In theory that's a good thing — users get bug fixes even if you do nothing! — but in practice the chance of problems grows just as much. (If you think semver will prevent that kind of problem, you probably haven't been doing this very long.)

As mentioned above, left-pad being republished with the same code but as 1.0.0, which didn't solve the problem at all, is exactly this case.

**It makes it harder for villains to act like villains.**

Similarly, if downloading your library also downloads its dependencies, you aren't protected from someone on npm taking over one of those dependencies and doing something malicious. This is a real risk.

Reliable sources say many financial institutions refuse to use Node and npm for this reason — it's just too easy to spread malicious code through npm. Shipping bundled code narrows the surface exposed to this kind of attack.

**It doesn't force your users to bundle.**

If your library is suitable for the browser, someone will probably have to bundle it someday. That's where problems can start, because without the right tools and configuration, unexpected issues arise. The PouchDB team found that users of their library struggled with Webpack, because the library was built with Browserify in mind. Eventually they saw the light and started shipping one giant index.js file.

Expecting users to bundle your source code is no different from expecting them to compile ES6/TypeScript/CoffeeScript.. and the like. That's rude. It's the difference between giving someone raw ingredients and giving them a cooked meal. — If you went to a restaurant and ordered a hamburger, you'd be furious to get half a pound of ground beef and a frying pan.

**Yeah, I get it, but you're wrong!**

Some of you now think I've clearly missed the point. Probably for reasons like these:

1. Bundling gets in the way of deduplication. If two of my dependencies (foo and bar) share a third dependency (baz), I don't want baz to appear twice in my code.
2. Aaaaaargh I hate build steps.

You'll notice I probably have no sympathy for the second opinion. I understand where you're coming from, but this is 2016, and there are reasons to work this way. Read [Keith Cirkel's article on using npm run scripts](https://www.keithcirkel.co.uk/how-to-use-npm-as-a-build-tool/) and see whether you still think the build step is too much hassle.

The first objection is more convincing. It isn't an objection to the claim that you must bundle your own code. (For example, if you have several files in lib/ or src/, you should bundle them.) There's something to the argument that you should bundle your dependencies as well as your own code. But that applies only to the browser. In a Node environment, duplicated parts don't matter, and they shouldn't matter to you either. — Disk space is cheap, and sanity is expensive.

In my experience we overestimate the size savings from bundling only at the last moment rather than per package. This is something to weigh per case against the many benefits described above. (That is, you'd think bundling at the end instead of per package would save a lot in disk space and performance, but it doesn't.)

**You've convinced me! Now what should I do?**

Learn to use a module bundler. (I recommend Rollup or JSPM if possible. Webpack or Browserify are fine too.) And use npm's prepublish hook to bundle your code. Tell your friends to do the same.

And stop blaming people like Azer when your code breaks.

---

I'm really glad I found this article. As a follow-up to the bundling post, it was excellent for review. It explained so clearly, tied to a huge incident, why you should bundle every package you depend on. Of course it has to be applied case by case, so in some situations debugging difficulties or build-time drawbacks can appear. It seems worth trying Rollup myself.. I hope to bring a case I can compare next time. I'd never thought this far about bundling, yet I looked things up without noticing time pass and grew even more interested. In the next post, on the differences between ES Modules and CommonJS from a tree-shaking perspective, I'd like for this post to come to mind. Please understand if the translation is awkward; if you want the exact opinion, I recommend reading the original..

### References

- [Rich Harris, How to not break the internet with this one weird trick (Medium)](https://medium.com/@Rich_Harris/how-to-not-break-the-internet-with-this-one-weird-trick-e3e2d57fee28)
- [npm left-pad incident (Wikipedia)](https://en.wikipedia.org/wiki/Npm_left-pad_incident)
- [Kik's request to Azer Koçulu (archive.md)](https://archive.md/uNeJ3)
- [left-pad GitHub issue #4](https://github.com/left-pad/left-pad/issues/4)
- [Keith Cirkel, How to use npm as a build tool](https://www.keithcirkel.co.uk/how-to-use-npm-as-a-build-tool/)
