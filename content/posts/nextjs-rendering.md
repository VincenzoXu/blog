---
title: Next.js 的文章页，究竟在哪台机器上渲染？
description: 沿着这个博客的源码，拆开静态生成、Server Components、缓存、水合与子目录部署。
date: "2026-12-22"
category: 前端面试
topic: React
tags: [Next.js, App Router, 静态部署]
---

如果把这个博客的 `out` 目录放在只会返回文件的静态服务器上，文章还能读，搜索框也能打开。奇怪的是，文章页里明明用到了 `node:fs/promises`。这三个事实放在一起，正好可以把面试里常混用的几个概念拆开。

下面讨论 Next.js 16 的 App Router，例子取自这个博客。涉及缓存默认值的部分按项目当前未启用 `cacheComponents` 的配置解释。

## CSR、SSR、SSG 和 ISR 有什么区别？

先问一句，访客请求到达时，正文已经存在了吗？

| 方式 | 以文章正文为例                         | 需要考虑的成本                     |
| ---- | -------------------------------------- | ---------------------------------- |
| CSR  | 浏览器拿到脚本后再请求并绘制正文       | 首屏依赖脚本与数据请求             |
| SSR  | 服务器收到请求后为这次访问渲染         | 需要运行时，注意响应延迟           |
| SSG  | 构建期间就生成每篇文章                 | 新增内容一般要再构建               |
| ISR  | 复用预渲染结果，按时间或事件触发再生成 | 需要支持再生成的运行环境和缓存策略 |

同一页能混用不同策略。本文正文是提前生成的，站内搜索则等读者打开搜索框才加载索引。只凭页面里有交互，推不出它用了哪种正文渲染方式。

## Server Component 等于 SSR 吗？

Server Component 规定组件代码在哪一侧运行。SSR、SSG 描述的是页面何时生成。这个项目的 `lib/posts.ts` 从文件系统读取文章，页面在服务端组件里调用它。在静态导出模式中，执行这段代码的是构建机器，用户浏览器和静态文件服务器都无需读取源文件。

React 还会生成 RSC Payload，包含服务端组件渲染结果、客户端组件引用和传给它们的数据。初次加载可以先显示 HTML，后续站内导航可使用相应的 RSC 数据更新组件树。把整个文章源码传给客户端组件，即使它来自服务端，内容也会到达浏览器，所以只传交互需要的字段。

## "use client" 写在哪？为什么写了还会报 window 未定义？

把边界放在确实需要 state、事件和浏览器 API 的入口，例如本博客的目录高亮组件。它直接导入的依赖也会进入客户端模块图。服务端父组件可以把已经构建好的内容通过 `children` 传进去，避免交互外壳直接依赖读取文件的模块。

Client Component 首屏仍可能参与预渲染。在组件函数顶层读 `window.innerWidth` 会在构建时出错。单纯的布局变化优先使用 CSS 媒体查询。必须测量元素时，等组件挂载后在 Effect 里读取，并清理监听器。

## 什么是水合？日期为什么可能对不上？

水合（hydration）让浏览器中的 React 接管初始 HTML，建立可交互的组件树。预渲染结果与客户端首次渲染应该一致。假设文章日期是 `2026-09-02`，把它解析成 UTC 零点，再按读者所在地时区格式化，美国西海岸就可能显示前一天。

博客发布日期表示一个日历日期，因此可以直接输出 `<time dateTime={date}>{date.replaceAll("-", ".")}</time>`。如果确实要按访客时区显示时间，先输出稳定值，挂载后再本地化。盲目压掉水合警告会掩盖数据差异。

## [slug] 明明是动态路由，为什么能导成静态文件？

路径参数决定如何匹配 URL。只要构建时能列出参数集合，就能提前生成这些页面。

```tsx
import { notFound } from "next/navigation";
import { listPosts } from "@/lib/posts";

export async function generateStaticParams() {
  return (await listPosts()).map(({ slug }) => ({ slug }));
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = (await listPosts()).find((item) => item.slug === slug);
  if (!post) notFound();
  return <h1>{post.title}</h1>;
}
```

这段最小页面只渲染标题。实际的 `app/posts/[slug]/page.tsx` 还会读取正文、生成目录和元数据。新增一篇源文件后，旧的静态目录不会自动发现它，需要重新构建。未知路径直接访问时，静态主机只能返回已有的文件或 404。

## Markdown 和 MDX 有什么区别？代码高亮需要 MDX 吗？

普通 Markdown 能写标题、列表、链接和围栏代码。表格由这里启用的 GFM 插件支持，目录来自标题节点，代码高亮由 Shiki 在构建期间完成。这些功能都可以用于 `.md`。

MDX 还允许表达式和 JSX。比如写一篇能够直接操作的示例文章，可以在正文嵌入注册好的 React 组件。编译执行 MDX 时应把源文件当作项目代码审查。这里根据扩展名选择解析模式，让 `.md` 里的普通花括号保持为文字。

## 为什么重新请求了接口，页面还是旧的？

开发排查要看数据经过哪些地方。浏览器 HTTP 缓存可能复用响应，客户端路由可能复用先前导航结果，服务端可能缓存数据，最终页面也可能已经在构建时落盘。React 的 `cache` 还能在同一次服务端渲染上下文中复用函数结果，它不提供跨部署的持久存储。

在本项目所用的缓存模型下，不能假定服务端 `fetch` 默认持久缓存。运行在支持的服务端环境时，可显式使用 `cache: "force-cache"` 或 `next: { revalidate: 300 }` 等策略。静态导出后没有负责定时再生成的 Next.js 服务。若 RSS 和正文一起停在旧版本，先查部署的提交和产物，再考虑清浏览器缓存。

## 为什么 GitHub Pages 首页能开，图片和文章却全是 404？

这里有两种非常相似的现场。第一种，首页打开是 README。查看标题、页面正文以及有没有 `_next/static`，可以判断发布出去的到底是哪份文件。此时应检查 Pages 的发布来源和工作流上传的目录。

第二种，首页已经是 Next.js 页面，但站点在 `/blog/`，浏览器请求的图片却从 `/images/` 开始。以斜线开头的地址从域名根目录解析，容易丢失仓库前缀。`next/link` 可以使用框架的 `basePath`，原生链接、图片地址和 `fetch` 则要检查实际 URL，避免遗漏或重复添加。

验证时直接刷新一篇文章，再打开搜索、检查 RSS 和分享图的绝对地址。只从首页点进去一次，容易漏掉静态主机上的深层路径问题。

## 没有 Node 服务，为什么还能访问 search-index.json？

这个博客用构建时可确定结果的 GET Route Handler 生成索引，显式设置 `dynamic = "force-static"`。构建结束，服务器只需返回生成好的 JSON。每个读者拿到的是相同的公开内容。

如果要求按登录用户过滤私有文章，静态文件里就不能提前塞进全部记录，再靠前端隐藏。需要能验证访问权限的服务端，或只把允许公开的数据放进索引。这也是选择部署方式前值得先问的问题。

参考：[Server 与 Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components) · [静态导出](https://nextjs.org/docs/app/guides/static-exports) · [generateStaticParams](https://nextjs.org/docs/app/api-reference/functions/generate-static-params) · [未启用 Cache Components 时的缓存](https://nextjs.org/docs/app/guides/caching-without-cache-components)
