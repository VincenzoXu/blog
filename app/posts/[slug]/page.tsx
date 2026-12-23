import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ArticleBody } from "@/components/article-body";
import { PostMeta } from "@/components/posts";
import { getPosts, listPosts } from "@/lib/posts";
import { site } from "@/lib/site";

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
  return {
    title: post.title, description: post.description, alternates: { canonical: url },
    openGraph: {
      type: "article", title: post.title, description: post.description, url,
      publishedTime: post.date, authors: [site.name], images: [post.cover], locale: "zh_CN",
    },
  };
}

export default async function Article(props: Props) {
  const { post, content } = await findEntry(props);
  return (
    <article className="reading">
      <Link href="/posts" className="inline-flex items-center gap-2 text-sm text-muted hover:text-accent">
        <ArrowLeft size={16}/> 全部文章
      </Link>
      <h1 className="mt-9 mb-5 text-3xl leading-snug font-bold tracking-tight sm:text-4xl">{post.title}</h1>
      <PostMeta post={post} />
      <div className="mt-8 border-t border-line pt-8">
        <ArticleBody source={content} />
      </div>
      <Link href="/posts" className="mt-12 inline-flex items-center gap-2 text-muted hover:text-accent">
        <ArrowLeft size={16}/> 返回文章列表
      </Link>
    </article>
  );
}
