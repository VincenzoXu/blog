---
title: webpack 如何打包，又如何只更新一行样式？
description: 用一页报表串起 loader、plugin、Babel、热更新和代码分割，再查一次生产环境丢样式的问题。
date: "2026-10-21"
category: 前端面试
topic: 工程化
tags: [webpack, Babel, HMR]
---

假设一个报表页只导入了三样东西：一份样式、一个请求函数、一个点击后才需要的导出工具。开发时改样式，表单里的筛选条件能保留。上线时，同一份源码又要变成可以长期缓存的文件。以 webpack 5 为例，沿着这两个过程拆开看。

## 问到前端工程化，该从哪里讲起？

能从一条需求说起。比如「同事拉下仓库后，要能复现线上问题」。

- 用锁文件和运行时版本固定依赖环境，让本地与 CI 使用一致的安装方式。
- 在提交与构建环节执行格式、类型、测试和生产构建检查，错误可以定位到具体环节。
- 发布时记录提交编号和产物清单，让监控错误能对应回源码，也能找到可回滚的版本。

webpack 负责其中的模块处理和资源构建。若面试官追问某次构建为什么变慢，可以顺着安装、类型检查、模块转换、压缩和上传分别计时，先判断时间花在哪一步。

## 从入口到浏览器，中间经历了什么？

假设入口文件里有这些代码。

```js
import "./report.css";
import { loadRows } from "./api.js";

const rows = await loadRows();
document.querySelector("#export").onclick = async () => {
  const { exportCsv } = await import("./csv.js");
  exportCsv(rows);
};
```

以上写法假设入口作为 ESM 处理且支持顶层 `await`。实际页面还应给加载失败提供重试入口。

webpack 从 `entry` 出发，解析路径、读取资源、调用匹配的 loader，再分析转换结果中的依赖，逐步建立模块图。生成产物时，它会结合入口、异步导入和优化策略，把模块组织进不同的 chunk，最后输出 JS、CSS、图片等资源。

**模块、chunk 和文件不必一一对应。** 几十个模块可能被编进同一个 chunk，配合 CSS 抽取插件，同一个 chunk 也可能关联一个 JS 文件和一个 CSS 文件。

## Loader 和 plugin 到底有什么区别？

拿样式来说，`css-loader` 处理 CSS 中的 `@import` 和 `url()` 等依赖，`style-loader` 让运行时把样式放进页面。到了生产环境，可能需要把多个模块里的 CSS 汇总成独立文件，这类跨模块、涉及输出阶段的工作可以由插件配合 loader 完成。

| 问题         | Loader                       | Plugin                                      |
| ------------ | ---------------------------- | ------------------------------------------- |
| 在哪里配置   | `module.rules`               | `plugins`                                   |
| 主要处理什么 | 当前模块的输入与转换结果     | 构建过程中的事件、模块和产物等              |
| 怎么接入     | 导出转换函数，支持同步或异步 | 通过 `apply(compiler)` 注册钩子             |
| 例子         | `babel-loader`、`css-loader` | `HtmlWebpackPlugin`、`MiniCssExtractPlugin` |

常见追问是执行顺序。`use: ["style-loader", "css-loader"]` 的普通转换阶段从右向左执行。loader 另有可选的 `pitch` 阶段，方向相反，提前返回结果还会跳过部分流程。插件的执行时机由注册的钩子决定，不能直接把 loader 的顺序套上去。

## 常用配置各自解决哪一个问题？

下面是一份用于说明的开发配置，假设已经安装对应依赖，并且页面有 HTML 容器。

```js
// webpack.config.cjs
const path = require("node:path");

module.exports = {
  mode: "development",
  entry: "./src/report.js",
  output: {
    path: path.resolve(__dirname, "dist"),
    filename: "[name].js",
    publicPath: "/reports/",
  },
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  module: {
    rules: [
      { test: /\.css$/i, use: ["style-loader", "css-loader"] },
      { test: /\.js$/, exclude: /node_modules/, use: "babel-loader" },
      { test: /\.(png|webp)$/i, type: "asset/resource" },
    ],
  },
  devtool: "eval-cheap-module-source-map",
  devServer: { hot: true },
  cache: { type: "filesystem" },
};
```

最值得注意的是 `output.path` 与 `output.publicPath`。前者指定产物所在的文件系统目录，后者影响浏览器请求资源时使用的 URL 前缀。页面挂在 `/reports/` 下，若异步 chunk 却从站点根路径加载，可能直到用户第一次点击导出才出现 404。

`resolve.alias` 管模块路径。编辑器能识别 `@` 却打包失败时，要同时检查 TypeScript 的路径映射和打包器的解析规则。`devtool` 则影响调试定位和构建开销，开发配置里的 `eval` 方案不适合直接照搬到生产。

## 如何写一个统计产物大小的插件？

假设问题是「每次构建后，打印生成的 JS 文件名和字节数」。可以订阅当前编译的资源处理阶段。

```js
class ScriptSizePlugin {
  apply(compiler) {
    const name = "ScriptSizePlugin";
    compiler.hooks.thisCompilation.tap(name, (compilation) => {
      compilation.hooks.processAssets.tap(
        { name, stage: compiler.webpack.Compilation.PROCESS_ASSETS_STAGE_REPORT },
        () => {
          for (const { name: file, source } of compilation.getAssets()) {
            if (file.endsWith(".js")) console.log(file, source.size());
          }
        },
      );
    });
  }
}
```

在配置中加入 `plugins: [new ScriptSizePlugin()]` 即可观察输出。`Compiler` 管理整个编译过程，在监听模式里可以持续存在，每轮构建则会创建新的 `Compilation`。因此，单轮统计的临时数据适合放在 `thisCompilation` 内部。

这里拿到的是当前资源的字节数。线上带宽还受 gzip、Brotli 和浏览器缓存影响，验证传输量时要看网络面板的实际记录。

## Babel 如何决定兼容哪些浏览器，怎样只转换一个文件？

先根据用户环境确定最低版本。比如需要支持 Chrome 79，在 `babel.config.json` 中可以写下面的配置。

```json
{
  "presets": [["@babel/preset-env", { "targets": { "chrome": "79" } }]]
}
```

在一个单独的练习项目中，安装 Babel 核心、命令行和预设，然后执行单文件转换。

```bash
pnpm add -D @babel/core @babel/cli @babel/preset-env
pnpm exec babel src/input.js --out-file dist/output.js
```

给输入文件写一句 `const city = user?.address?.city;`，检查输出中是否还留着可选链。正式项目也可以用 Browserslist 统一声明目标环境，供多个工具读取。

还有一个容易漏答的边界。把可选链转换成条件判断，解决的是**语法兼容**。旧环境如果缺少 `Array.prototype.at`，单靠语法转换不会让新方法出现，需要另外评估 polyfill 或替代写法。使用 webpack 时还要检查打包器自己生成的运行时代码是否符合目标环境。

## webpack 热更新时，浏览器收到了什么？

保存 `report.css` 之后，可以在开发者工具中观察这几步。

1. 开发服务器检测到文件变化，webpack 重新编译受影响的模块，生成更新清单和更新 chunk。
2. 典型的 webpack-dev-server 配置会通过 WebSocket 通知浏览器有新版本。运行时再请求更新清单与包含新代码的资源。
3. HMR 运行时沿依赖关系查找接受更新的位置。被替换模块的清理函数可以释放旧资源，接收方再应用新代码。
4. 常见的 `style-loader` 配置能处理样式变化。页面没有重新加载，输入框里的值也就保留下来。

**为什么改 JS 有时整页刷新？** 如果更新一路传播到入口也没人接收，默认开发服务器可以回退到页面刷新。反向代理没有转发 WebSocket 时，浏览器甚至收不到更新通知。两种情况要分别检查连接和热更新日志。

还有一种现象是每热更新一次，点击就多触发一次。先检查模块初始化时绑定的事件和定时器，确认旧实例能通过 `module.hot.dispose` 或框架的清理机制释放。

## 懒加载、拆包和长期缓存分别能省什么？

开头的导出按钮用了 `import("./csv.js")`。在默认的异步分割策略下，它可以让导出工具延迟到点击时加载。若首屏其他模块已经静态导入同一工具，实际收益就可能很小。

- `optimization.splitChunks` 可以依据复用次数、大小等条件提取共享代码，减少多个入口重复携带相同依赖。
- `output.filename` 和 `output.chunkFilename` 使用 `[contenthash]`，可以让内容变化的资源获得新 URL。配合正确的 HTTP 缓存策略，旧资源才有复用机会。
- `optimization.runtimeChunk: "single"` 可以把运行时代码独立出来，减少清单变化对业务包缓存的影响。

上线后还要测一种场景。用户昨天打开了页面，今天发布新版后才点击导出。如果旧文件被立即清空，旧页面仍会请求昨天的 chunk。保留一段时间的旧资源，并在加载失败时给出可控的刷新提示，比无条件反复刷新更稳妥。

## 开发环境正常，生产环境为什么少了样式？

先在生产产物里找一条确定存在的选择器。如果找得到，再查 CSS 请求路径、加载顺序和选择器优先级。如果整段样式都不见了，检查模块是否在优化阶段被跳过。

ESM 的静态导入导出有助于分析哪些导出被使用。`sideEffects` 则告诉 webpack，某个文件即使没有导出被使用，执行它本身是否仍有意义。导入样式、注册全局组件、安装 polyfill 都可能依赖这种副作用。

假设一个组件库只有样式和一个注册文件带有副作用，在它的 `package.json` 中可以显式列出。

```json
{
  "sideEffects": ["**/*.css", "./src/register.js"]
}
```

这个列表同时声明了其他文件可以被当作无副作用处理。发布前要对照实际分发目录检查路径，并用最小消费项目跑生产构建。只看开发环境很难发现这一类问题。

---

延伸阅读：[webpack Loader](https://webpack.js.org/concepts/loaders/)、[插件机制](https://webpack.js.org/concepts/plugins/)、[热模块替换](https://webpack.js.org/concepts/hot-module-replacement/)、[Babel 目标环境配置](https://babeljs.io/docs/babel-preset-env)。
