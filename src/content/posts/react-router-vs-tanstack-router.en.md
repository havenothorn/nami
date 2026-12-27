---
id: react-router-vs-tanstack-router
language: en
title: "React Router vs. TanStack Router: A Comparison"
excerpt: "The long-time standard React Router against TanStack Router's type safety and file-based routing. Declarative and code-based routing, loader(), type inference, and TanStack Query integration, tried hands-on."
category: Engineering
tags:
  - React
  - React Router
  - TanStack Router
  - TypeScript
  - Routing
date: "2025-10-26"
readTime: "9 min read"
imageUrl: ""
ogImage: "/images/posts/react-router-vs-tanstack-router/01-tanstack-router-type-error.png"
author:
  name: "Nami"
  avatarUrl: ""
  role: "Author"
engagementScore: "0%"
recommendedPostIds: []
---

> **Note:** This post was originally published in Korean on 2025-10-26 and has been rewritten to support both English and Korean. Original post (Korean only): [https://nami-socket.tistory.com/67](https://nami-socket.tistory.com/67)

I started a new job and have been busy settling in and building a new routine, so it's been a while since I wrote.. (note to self)

Before, I used the default React folder structure with Vite and had plenty of experience with React Router's code-based routing. Then, using Next on a recent project and enjoying file-based routing, where routes are connected automatically to match the file system, made me want something similar in React. That's how I found TanStack Router.

Here I'll compare what I've used before, React Router, with TanStack Router as I apply it.

A caveat: these are impressions from a short period of use, so they may be shallower than TanStack's real potential.

---

## React Router | React's traditional routing

React Router, the essential choice for React routing for years, takes a simple, declarative approach.

Released in 2014, it changed how developers handle navigation in React apps.

> React Router's biggest advantage is its simple API design. You can define routes with React components that fit naturally into your existing app structure. Through browser history integration, it provides smooth navigation like a traditional website while keeping all the benefits of a single-page app.
> *- Stanley Ulili*

Before React Router, you manipulated the browser's history API directly or watched `window.location.hash` to manage page transitions by hand. That was simple, but hard to maintain in complex UI structures.

> Let's treat routing like React components!

### Declarative Routing

React Router lets you define routes declaratively.

```jsx
<Route path="/about" element={<About />} />
```

The route definition itself becomes part of the React component tree, and you declare paths as naturally as you compose a UI.

### Code-based Routing

React Router uses a code-based routing approach. You have to register every route yourself.

```jsx
import { createBrowserRouter, RouterProvider } from 'react-router'
import Home from './pages/Home'
import About from './pages/About'
import ProductList from './pages/products/ProductList'
import ProductDetail from './pages/products/ProductDetail'

const router = createBrowserRouter([
  { path: '/', element: <Home /> },
  { path: '/about', element: <About /> },
  {
    path: '/products',
    element: <ProductsLayout />,
    children: [
      { path: '', element: <ProductList /> },
      { path: ':id', element: <ProductDetail /> },
    ],
  },
])

export default function Router() {
  return <RouterProvider router={router} />
}
```

It is certainly intuitive and easy to read. Because route definitions live inside JS logic, you can create or disable them conditionally.

```javascript
const routes = [
  { path: '/', element: <Home /> },
  user.isAdmin && { path: '/admin', element: <AdminDashboard /> },
].filter(Boolean)
```

It also combines naturally with complex logic such as permission management and authentication.

```javascript
const router = createBrowserRouter([
  {
    path: '/admin',
    element: user.role === 'admin' ? <Admin /> : <Navigate to="/login" />,
  },
  {
    path: '/experiment',
    element: featureFlags.newUI ? <NewUI /> : <OldUI />,
  },
])
```

Code-based routing is a more explicit and flexible approach than file-based routing. Routes can be composed and restricted by dynamic conditions, and you can take in the whole structure at a glance in one file.

I never felt inconvenienced in previous projects. But what happens when the project gets large?

Every time you add a page:

✔️ add an import

✔️ register path + element in the router object

✔️ for nested routes, build a children array underneath

The bigger the service, the more bloated the file becomes, and route management itself turns into a maintenance point.

### TypeScript

It supports TypeScript, but you have to declare the types of `loader`, `useLoaderData`, `params`, `searchParams`, and so on yourself.

```javascript
import { useParams, useSearchParams } from 'react-router-dom'

interface ProductParams {
  productId: string
  categoryId?: string
}

interface ProductSearchParams {
  sort?: 'price' | 'rating' | 'name'
  filter?: string
  page?: number
}

const ProductDetail = () => {
  const params = useParams<ProductParams>()
  const [searchParams] = useSearchParams()

  const sort = searchParams.get('sort') as ProductSearchParams['sort'] // type assertion with as
  const page = parseInt(searchParams.get('page') || '1', 10)
  const filter = searchParams.get('filter') || undefined

  const productId = params.productId! // non-null type assertion

  return (
    <div>
      <h1>Product {productId}</h1>
      <ProductFilters sort={sort} page={page} filter={filter} />
    </div>
  )
}

const navigate = useNavigate()
const handleProductSelection = (id: string) => {
  navigate(`/products/${id}?sort=price&page=1`)
}
```

This works well, but in a large application with a complex route structure, keeping type safety is something the developer has to manage.

### Still a good choice, React Router

It has a low learning curve, fast implementation, and a very solid community and ecosystem. I think it is especially suited to projects that need a simple, explicit routing structure, or where the path structure is fixed, like admin dashboards and internal tools.

But as the project grows and the route structure gets more complex, the burden of maintaining type consistency yourself grows with it.

How does TanStack Router handle large applications?

## TanStack Router | Type safety and great DX

TanStack Router redefines the React routing paradigm around type safety and modern development.

The TanStack Query team built it to solve the routing problems existing routers have, especially TypeScript integration.

### TypeScript-first design

TanStack Router adopts a TypeScript-first design. It blocks type mismatches in the routing structure ahead of time, at compile time.

✔️ Automatically generates type definitions for paths, params, and search queries in `routeTree.gen.ts`

✔️ Guarantees type safety for route params and search params

✔️ Catches errors at compile time, preventing runtime errors

```javascript
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/posts/$postId')({
  component: PostPage,
})
```

```javascript
import { Link } from '@tanstack/react-router'

export function Home() {
  return (
    <Link to="/posts/123" />
    // if you write /post/ here instead, it is a type error
  )
}
```

For example, when a route exists as `/posts/$postId` and the developer accidentally uses `/post/...`, it errors immediately.

![Example of a TanStack Router type error](/images/posts/react-router-vs-tanstack-router/01-tanstack-router-type-error.png)

*Example of a TanStack Router type error*

```javascript
import { useRouter } from '@tanstack/react-router'

function GoButton() {
  const router = useRouter()
  return (
    <button
      onClick={() =>
        router.navigate({
          to: '/products/$productId',     // compile error on a typo or missing path
          params: { productId: '123' },   // error when a required param is missing
        })
      }
    >
      Go
    </button>
  )
}
```

Because the whole route structure is modeled as types, mistakes are caught right away. (We'll look at the generated `routeTree.gen.ts` file further below.)

### loader()

TanStack Router's `loader()` function lets you load data before a route renders. React Router also supports the same pattern through the Data API added in v6.4. But the biggest difference is **type inference**.

With TanStack Router, the type of the data returned from `loader()` is inferred automatically and passed down to the component.

```javascript
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/products/')({
  loader: async () => {
    return { products: await fetchProducts() }
  },
  component: ({ useLoaderData }) => {
    const { products } = useLoaderData() // type inferred automatically
    return <ProductList products={products} />
  },
})
```

## File-based Routing

Like Next.js, it generates routes automatically from the folder structure. Adding a file to the `/routes` folder creates a new page. (It's no exaggeration to say this is why I picked it.)

```javascript
import { createRootRoute, Outlet } from '@tanstack/react-router';

export const Route = createRootRoute({
  component: () => (
    <div>
      <Navigation />
      <main>
        <Outlet />
      </main>
      <Footer />
    </div>
  ),
});
```

```javascript
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/')({
  component: HomePage,
});
```

### Natural integration with TanStack Query

TanStack Router was made by the TanStack Query team, and the integration is remarkably natural.

Query caching, prefetching, and data synchronization logic connect smoothly inside the router's loader or beforeLoad.

```javascript
import { createFileRoute } from '@tanstack/react-router'
import { PostDetail } from '../pages/PostDetail'
import { fetchPost } from '../lib/api'

export const Route = createFileRoute('/posts/$postId')({
  loader: async ({ params, context }) => {
    const { queryClient } = context
    return queryClient.ensureQueryData({
      queryKey: ['post', params.postId],
      queryFn: () => fetchPost(params.postId),
    })
  },
  component: PostDetail,
})
```

```javascript
import { useParams } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { fetchPost } from '../lib/api'

export function PostDetail() {
  const { postId } = useParams()
  const { data: post, isLoading } = useQuery({
    queryKey: ['post', postId],
    queryFn: () => fetchPost(postId),
  })

  if (isLoading) return <p>Loading...</p>
  return <h1>{post?.title}</h1>
}
```

### How does type checking happen at compile time?

It starts with the `routeTree.gen.ts` file.

1. `@tanstack/router-plugin` watches the `routes/` folder, analyzes the whole route tree, and generates `routeTree.gen.ts` with the type information.
2. When you add, move, or rename a file, it is regenerated immediately, so it is always up to date.
3. When the app creates the router, it loads this type information.

```javascript
import { createRouter } from '@tanstack/react-router'
import { routeTree } from './routeTree.gen'

export const router = createRouter({ routeTree })
```

Thanks to this process, TanStack Router stops wrong paths, missing params, and malformed query structures completely at the compile step.

---

## Closing thoughts

Applying TanStack Router for the first time after only using React Router, I got a strong impression of a tool focused on developer experience — much like the shift I felt going from Express to Nest.js.

TypeScript is now inseparable from React development, and it feels natural for routing to follow that current. Above all, I liked the philosophy of preventing side effects at the compile step and securing stability at the type level.

I haven't used it long enough for a deep evaluation, but even this short time let me feel the strengths of type-based routing.

In short, React Router is a fully competitive tool with a solid ecosystem and steady updates. But as scale grows, looking at it from a maintenance perspective, TanStack Router can be a much stronger alternative.

Above all, reducing the points a developer has to manage — isn't that answering the biggest need..?

I'm excited to see how the TanStack team evolves next, and how it extends into a full-stack framework like TanStack Start.

These are still clumsy notes, but I want to revisit this topic after getting more experience.

Thanks for reading after so long!!!!!!

### References

- [TanStack Router vs React Router (Better Stack)](https://betterstack.com/community/comparisons/tanstack-router-vs-react-router/)
- [doctorfeel.tistory.com/445](https://doctorfeel.tistory.com/445#google_vignette)
- [React.js와 TanStack Router로 Next.js에서 벗어나기 (Velog)](https://velog.io/@cjhlsb/React.js%EC%99%80-TanStack-Router%EB%A1%9C-Next.js%EC%97%90%EC%84%9C-%EB%B2%97%EC%96%B4%EB%82%98%EA%B8%B0)
- [TanStack Router React Overview](https://tanstack.com/router/latest/docs/framework/react/overview)
