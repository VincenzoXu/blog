import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { PostList } from "@/components/posts";
import { listPosts } from "@/lib/posts";
import { site } from "@/lib/site";

export const metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const posts = await listPosts();
  return (
    <>
      <section className="hero">
        <div className="shell relative">
          <h1 className="font-serif font-bold tracking-tight">
            你好，我是 <span>{site.name}</span>
            <em className="text-accent">.</em>
          </h1>
          <p className="mt-5 leading-[1.95] text-secondary">
            一名热爱山野与代码的前端开发者。
            <br />
            在这里分享编程心得、设计思考和生活随笔。
          </p>
        </div>
      </section>
      <section className="shell pt-7 sm:pt-10">
        <div className="flex items-center justify-between border-b border-line pb-5">
          <h2 className="section-heading">最新文章</h2>
          <Link
            className="inline-flex items-center gap-2 text-sm text-secondary hover:text-accent"
            href="/posts"
          >
            全部文章 <ArrowRight size={16} />
          </Link>
        </div>
        <PostList posts={posts.slice(0, 3)} />
      </section>
    </>
  );
}
