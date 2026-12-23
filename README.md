# Siren Xu 的个人博客

Next.js App Router、TypeScript、Tailwind CSS 和本地 MDX。文章在构建时生成静态页面，代码块使用 Shiki 高亮。

## 本地运行

项目使用 pnpm 12.16.1，运行时固定在 Node.js 24 系列。安装依赖时 pnpm 会按锁文件下载项目专用的 Node.js。当前目录已安装过依赖，平时开发只需运行 `pnpm dev`。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开 [本地首页](http://localhost:3000)。停止开发服务器可用 Ctrl+C。

| 命令                | 用途                                   |
| ------------------- | -------------------------------------- |
| `pnpm lint`         | 检查代码规范                           |
| `pnpm format:check` | 检查 Prettier 格式，不修改文件         |
| `pnpm format`       | 按项目配置格式化源码、样式、文章和文档 |
| `pnpm typecheck`    | 生成路由类型并检查 TypeScript          |
| `pnpm build`        | 构建生产版本，检查所有文章能否编译     |
| `pnpm start`        | 构建完成后在本地运行生产版本           |

## 换成自己的内容

- 在 `lib/site.ts` 修改作者名、站点描述和首页介绍，在 `app/about/page.tsx` 修改关于页。
- `app/globals.css` 定义配色和排版，`app/showcase.css` 定义项目、手记和交互动效。动效尊重系统的减少动态效果偏好。
- 首页的雪山、海岸和松林插画位于 `public/images`，切换选项在 `components/scenery.tsx` 中维护。访客选择的风景保存在当前浏览器。
- `content/posts` 里的四篇都是示例，可以修改或删除。所有该目录下的 MDX 文件都会发布，包括日期写在未来的文章。草稿请放在目录外。

## 项目与生活手记

- 在 `content/projects.ts` 添加作品，填写标题、简介、访问链接、封面和技术栈。首页显示前两个项目，`/projects` 展示完整列表。
- 在 `content/life.ts` 添加手记。现有四条是示例。每条手记包含唯一的英文短名 `id`、日期、标题、短文、插画路径、替代文字和五个 HEX 色值。图片使用 `public/images` 下的本地文件，路径从 `/images/` 开始。首页展示日期最近的三条。
- 在 `/life` 点击插画可放大浏览，用左右方向键切图，Esc 关闭。点击「做成明信片」直接使用该条手记的插画和短文。
- 在 `/projects/postcard` 修改寄语和署名后，可保存 1440 × 1080 的 PNG。寄语最多 52 个字符，署名最多 18 个字符。图片由浏览器生成，输入内容不会上传或持久保存。
- 在 `/projects/palette` 点击色块复制配色。两个工具均可通过 `?entry=evening-tide` 指定默认插画。色值在手记中手工维护，更换图片时记得同步更新。
- 文章搜索和 RSS 仍只收录 `content/posts` 中的文章。

## 写第一篇文章

新建 `content/posts/my-first-post.mdx`。文件名使用小写英文字母、数字和连字符，对应的网址是 `/posts/my-first-post`。复制以下内容并修改，保存后刷新浏览器。

```mdx
---
title: 我的第一篇文章
date: "2026-12-23"
category: 技术笔记
tags: [Next.js, MDX]
description: 在这里写一句简短的摘要。
cover: /images/mountains.webp
---

正文从这里开始。

## 一个小标题

可以写 **加粗文字**、列表、表格和带语言标记的代码块。

<Note>这是一段提示。</Note>
```

除 `cover` 和 `tags` 外，上述字段均必填。日期使用 YYYY-MM-DD，封面路径从 `public` 目录算起，未填时使用默认山景。文章按日期降序排列，首页显示前三篇。阅读时间根据正文长度估算。

正文可以使用常规 Markdown 和已注册的 MDX 组件。组件与代码语言列表见 `components/article-body.tsx`。MDX 会执行 JavaScript，只放入自己编写或检查过的文件。

## 阅读与订阅

- Markdown 的二级和三级标题自动生成目录。宽屏会在右侧显示当前章节，窄屏可在正文上方展开目录。
- 每篇文章选择一个分类，可以有多个标签。文章列表支持组合筛选，复制地址即可分享筛选结果。再次点击已选标签会取消选择。
- 搜索框打开时加载 `/search-index.json`。输入空格分隔的关键词，匹配全部关键词的文章会按标题、元数据、正文的命中情况排序。正文索引包括代码块，不包含 MDX 表达式或组件属性。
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

## Git 推送后自动部署到 Vercel

本项目使用 Vercel 的 Git 集成。`vercel.json` 已设置安装、构建命令和 Git 部署开关。首次上线需要关联远程仓库与 Vercel 项目。

1. 确认站名、自我介绍及待发布文章，提交代码并推送到自己的 GitHub 仓库。
2. 在 [Vercel](https://vercel.com/new) 导入这个仓库，根目录选仓库根目录，选用 Node.js 24。确认生产分支与实际发布分支一致。
3. 若使用自定义域名，在构建环境变量里设置 `SITE_URL`，例如 `https://blog.example.com`。未设置时优先使用 `VERCEL_PROJECT_PRODUCTION_URL`，本地回退到 `http://localhost:3000`。域名用于 canonical、分享图片与站点地图。
4. 首次部署后检查 `/sitemap.xml`、`/robots.txt` 和一篇文章的链接。以后推送到生产分支即可触发重新构建与发布。修改域名后需重新构建。

不要将令牌或本地环境变量文件提交到 Git。
