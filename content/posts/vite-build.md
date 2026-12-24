---
title: 从 webpack 迁到 Vite，开发服务器做了什么？
description: 跟着一次模块请求读 Vite 8 的源码，再用资源路径、环境变量和懒加载检验迁移结果。
date: "2026-11-08"
category: 前端面试
topic: 工程化
tags: [Vite, 依赖预构建, ESM, HMR]
---

「Vite 为什么快」有个很好的追问。假设终端两百毫秒就显示了服务地址，但浏览器还要几秒才能看到报表，这两段时间都花在哪了？

可以先把秒表停在三个位置：开发服务器开始监听、首个路由可交互、保存文件后浏览器出现变化。这三个数字分别对应启动、首次加载和增量更新，优化方法也不同。下面以 **Vite 8 的默认开发模式** 为例。

## Vite 和 webpack 的开发流程差在哪里？

典型的 webpack 开发配置从入口递归分析依赖，生成可以提供给浏览器的初始 bundle，后续修改再增量编译。Vite 开发时利用浏览器原生 ES 模块能力，应用源码可以随着浏览器请求按需转换。只访问首页时，许多通过动态导入加载的其他路由无需立刻处理。

这个差异把一部分工作移到了第一次打开页面的时候。入口静态导入一个很大的组件库、某个插件每次转换都扫描磁盘，或者模块之间存在很深的串行依赖，都会拖慢首屏。

实际比较时，要说明 webpack 是否开启持久缓存、懒编译，以及 Vite 的依赖缓存是否已经预热。拿一方第二次运行和另一方首次运行作比较，很难说明框架本身带来了多少变化。

## 浏览器不认识 TypeScript 和裸模块名，代码怎么跑起来？

在 `index.html` 里放一个入口。

```html
<div id="app"></div>
<script type="module" src="/src/main.ts"></script>
```

入口使用一个本地模块和一个 npm 依赖。

```ts
import { createApp } from "vue";
import App from "./App.vue";

const root: string = "#app";
createApp(App).mount(root);
```

浏览器请求 `/src/main.ts` 时，开发服务器会移除类型语法，把 `"vue"` 这种裸模块名改写成浏览器可请求的 URL。随后浏览器根据返回的导入语句继续加载依赖。配置好 Vue 插件后，`.vue` 文件也会被编译为浏览器可以执行的模块。

打开 Network，点开 `main.ts` 的 **Response** 就能对照源文件看差异。URL 可以保留 `.ts` 后缀，响应里的内容已经是 JavaScript。Vite 默认只做类型语法转换，Vue 项目通常另跑 `vue-tsc --noEmit` 检查类型。

## 既然支持原生 ESM，为何还要预构建依赖？

有两个问题靠浏览器逐个请求模块不容易解决。

1. 有的依赖仍以 CommonJS 或 UMD 发布，需要转换成能通过 ESM 导入的形式。
2. 有的 ESM 包从一个入口重新导出大量小文件。只导入一个函数，也可能产生许多模块请求。预构建可以合并一部分请求。

Vite 会发现依赖并缓存优化结果。默认磁盘缓存通常位于 `node_modules/.vite`，锁文件内容和相关配置变化都可能导致重新优化。浏览器还会缓存已经优化过的依赖。

如果本地调试一个链接进来的包，改动后页面仍在跑旧代码，可以先确认请求究竟落在源码还是预构建文件上。确实命中旧缓存时，再临时禁用浏览器缓存，并运行下面的命令重新优化。

```bash
pnpm exec vite --force
```

如果某个依赖靠插件动态注入，启动扫描时看不到它，第一次访问特殊路由才触发重新优化，可以尝试把它放进 `optimizeDeps.include`。这个配置主要针对开发阶段，不直接决定生产包怎么拆。

## 「开发用 esbuild，生产用 Rollup」现在还能这么回答吗？

这句话需要加版本号，并进一步区分依赖预构建和源码转换。

| 环节                 | Vite 7 常规版本的默认工具 | Vite 8 的默认工具 |
| -------------------- | ------------------------- | ----------------- |
| 开发时依赖预构建     | esbuild                   | Rolldown          |
| 常规 TypeScript 转换 | esbuild                   | Oxc Transformer   |
| 生产环境模块打包     | Rollup                    | Rolldown          |

旧项目还可能安装过 `rolldown-vite` 预览包。面试里说明项目的锁文件版本、插件和自定义转换步骤，能避免把不同阶段的实现混在一起。

生产构建仍然需要考虑请求数量、异步拆分、未使用代码和浏览器缓存。开发时按模块请求便于增量更新，线上则往往要减少首次加载的网络往返。同一个项目在两个阶段做出不同选择很合理。

## 保存一个文件，Vite 怎样确定哪些地方需要热更新？

开发服务器维护模块之间的导入关系。文件变化时，它沿着「谁导入了这个模块」向上查找能够接收更新的边界，通过 WebSocket 通知客户端。浏览器重新请求相关模块，通常能看到带时间戳的 URL。没有合适的接收边界时，页面可能整页刷新。

可以不用框架，手写一个接收格式化函数更新的小例子。假设 `format.js` 导出了 `formatAmount`。

```js
import { formatAmount } from "./format.js";

const cell = document.querySelector("#amount");
cell.textContent = formatAmount(1234);

if (import.meta.hot) {
  import.meta.hot.accept("./format.js", (updated) => {
    if (updated) cell.textContent = updated.formatAmount(1234);
  });
}
```

改动 `format.js` 后，这段回调用新模块重新计算了文本。只接收更新却不重新渲染，屏幕上的旧字符串不会自己变化。

若模块创建了轮询、监听器或图表实例，还要安排清理，例如使用 `import.meta.hot.dispose`。Vue 单文件组件的常见热更新逻辑由框架插件接入，业务代码一般无需重复实现。

## 想读 Vite 源码，第一条调用链从哪儿找？

我会拿上面的 `/src/main.ts` 做一次可复现的跟踪，先选定 v8.0.0 标签，避免在不同版本间来回跳转。

1. 在 `packages/vite/src/node/server/middlewares/transform.ts` 中找到 `transformMiddleware`，看请求满足什么条件才会交给 `environment.transformRequest`。
2. 进入 `packages/vite/src/node/server/transformRequest.ts`，先看同一请求是否已在处理中，再看缓存和模块 ID 的解析。
3. 追到加载与转换阶段，观察 `load` 从插件或文件系统获得什么，`transform` 又改写了什么。不同插件可以分别负责语法转换、单文件组件和导入分析。

可以在第二步打两次断点。第一次请求看完整流程，第二次不改文件就刷新，看看代码在哪一层提前返回。如果第二次压根没到服务端，先检查浏览器缓存。这比试图一次看完所有插件更能解释页面里的现象。

## webpack 配置迁到 Vite 时，哪些地方容易漏？

| 旧项目里的用法                 | 迁移时检查什么                                  |
| ------------------------------ | ----------------------------------------------- |
| `HtmlWebpackPlugin` 注入入口   | 把 HTML 作为入口，为脚本声明 `type="module"`    |
| `resolve.alias`                | Vite 的别名、编辑器路径映射和测试工具保持一致   |
| `require.context` 批量收集模块 | 用 `import.meta.glob`，确认需要同步还是懒加载   |
| `process.env.VUE_APP_API`      | Vue CLI 项目可迁为 `import.meta.env.VITE_API`   |
| `devServer.proxy`              | 开发期改用 `server.proxy`，另行确认生产反向代理 |
| `output.publicPath`            | 配置 `base`，并同步检查前端路由的根路径         |

例如一个报表系统原来通过文件夹自动注册页面，改用下面的方式时要注意返回值。

```js
const pages = import.meta.glob("./reports/*.vue");

async function openReport(name) {
  const load = pages["./reports/" + name + ".vue"];
  if (!load) throw new Error("找不到对应报表");
  const mod = await load();
  return mod.default;
}
```

glob 模式必须能在构建时静态识别。默认结果中的每个值都是加载函数，调用时返回 Promise。如果旧调用方要求立即拿到组件，可以评估 `{ eager: true }`，代价是匹配模块会变成静态导入，首屏可能因此变重。

## 为什么开发环境正常，部署到子目录就白屏？

假设线上地址是 `https://example.com/reports/`，可以先明确资源前缀。

```js
// vite.config.js
import { defineConfig } from "vite";

export default defineConfig({
  base: "/reports/",
});
```

然后按网络面板里的第一条失败请求分类。

- JS 请求到了域名根路径。检查 `base` 和源码中写死的绝对路径。运行时拼接公共资源地址时可以使用 `import.meta.env.BASE_URL`。
- JS 请求状态码是 200，响应却是 HTML。可能是服务器把缺失的静态文件也回退到了首页，检查部署目录与路由回退规则。
- 首页正常，刷新 `/reports/detail/42` 却 404。检查 history 路由的基路径，以及服务器能否把页面导航回退到应用入口。
- 页面加载正常，接口地址错了。检查构建使用的 mode 与对应环境文件。自定义的 `VITE_` 变量默认在客户端可见，且以字符串形式读取，`"false"` 在条件判断中仍为真。

本地 `vite preview` 适合验收构建产物。正式反向代理、缓存规则和子路由刷新还要在真实部署环境验证。

## 怎样判断一次 Vite 重构值得上线？

选一条能暴露问题的业务流程。打开报表、切换筛选、跳到明细、刷新页面、再导出文件。把同一个提交中的两套构建结果放在相同机器、相同网络条件下跑。

| 要回答的问题             | 怎样测                                               |
| ------------------------ | ---------------------------------------------------- |
| 本地启动是否更快         | 分开记录首次启动和已有缓存的启动时间                 |
| 是否把耗时推迟到了浏览器 | 从导航开始量到报表第一行可交互，接口用固定数据       |
| 热更新是否保留状态       | 输入筛选条件，分别修改样式、模板和业务模块           |
| 上线有没有额外成本       | 比较 CI 总时长、首屏传输大小、请求数量与异步路由错误 |

每项重复几轮，保留中位数与慢样本。若启动快了，但首屏慢得更多，就回到请求瀑布图检查串行导入和耗时插件。若只在某条旧路由上失败，保留旧构建的发布入口，先修兼容问题再切换。

---

延伸阅读：[Vite 8 迁移指南](https://vite.dev/guide/migration)、[依赖预构建](https://vite.dev/guide/dep-pre-bundling)、[HMR 接口](https://vite.dev/guide/api-hmr)、[v8.0.0 的请求转换源码](https://github.com/vitejs/vite/blob/v8.0.0/packages/vite/src/node/server/transformRequest.ts)。
