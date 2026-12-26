# Siren Xu 的个人博客

Next.js App Router、TypeScript、Tailwind CSS 和本地 Markdown / MDX。文章在构建时生成静态页面，代码块使用 Shiki 高亮。

## 前端面试系列

从[复习索引](content/posts/frontend-interviews.md)开始，按场景阅读 18 篇专题。每篇是独立的 Markdown 文件。索引里的相对链接可以在编辑器和 GitHub 中直接打开，站点会将同目录的 `./文章名.md` 链接转换为博客地址。站内可筛选「前端面试」分类，也可以搜索 `Vue 响应式`、`Promise`、`预检` 等关键词。

## 本地运行

项目使用 pnpm 12.16.1，运行时固定在 Node.js 24 系列。安装依赖时 pnpm 会按锁文件下载项目专用的 Node.js。当前目录已安装过依赖，平时开发只需运行 `pnpm dev`。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开 [本地首页](http://localhost:3000)。停止开发服务器可用 Ctrl+C。

| 命令                | 用途                                           |
| ------------------- | ---------------------------------------------- |
| `pnpm lint`         | 检查代码规范                                   |
| `pnpm format:check` | 检查 Prettier 格式，不修改文件                 |
| `pnpm format`       | 按项目配置格式化源码、样式、文章和文档         |
| `pnpm typecheck`    | 生成路由类型并检查 TypeScript                  |
| `pnpm test`         | 用 Node.js 测试文章处理、标签、筛选链接和搜索  |
| `pnpm test:e2e`     | 用 Playwright 在 Chromium 中测试生产构建       |
| `pnpm build`        | 构建生产版本，检查所有文章能否编译             |
| `pnpm start`        | 在本地运行默认模式构建出的 Next.js 服务        |
| `pnpm check:pages`  | 检查 GitHub Pages 静态导出的链接、资源和订阅源 |

## 自动化测试

单元测试位于 [tests/unit](tests/unit)，使用 Node.js 24 内置的测试工具直接加载 TypeScript，无需启动网站。浏览器测试位于 [tests/e2e](tests/e2e)，首次运行前安装 Chromium 无界面版本。

```sh
pnpm test
pnpm exec playwright install --only-shell chromium
pnpm build
pnpm test:e2e
```

保持构建和测试时的 `DEPLOY_TARGET`、`SITE_URL` 一致。[Playwright 配置](playwright.config.ts) 会在本机 4173 端口自动启动和关闭预览服务。默认模式运行 Next.js，Pages 模式将 `out/` 挂载到实际子路径，测试始终只访问本机博客。Linux 首次运行可在安装浏览器时加 `--with-deps`。

浏览器测试会操作文章筛选、全文搜索和重试、深浅主题、生活随笔、首页轮播与明信片预览，还会打开面试索引和 MDX 示例检查表格链接、提示、目录与代码高亮。如果删除示例文章或修改标题，请同步调整 [测试用例](tests/e2e/blog.spec.ts)。

## 换成自己的内容

- 在 `lib/site.ts` 修改作者名、站点描述和首页介绍，在 `app/about/page.tsx` 修改关于页。
- `app/globals.css` 定义配色、排版和收藏展示，`app/showcase.css` 负责项目工具。`app/fonts` 包含本地字体 Bricolage Grotesque 和 Instrument Sans 及其 [OFL 许可](app/fonts/OFL.txt)。
- `components/ui` 按需适配 [shadcn/ui 的 Base UI 版本](https://ui.shadcn.com/docs/components/base/select)，统一维护 Button、Input、Textarea、Select、Checkbox、Slider、Toggle Group、Dropdown Menu、Dialog 和 Kbd。沿用项目的 Tailwind 颜色和 Lucide 图标，保留[上游许可](components/ui/LICENSE.md)。
- `content/posts/` 和 `content/life/` 下的 `.md` 和 `.mdx` 都会发布，包括日期写在未来的文章。草稿请放在目录外。同名文件会生成相同的网址，请勿同时保留同名的两种格式。

## 写一篇生活随笔

新建 `content/life/cs2-inferno.md`，文件名使用小写英文字母、数字和连字符，发布后地址为 `/life/cs2-inferno`。可以从 [CS2 示例](content/life/cs2.md) 开始改写。

```md
---
title: 在 Inferno 等一颗闪光弹
work: Counter-Strike 2
date: "2026-12-25"
category: 游戏
description: 看一段回放时，发现自己总比队友早走两步。
cover: /images/interests/cs2.jpg
source:
  label: Steam
  url: https://store.steampowered.com/app/730/CounterStrike_2/
---

## 从队友的视角看

在这里写正文。
```

- `title`、`date`、`category` 和 `description` 必填。为新兴趣填写新的分类名，例如「摄影」，生活页会自动生成对应的筛选入口。`topic` 和 `tags` 可补充作品名和搜索关键词。
- 把图片放入 `public/images/interests/`，`cover` 填以 `/images/` 开头的站内路径。首页轮播收录所有带封面的随笔，按日期从新到旧排列，同日按文件名升序。音乐使用方形封面，其余分类按竖版海报展示。省略 `cover` 或设为 `false` 时，随笔仍可阅读和搜索。
- 用 `work` 单独配置首页轮播的作品名，例如 `work: Counter-Strike 2`、`work: "21"`、`work: 猫鼠游戏`。音乐和影视会自动加书名号，纯数字名称请用引号。未填写时显示 `topic`，也没有主题时显示分类。随笔列表和详情页继续显示 `title`。
- 点击中央封面或作品名进入正文。读者的翻阅位置保存在本机，当最新一篇带封面的随笔发生变化时，首页优先展示它。首页「生活随笔」另列出最近四篇，包括无封面的随笔。
- 生活页默认展示收藏墙。填写 `work` 后，`category`、`work` 和 `topic` 都相同的随笔会共用一张卡片。音乐专辑可把歌手写进 `topic`，区分同名作品。未填 `work` 的随笔单独展示。没有封面时用作品名或标题的首字代替。
- 可选的 `source` 提供作品资料入口。填写显示文字 `label` 和 HTTPS 地址 `url`，链接会出现在收藏墙及正文末尾。正文下方的「继续阅读」优先推荐同一作品或相同分类的其他随笔。
- 切到「时间线」可以逐月回看每一篇随笔。两种视图都可以按分类、作品名、作者（`topic`）、标题、摘要和标签查找，空格分隔的关键词需要同时匹配。复制当前网址可分享筛选结果，例如 `/life?view=timeline&category=音乐&q=Adele`。搜索正文仍可用全站搜索。
- 生活随笔与技术文章各自归档，共用 Markdown / MDX 渲染、全文搜索、RSS 和站点地图。用 `[上一篇](./cs2.md)` 链接同目录的随笔。运行 `pnpm dev` 后刷新预览，线上内容在重新构建部署后更新。
- 本站的封面来自 [CS2 的 Steam 商店](https://store.steampowered.com/app/730/CounterStrike_2/)、Apple Music 的 [21](https://music.apple.com/us/album/21/1544491232) 和 [Justice](https://music.apple.com/us/album/justice/1556175419)，以及 [Amblin 的《猫鼠游戏》海报](https://amblin.com/movie/catch-me-if-you-can/)。版权归各自权利人。仓库内只保存封面，不含音视频。

## 动效

[components/motion.tsx](components/motion.tsx) 集中管理 GSAP 动效。收藏切换时按作品 ID 匹配新旧位置，移动封面并淡入新作品。首页介绍、弹窗和色卡用 React 19 的 ref 回调在挂载时创建动画，卸载时清理。文章、项目和随笔共用悬停反馈。目录沿用原生锚点平滑滚动，到达后 GSAP 短暂点亮章节标题。阅读进度随滚动更新。系统开启「减少动态效果」后内容直接显示，切换、搜索和键盘操作保持可用。

## 项目与插画

- 在 `content/projects.ts` 添加作品，填写标题、简介、访问链接、封面和技术栈。首页显示前两个项目，`/projects` 展示完整列表。
- 在 `/projects/devtools` 双向转换 Unix 时间戳和当地时间。默认时区为中国上海，自动识别时整数部分不超过 10 位按秒处理，较早的毫秒时间戳可手动选择单位。还支持 UTF-8 文本与 Base64 互转、JSON 格式化与压缩、URL 参数值编解码。输入只在当前页面内处理，不上传或持久保存。
- 工具箱也可以直接打开特定工具，例如 `/projects/devtools#json-diff`。地址只记录工具名。手机上点「更多」展开工具列表。
  - 数据与文本包括 JSON 字段对比、逐行文本对比、从 JSON 样本推断 TypeScript 类型和 JavaScript 正则测试。正则在 Web Worker 中运行，超过 1 秒会自动停止。
  - 网络与标识包括 JWT 解码、UUID v4 批量生成和 [HTTP 状态码](https://www.iana.org/assignments/http-status-codes/)速查。JWT 仅展示头部、载荷和时间声明，不验证签名。UUID 需要 HTTPS 或 localhost 环境。
  - 设计与图片支持 HEX、RGB、HSL 互转和透明度。导入 JPG、PNG、WebP 或 AVIF 后，可在本地等比缩小并导出 WebP、JPEG 或 PNG。
- [content/illustrations.ts](content/illustrations.ts) 保存明信片和山野色卡使用的插画、默认寄语与配色。每幅插画有独立的 `id`，与生活随笔分开维护。
- 在 `/projects/postcard` 选择示例插画或导入 JPG、PNG、WebP、AVIF 图片。导入后可调整取景位置或显示全图。寄语、底部文字和署名分别最多 52、36 和 18 个字符，底部文字可留空。浏览器在本地生成 1440 × 1080 的 PNG，图片和文字不会上传或持久保存。
- 在 `/projects/palette` 点击色块复制配色。两个工具均可通过 `?entry=evening-tide` 指定默认插画。色值在插画数据中手工维护，更换图片时记得同步更新。

## 写第一篇文章

新建 `content/posts/my-first-post.md`。文件名使用小写英文字母、数字和连字符，对应的网址是 `/posts/my-first-post`。复制以下内容并修改，保存后刷新浏览器。

```md
---
title: 我的第一篇文章
date: "2026-12-23"
category: 技术笔记
topic: React
tags: [Next.js, Markdown]
description: 在这里写一句简短的摘要。
---

正文从这里开始。

## 一个小标题

可以写 **加粗文字**、列表、表格和带语言标记的代码块。

> 这是一段提示。
```

除 `topic` 和 `tags` 外，上述字段均必填。日期使用 YYYY-MM-DD。文章按日期降序排列，首页显示前三篇。阅读时间根据正文长度估算。

一般文章直接写 `.md`，支持表格、代码高亮、目录、搜索和 RSS。需要在正文嵌入组件（例如 `<Note>提示</Note>`）时再选 `.mdx`。MDX 会执行 JavaScript，只放入自己编写或检查过的文件。

阅读源码时，可以按文章从文件到页面的顺序了解处理过程。

1. [lib/posts.ts](lib/posts.ts) 读取文件，校验文章头部，整理标签、封面和阅读时间。
2. [lib/markdown.ts](lib/markdown.ts) 统一 Markdown 和 MDX 的语法配置。`searchableText` 只解析文本生成索引，`compileArticle` 编译正文、生成目录、转换链接并应用 Shiki 高亮。
3. [components/article-body.tsx](components/article-body.tsx) 显示目录与正文，在这里注册 `Note` 等自定义组件。

## 主题与标签

- `category` 表示文章分类，如「前端面试」或「技术笔记」。
- `topic` 是一个大类，选填 Vue、React、JavaScript、TypeScript、CSS、工程化、计算机网络、数据可视化、综合之一。省略时归入「综合」。新增大类可修改 `lib/tags.ts`。
- `tags` 记录该主题下的知识点，例如 `topic: Vue` 搭配 `tags: [Vue 3, 响应式, Diff]`。相同的知识点可以出现在不同主题下，篇数分开计算。
- 文章列表选中主题后，才会显示对应的小标签和搜索框。例如选择 Vue，输入 `vue3` 可以找到「Vue 3」。输入只缩小标签范围，点击小标签才筛选文章。切换主题或分类时自动清空输入。顶部的全文搜索仍可搜索所有文章。

## 文章封面

- 默认优先使用第一个小标签对应的图标，再尝试主题图标。例如 React 下的 Next.js 文章使用 Next.js 图标。没有匹配时以纯文字显示。图标映射在 `lib/posts.ts`。
- 也可以明确指定 `cover: /images/forest.webp`，或者使用 `cover: false` 关闭封面。文件路径相对于 `public`。
- [图标来源和署名](public/images/tech/credits.txt)与封面保存在一起。站点从本地加载图片，不依赖第三方图床。

## 阅读与订阅

- Markdown 的二级和三级标题自动生成目录。宽屏会在右侧显示当前章节，窄屏可在正文上方展开目录。
- 文章列表可按分类、主题、知识点组合筛选，复制地址即可分享结果。再次点击已选标签会取消选择。
- 点击顶部搜索按钮或在输入框外按 `/` 打开全文搜索，按 `Esc` 关闭。第一次打开时加载搜索弹窗和 `/search-index.json`。输入空格分隔的关键词，匹配全部关键词的文章会按标题、元数据、正文的命中情况排序。正文索引包括代码块，不包含 MDX 表达式或组件属性。
- 页脚的 [RSS 订阅](/rss.xml) 提供文章摘要和原文链接。构建时会同步刷新订阅源、全文索引和站点地图。生产环境请检查 `SITE_URL`。

## 启用文章评论（可选）

[GitHub Discussions](https://docs.github.com/en/discussions/quickstart) 是仓库里的讨论区。[Giscus](https://giscus.app/zh-CN) 将每篇文章的评论保存为一个公开讨论帖。访客可直接阅读，留言需要通过 GitHub 授权。未配置时页面不会加载评论组件。

1. 在 GitHub 新建一个公开仓库，例如 `blog-comments`。它可以专门存评论，博客源码仓库可以保持私有。
2. 在评论仓库的 Settings → General → Features 中启用 Discussions，再为这个仓库安装 [Giscus GitHub App](https://github.com/apps/giscus)。
3. 打开 [Giscus 配置页](https://giscus.app/zh-CN)，输入 `用户名/blog-comments`，按 pathname 严格匹配，选择 Announcements 或其他讨论分类。
4. 将配置页生成的四个公开值按下表填入项目根目录的 `.env.local`。部署时将同名变量加入 Vercel 构建环境。无需填写 GitHub 令牌。

| Giscus 字段        | 环境变量             |
| ------------------ | -------------------- |
| `data-repo`        | `GISCUS_REPO`        |
| `data-repo-id`     | `GISCUS_REPO_ID`     |
| `data-category`    | `GISCUS_CATEGORY`    |
| `data-category-id` | `GISCUS_CATEGORY_ID` |

5. 重启开发服务器或重新部署。第一次有人留言或回应时，Giscus 会为当前文章创建讨论帖。文章改名时请保留文件名，避免评论关联的路径变化。

## 切换部署模式

两种模式都运行 `pnpm build`。通过构建环境变量选择目标，无需切换分支。环境变量示例见 [`.env.example`](.env.example)。

| 构建环境              | `DEPLOY_TARGET` | `SITE_URL`                            | 构建产物                        |
| --------------------- | --------------- | ------------------------------------- | ------------------------------- |
| 本地开发或 Vercel     | 留空或 `vercel` | 可选，例如 `https://blog.example.com` | `.next/`，保留 Next.js 图片优化 |
| GitHub Pages 个人站点 | `github-pages`  | `https://username.github.io`          | `out/`                          |
| GitHub Pages 项目站点 | `github-pages`  | `https://username.github.io/blog`     | `out/`，资源自动加上 `/blog`    |

`SITE_URL` 是最终公开地址。Pages 模式从地址自动推导子目录，启用目录式 URL，使用本地原图。切换模式、仓库名或域名后需重新构建。写文章时仍可使用 `/images/...` 和 `/posts/...`，不要手动加仓库名前缀。在组件中用 `next/link` 跳转页面，裸链接、图片路径和 fetch 请求使用 `lib/site.ts` 的 `publicPath`。

### GitHub Pages 自动部署

1. 在 GitHub 创建或选择仓库，关联本地仓库。当前分支为 `main`，工作流兼容名为 `master` 或 `main` 的默认分支。
2. 在仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。首次启用 Pages 需要有仓库管理权限。
3. 将包含 [`.github/workflows/pages.yml`](.github/workflows/pages.yml) 的代码推送到默认分支。若已提前推送，可在 **Actions → Deploy blog to GitHub Pages → Run workflow** 选择默认分支手动运行。
4. 工作流从 Pages 读取公开地址，按锁文件安装依赖。格式、Lint、类型和单元测试通过后，生成 `out/`，再执行静态检查和浏览器测试。全部通过后仅发布该目录。在 Actions 的部署记录中可查看站点地址。使用内置的 `GITHUB_TOKEN`，无需额外创建令牌。

在 **Settings → Secrets and variables → Actions → Variables** 添加可选的仓库变量：

- `DEPLOY_TARGET` 默认是 `github-pages`。设为 `vercel` 可跳过 Pages 工作流，已发布的网站不会被删除。Vercel 的 Git 集成独立运行，如果两边均已启用，同一次推送可以分别部署到两个平台。
- 需要评论时，添加上文的四个 `GISCUS_*` 变量。GitHub Actions 不读取本机的 `.env.local`。评论按页面路径关联，域名相同或不同都可能因路径前缀变化而对应不同讨论帖。

本地可在 PowerShell 中模拟 Pages 子目录构建，替换示例网址即可。以下命令只影响当前终端。

```powershell
$env:DEPLOY_TARGET = "github-pages"
$env:SITE_URL = "https://username.github.io/blog"
pnpm build
pnpm check:pages
pnpm test:e2e
```

在同一终端运行 `pnpm exec node scripts/serve-pages.mjs` 可手动预览静态产物。使用示例网址构建时，打开 [本地项目站点](http://127.0.0.1:4173/blog/)。静态导出不使用 `pnpm start`。

恢复本地默认模式时，打开新终端或运行以下命令。如果在 `.env.local` 中也设置了这两个值，请同步调整。

```powershell
Remove-Item Env:DEPLOY_TARGET, Env:SITE_URL -ErrorAction SilentlyContinue
pnpm build
```

### Vercel 自动部署

本项目使用 Vercel 的 Git 集成。`vercel.json` 已设置安装、构建命令和 Git 部署开关。首次上线需要关联远程仓库与 Vercel 项目。

1. 确认站名、自我介绍及待发布文章，提交代码并推送到自己的 GitHub 仓库。
2. 在 [Vercel](https://vercel.com/new) 导入这个仓库，根目录选仓库根目录，选用 Node.js 24。确认生产分支与实际发布分支一致。
3. 若使用自定义域名，在构建环境变量里设置 `SITE_URL`，例如 `https://blog.example.com`。未设置时优先使用 `VERCEL_PROJECT_PRODUCTION_URL`，本地回退到 `http://localhost:3000`。域名用于 canonical、分享图片与站点地图。
4. 首次部署后检查 `/sitemap.xml`、`/robots.txt` 和一篇文章的链接。以后推送到生产分支即可触发重新构建与发布。修改域名后需重新构建。

不要将令牌或本地环境变量文件提交到 Git。
