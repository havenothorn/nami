---
id: cjs-esm-tree-shaking
language: ko
title: "CommonJS와 ES Modules의 Tree-shaking, 왜 ES Modules인가?"
excerpt: "Tree-shaking이란 무엇이고 왜 정적 언어에서 더 쉬운지, ES Modules의 구성·인스턴스화·평가 3단계와 CommonJS의 값 복사 vs ESM의 바인딩 차이를 통해 왜 ESM이 Tree-shaking에 유리한지 정리합니다."
category: Engineering
tags:
  - Tree Shaking
  - CommonJS
  - ES Modules
  - Bundling
  - JavaScript
date: "2024-09-11"
readTime: "7 min read"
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

> **안내:** 이 글은 2024-09-11에 한국어로 처음 게시되었으며, 한국어와 영어를 모두 지원하도록 다시 작성되었습니다. 원문 (한국어만 지원 / Korean only): [https://nami-socket.tistory.com/50](https://nami-socket.tistory.com/50)

[2024.08.10 - Why Vite? JS 모듈화의 역사, CJS, ESM, Webpack](https://nami-socket.tistory.com/48)

[2024.08.17 - 2016, Left-pad 사건에 대한 Rich Harris(Rollup)의 글로 알아보는 번들링의 중요성](https://nami-socket.tistory.com/49)

위 글과 함께 차례대로 보게 된다면 더욱 이해가 잘 될 것이다.

이전 글에서 ES Modules에 비해 CommonJS의 단점으로 Tree-shaking이 어렵다는 점을 꼽았다. 단순히 import와 require만이 차이점은 아닐 것이다. 정확히 어떤 이유로 그렇게 말을 하는지, 동작 방식을 파헤쳐보면서 이유를 알아보자.

## Tree-shaking의 정의와 역사

- 코드를 최적화할 때 적용되는 **쓸모없는 코드 제거** 기술이다. 단일 라이브러리에 대한 dead-code 제거 기법과 대조된다.
- **dead-code 제거**: 주로 실행되지 않는 코드를 제거, 코드의 세부적인 부분.
  - ex) 조건문에서 항상 false인 분기, 변수 할당 후 사용되지 않는 경우, 반복문에서 반복하지 않는 코드 등
  - **컴파일러 수준에서 코드 최적화를 위해 이루어지는 경우**가 많다.
  - ⇒ 상대적으로 작은 영향, 정적 언어에서 많이 사용(C, C++, Java)
- **Tree-shaking**: **모듈 수준**에서 **모듈 전체를 대상**으로 사용되지 않는 코드를 제거. import/export와 같은 모듈의 구조를 분석해 사용되지 않는 코드를 제거한다. **번들링 과정**에서 이루어짐
  - ⇒ 전체 번들 크기 감소, 더 큰 영향, 동적 언어에서 특히 중요(JavaScript, Python)
- 동적 언어에서의 dead-code 제거는 정적 언어에서보다 더욱 어려운 문제였다.
  - Tree-shaking은 1990년대 LISP(동적 언어)에서 처음 언급되었다. (프로그램의 모든 가능한 실행 흐름은 함수 호출 트리로 표현할 수 있으므로 호출되지 않는 함수를 제거할 수 있다는 아이디어)
  - 이후 2010년대에 특히 JavaScript 모듈 번들러에서 널리 사용되기 시작했다. (Rich Harris의 Rollup)
  - Rich Harris의 설명을 들으면 훨씬 명확하게 이해할 수 있다. 그는 Dead code elimination과 Tree shaking은 같은 목표를 갖고 있더라도 둘은 서로 다르다고 말한다.

> 계란을 깨서 내용물을 쏟아내는 대신, 계란을 믹싱 볼에 넣고 깨서 케이크를 만들었다고 상상해 보세요. 케이크를 오븐에서 꺼낸 후, 계란 껍질 조각을 제거해야 하지만, 꽤 까다로워서 계란 껍질의 대부분이 그대로 남게 됩니다. 죽은 코드 제거는 완성된 제품을 가져와서 원치 않는 부분을 불완전하게 제거하는 것으로 구성됩니다.
>
> 반면에 Tree-shaking은 정반대의 질문입니다. 즉, 케이크를 만들고 싶다고 가정했을 때 믹싱 볼에 어떤 재료를 넣어야 할까요? dead-code를 제외하는 대신 쓰는 코드만 포함하는 것입니다. 이는 사용자가 사용하지 않는 코드를 다운로드하지 못하도록 방지하는 문제에 대한 보다 논리적인 접근 방식입니다.

![Dead code elimination은 완성된 결과에서 쓰지 않는 코드를 지우고, Tree Shaking은 처음부터 쓰는 코드만 모은다](/images/posts/cjs-esm-tree-shaking/01-dead-code-vs-tree-shaking.png)

*Dead code 제거와 Tree-shaking의 차이를 보여주는 이미지 (출처: [so-so.dev: Tree Shaking과 Module System](https://so-so.dev/web/tree-shaking-module-system/))*

Dead-code 제거와 Tree-shaking의 차이는 알겠다. 그것이 정적 언어와 동적 언어의 특징에서 어떻게 작용하는지 좀 더 자세히 알고 싶다. 그리고 동적 언어인 JS에서 Dead code와 Tree shaking의 차이가 CommonJS와 ES Modules에서 어떻게 적용되기에 이런 차이점이 있다고 말하는 걸까? 정적 언어와 동적 언어에 대해 좀 더 알아보자.

## 정적 언어와 동적 언어

- **정적 언어 (Static Languages)** - C, C++, Java, Go, Rust
  - 컴파일 타임(프로그램을 실행하기 전에 코드 ⇒ 기계어로 변환되는 단계)
  - 컴파일러가 **프로그램 코드를 실행하기 전**, 코드 전체를 분석하고 미리 오류를 찾거나 최적화를 수행.
  - 변수 타입이 미리 고정되고 코드의 구조도 결정되기에 대부분의 정보가 미리 확정된다.
  - C++ 같은 언어에서는 변수를 선언하고 타입을 명시해야 한다.
  - 🌟 정적 분석을 통해 해당 코드가 실행되지 않거나 사용되지 않는지를 시행 전에 분석하여 실행할 수 있기에 dead code를 식별하고 제거하는 것이 가능한 것이다.
- **동적 언어 (Dynamic Languages)** - JavaScript, Python, Ruby, PHP
  - 런타임: **프로그램이 실제로 실행되는 순간**. 동적 언어에서는 프로그램이 실행될 때 변수의 타입이나 코드의 흐름이 결정된다.
  - 변수의 타입도 실행 중에 바뀔 수 있고, 코드의 일부를 실행 중에 새로 생성해서 사용할 수도 있다.
  - 위에 따라서 코드 작성이 유연하다.
  - JavaScript에서는 변수를 선언할 때 타입을 명시하지 않는다. (오류 발생 가능성이 높다 ⇒ 타입스크립트가 나온 이유)
  - 🌟 JS와 같은 모듈 기반 언어는 의존성 그래프를 통해 사용되지 않는 모듈을 제거하고 실제 필요한 모듈만 사용할 수 있다.

동적 언어인 JS에서 ES Module을 사용할 때 모듈의 의존성 그래프를 어떻게 탐색하는지, 필요 없는 모듈을 제거하는 방식을 구체적으로 알아보자.

## ES Modules 시스템 파헤치기

- ESM 시스템은 **구성, 인스턴스화, 평가** 세 단계로 이루어진다.

![ES Modules의 Construction, Instantiation, Evaluation 세 단계 요약](/images/posts/cjs-esm-tree-shaking/02-es-module-phases.png)

*ESM 시스템 3단계 요약 (출처: [MDN / hacks.mozilla.org: ES modules: A cartoon deep-dive](https://hacks.mozilla.org/2018/03/es-modules-a-cartoon-deep-dive/))*

- **1. 구성**
  - 가장 첫 단계로 로드해야 하는 모듈을 파악하기 위해 종속성 트리를 구성한다.
  - 그래프의 시작점이 될 파일을 명시하고, 시작점에서 import 문을 따라가며 종속성 트리를 생성한다.
  - import로 연결된 파일 자체는 브라우저가 사용할 수 없으므로 **Module Record**(export, import 정보가 담긴 데이터) 구조로 변환한다.
  - ⇒ 이 과정에서 모든 파일을 찾아서 load하고, Module Record로 변환하기 위해 구문분석(Parsing)을 수행한다.

![main.js가 counter.js와 display.js를 import하는 종속성 트리](/images/posts/cjs-esm-tree-shaking/03-module-dependency-graph.png)

*import로 연결된 파일들로 종속성 트리를 구성 (출처: [hacks.mozilla.org: ES modules: A cartoon deep-dive](https://hacks.mozilla.org/2018/03/es-modules-a-cartoon-deep-dive/))*

![Module Record의 내부 구조(ECMAScriptCode, RequestedModules, ImportEntries)](/images/posts/cjs-esm-tree-shaking/04-module-record.png)

*Module Record 구문 분석 (출처: [hacks.mozilla.org: ES modules: A cartoon deep-dive](https://hacks.mozilla.org/2018/03/es-modules-a-cartoon-deep-dive/))*

- **2. 인스턴스화**
  - Module Records를 **Module instance**로 변환한다. Module instance는 code와 state라는 두 가지를 결합한 상태이다.
  - **code**: 그 자체로 일련의 지침, 레시피. 그 자체로는 아무것도 할 수 없고 사용할 값이 필요하다.
  - **state**: 특정 시점에서의 변수의 실제 값. 메모리라고 표현하는 게 좀 더 정확하다.
  - 즉 import할 모든 값을 할당할 메모리 공간을 찾는 과정이고, export/import 모두 해당 메모리를 가리키도록 한다.

![Module Instance는 code와 state로 이루어진다](/images/posts/cjs-esm-tree-shaking/05-module-instance-code-state.png)

*Module Instance (code + state) (출처: [hacks.mozilla.org: ES modules: A cartoon deep-dive](https://hacks.mozilla.org/2018/03/es-modules-a-cartoon-deep-dive/))*

- **3. 평가**
  - 코드를 실행하여 변수의 **실제 값으로 메모리를 채우는 과정**
  - 각 단계는 개별적으로, 또 비동기적으로 수행될 수 있다.

ESM이 import, export를 통해 구문을 분석하고 파싱하여 적절한 메모리를 할당하고 사용한다는 것은 알겠다. 그럼 CJS는 저 방식이 아니라는 말인가?

## CommonJS와 ES Modules의 동작 방식 차이

- CommonJS는 동적 구조를 갖고 있으며 동기적으로 동작한다.
- require() 함수를 사용하여 모듈을 가져오고, module.exports를 사용하여 모듈을 내보낸다. require() 함수는 코드의 어느 위치에서든 호출할 수 있다. 해당 코드가 실행될 때 **그 순간에 모듈을 가져오는 방식**, 그리고 **해당 모듈이 로드될 때까지 코드 실행은 중단된다.**

![CommonJS의 require()는 실행 시점에 lib를 불러와 property lookup을 수행한다](/images/posts/cjs-esm-tree-shaking/06-commonjs-require-property-lookup.png)

*require (출처: [so-so.dev: Tree Shaking과 Module System](https://so-so.dev/web/tree-shaking-module-system/))*

위의 코드를 보자. lib.someFunc를 통해 lib에 접근할 때, lib는 동적인 값이기 때문에 property lookup을 수행해야 한다.

- ESM은 이와 반대로 lib를 가져올 때 lib의 정보를 정적으로 파악할 수 있기 때문에 access를 최적화할 수 있다. CommonJS와 달리 export문은 무조건 ESM 최상위 레벨에만 위치할 수 있다. 또한 JS 표준으로 브라우저 환경에서 비동기 로드를 지원하기에 브라우저에서 모듈을 로드할 때 페이지 로딩 속도를 저하시키지 않기 때문에 중요하다. 이것만 보아도 ESM이 브라우저에 최적화되어 있다고 느껴진다.

![import * as lib from 'lib';처럼 정적으로 모듈을 불러올 때만 정적 분석이 가능하다](/images/posts/cjs-esm-tree-shaking/07-esm-static-analysis.png)

*import / export (출처: [so-so.dev: Tree Shaking과 Module System](https://so-so.dev/web/tree-shaking-module-system/))*

### Bindings, Not Values

- CommonJS는 require로 로드한 모듈의 값을 그 순간에 불러와 사용한다. 그런데 이는 같은 메모리를 바라보지 않아서 export 된 쪽에서 값을 변경해도 require한 쪽에서는 변경된 값으로 사용할 수 없다! ⇒ **Value**에 초점을 맞춘 것.

![CommonJS에서는 export한 값이 복사되어 import한 쪽에 전달된다](/images/posts/cjs-esm-tree-shaking/08-cjs-value-copy.png)

*CJS 동작 방식 (출처: [so-so.dev: Tree Shaking과 Module System](https://so-so.dev/web/tree-shaking-module-system/))*

- 반면, ESM은 import와 export 모두 같은 메모리 주소를 바라보고 있어서 export한 곳에서 값을 변경하면 import한 곳에서도 변경한 값이 반영된다. ⇒ **Binding**에 초점을 맞춘 것. (Tree shaking이 훨씬 수월한 이유가 확실하게 느껴진다.)

![ESM에서는 import와 export가 같은 메모리의 바인딩을 가리킨다](/images/posts/cjs-esm-tree-shaking/09-esm-live-bindings.png)

*ESM 동작 방식 (출처: [so-so.dev: Tree Shaking과 Module System](https://so-so.dev/web/tree-shaking-module-system/))*

## 결론

Rollup 번들러 관점에서 보았을 때 ESM을 선택한 이유를 알게 되었기에 좋았다. ESM이 Tree-shaking에 훨씬 수월할 수밖에 없는 점. 브라우저에 최적화되었다는 점 또한. 최근에 표준에 맞게 ESM을 기준으로 만들어지는 라이브러리도 많지만 Webpack, Node.js의 경우 여전히 버전에 따라 CJS를 빼놓을 수 없는 경우가 많다. 그리고 서버 환경에서까지 ESM이 적절하지는 않을 것 같다. 오로지 브라우저 관점으로 바라보았다.. 결국 어느 것이 더욱 적절한지는 각 프로젝트의 요구사항과 환경에 따라 달라질 것이고 그에 따라 선택하면 된다.

---

### 참고 자료

- [ES modules: A cartoon deep-dive](https://hacks.mozilla.org/2018/03/es-modules-a-cartoon-deep-dive/)
- [Tree Shaking 관점에서의 CommonJS와 ES Module](https://velog.io/@ckstn0777/Tree-Shaking-%EA%B4%80%EC%A0%90%EC%97%90%EC%84%9C%EC%9D%98-CommonJS%EC%99%80-ES-Module)
- [Tree Shaking과 Module System](https://so-so.dev/web/tree-shaking-module-system/)
- [Tree-shaking versus dead code elimination](https://medium.com/@Rich_Harris/tree-shaking-versus-dead-code-elimination-d3765df85c80)
- [CommonJS가 번들을 더 크게 만드는 방법](https://web.dev/articles/commonjs-larger-bundles?hl=ko)
- [Tree Shaking (webpack.kr)](https://webpack.kr/guides/tree-shaking/)
- [Tree shaking (MDN)](https://developer.mozilla.org/en-US/docs/Glossary/Tree_shaking)
