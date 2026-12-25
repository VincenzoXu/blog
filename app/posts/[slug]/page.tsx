import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ArticleBody } from "@/components/article-body";
import { PostMeta } from "@/components/posts";
import { getPosts, listPosts } from "@/lib/posts";
import { site } from "@/lib/site";
import { archiveUrl } from "@/lib/archive";
import { giscus } from "@/lib/giscus";
import { Comments } from "@/components/comments";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await listPosts()).map(({ slug }) => ({ slug }));
}

async function findEntry({ params }: Props) {
  const { slug } = await params;
  return (await getPosts()).find(({ post }) => post.slug === slug) ?? notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { post } = await findEntry(props);
  const url = `/posts/${post.slug}`;
  const keywords = [post.topic, ...post.tags];
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: url },
    keywords,
    openGraph: {
      type: "article",
      title: post.title,
      description: post.description,
      url,
      publishedTime: post.date,
      authors: [site.name],
      images: post.cover ? [post.cover] : [],
      locale: "zh_CN",
      tags: keywords,
      section: post.category,
    },
  };
}

export default async function Article(props: Props) {
  const { post, content, format } = await findEntry(props);
  return (
    <article className="reading post-reading">
      <Link
        href="/posts"
        className="inline-flex items-center gap-2 text-sm text-muted hover:text-accent"
      >
        <ArrowLeft size={16} /> 全部文章
      </Link>
      <h1 className="mt-9 mb-5 text-3xl leading-snug font-bold tracking-tight sm:text-4xl">
        {post.title}
      </h1>
      <PostMeta post={post} linked />
      <nav className="mt-4 flex flex-wrap items-center gap-2" aria-label="文章标签">
        <Link className="tag-link tag-topic" href={archiveUrl({ topic: post.topic })}>
          {post.topic}
        </Link>
        {post.tags.map((tag) => (
          <Link key={tag} className="tag-link" href={archiveUrl({ topic: post.topic, tag })}>
            # {tag}
          </Link>
        ))}
      </nav>
      <div className="mt-8 border-t border-line pt-8">
        <ArticleBody content={content} format={format} />
      </div>
      <Link
        href="/posts"
        className="mt-12 inline-flex items-center gap-2 text-muted hover:text-accent"
      >
        <ArrowLeft size={16} /> 返回文章列表
      </Link>
      {giscus && (
        <section className="mt-12 border-t border-line pt-8" aria-label="文章评论">
          <h2 className="mb-6 text-xl font-semibold">评论</h2>
          <Comments key={post.slug} config={giscus} />
        </section>
      )}
    </article>
  );
}
