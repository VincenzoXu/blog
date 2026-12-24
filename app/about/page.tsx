import Link from "next/link";
import { site } from "@/lib/site";

export const metadata = { title: "关于", alternates: { canonical: "/about" } };

export default function About() {
  return (
    <article className="reading">
      <h1 className="section-heading mb-8">关于我</h1>
      <div className="prose">
        <p>你好，我是 {site.name}。我喜欢写代码，也喜欢去山里走走。</p>
        <p>
          这里放着我在前端开发中遇到的具体问题、对界面设计的观察，还有一些散步时冒出来的想法。希望下次再碰上同一个问题时，我能循着自己的笔记找到答案。也希望这些文字对你有用。
        </p>
        <p>
          散步时记下的片段收在<Link href="/life">生活手记</Link>里。喜欢这里的风景，也可以到
          <Link href="/projects">项目页</Link>挑一张插画做成明信片。
        </p>
        <h2>关于本站</h2>
        <p>
          这个博客使用 Next.js、TypeScript 和 Tailwind CSS 搭建，文章用 Markdown 或 MDX
          编写。你可以从
          <Link href="/posts">全部文章</Link>开始阅读，也可以按主题翻看
          <Link href="/posts/frontend-interviews">前端面试复习笔记</Link>。
        </p>
      </div>
    </article>
  );
}
