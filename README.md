# Siren 的个人博客

Next.js App Router、TypeScript、Tailwind CSS 和本地 MDX。文章在构建时生成静态页面，代码块使用 Shiki 高亮。

## 本地运行

项目使用 pnpm 12.16.1，运行时固定在 Node.js 24 系列。安装依赖时 pnpm 会按锁文件下载项目专用的 Node.js。当前目录已安装过依赖，平时开发只需运行 `pnpm dev`。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开 [本地首页](http://localhost:3000)。停止开发服务器可用 Ctrl+C。

| 命令 | 用途 |
| --- | --- |
| `pnpm lint` | 检查代码规范 |
| `pnpm typecheck` | 生成路由类型并检查 TypeScript |
| `pnpm build` | 构建生产版本，检查所有文章能否编译 |
| `pnpm start` | 构建完成后在本地运行生产版本 |

## 换成自己的内容

- 在 `lib/site.ts` 修改作者名、站点描述。
- 在 `app/page.tsx` 修改首页介绍，在 `app/about/page.tsx` 修改关于页。
- `app/globals.css` 定义配色和排版，`public/images` 存放首页插画和文章配图。
- `content/posts` 里的四篇都是示例，可以修改或删除。所有该目录下的 MDX 文件都会发布，包括日期写在未来的文章。草稿请放在目录外。

## 写第一篇文章

新建 `content/posts/my-first-post.mdx`。文件名使用小写英文字母、数字和连字符，对应的网址是 `/posts/my-first-post`。复制以下内容并修改，保存后刷新浏览器。

```mdx
---
title: 我的第一篇文章
date: "2026-12-23"
category: 技术笔记
description: 在这里写一句简短的摘要。
cover: /images/mountains.webp
---

正文从这里开始。

## 一个小标题

可以写 **加粗文字**、列表、表格和带语言标记的代码块。

<Note>这是一段提示。</Note>
```

除 `cover` 外，上述字段均必填。日期使用 YYYY-MM-DD，封面路径从 `public` 目录算起，未填时使用默认山景。文章按日期降序排列，首页显示前三篇。阅读时间根据正文长度估算。搜索匹配标题、摘要和分类。

正文可以使用常规 Markdown 和已注册的 MDX 组件。组件与代码语言列表见 `components/article-body.tsx`。MDX 会执行 JavaScript，只放入自己编写或检查过的文件。

## Git 推送后自动部署到 Vercel

本项目使用 Vercel 的 Git 集成。`vercel.json` 已设置安装、构建命令和 Git 部署开关。首次上线需要关联远程仓库与 Vercel 项目。

1. 确认站名、自我介绍及待发布文章，提交代码并推送到自己的 GitHub 仓库。
2. 在 [Vercel](https://vercel.com/new) 导入这个仓库，根目录选仓库根目录，选用 Node.js 24。确认生产分支与实际发布分支一致。
3. 若使用自定义域名，在构建环境变量里设置 `SITE_URL`，例如 `https://blog.example.com`。未设置时优先使用 `VERCEL_PROJECT_PRODUCTION_URL`，本地回退到 `http://localhost:3000`。域名用于 canonical、分享图片与站点地图。
4. 首次部署后检查 `/sitemap.xml`、`/robots.txt` 和一篇文章的链接。以后推送到生产分支即可触发重新构建与发布。修改域名后需重新构建。

不要将令牌或本地环境变量文件提交到 Git。
