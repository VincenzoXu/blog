import Link from "next/link";
import { site } from "@/lib/site";
import { listPosts } from "@/lib/posts";

export const metadata = { title: "关于", alternates: { canonical: "/about" } };

export default async function About() {
  const life = await listPosts("life");
  return (
    <article className="reading">
      <h1 className="section-heading mb-8">关于我</h1>
      <div className="prose">
        <p>你好，我是 {site.name}，一名前端开发者。</p>
        <p>
          这里放着我在前端开发中遇到的具体问题、对界面设计的观察，还有一些散步时冒出来的想法。希望下次再碰上同一个问题时，我能循着自己的笔记找到答案。也希望这些文字对你有用。
        </p>
        <p>
          玩过的游戏、看过的电影和常听的专辑，都写在<Link href="/life">生活随笔</Link>
          里。想挑一幅风景寄给朋友，可以去试试<Link href="/projects/postcard">山海明信片</Link>。
        </p>
        {life.length > 0 && (
          <>
            <h2>最近的随笔</h2>
            <ul>
              {life.slice(0, 4).map(({ slug, category, title }) => (
                <li key={slug}>
                  {category} · <Link href={`/life/${slug}`}>{title}</Link>
                </li>
              ))}
            </ul>
          </>
        )}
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
