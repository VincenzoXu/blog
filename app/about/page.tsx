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
        <h2>关于本站</h2>
        <p>
          这个博客使用 Next.js、TypeScript 和 Tailwind CSS 搭建，文章用 MDX 编写。你可以从
          <Link href="/posts">全部文章</Link>开始阅读。
        </p>
      </div>
    </article>
  );
}
