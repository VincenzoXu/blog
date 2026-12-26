import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { ArticleBody } from "@/components/article-body";
import { WorkSource } from "@/components/work-source";
import { relatedLife } from "@/lib/life";
import { PostMeta } from "@/components/posts";
import { getPosts, listPosts, type Section } from "@/lib/posts";
import { site, publicPath } from "@/lib/site";
import { archiveUrl } from "@/lib/archive";
import { giscus } from "@/lib/giscus";
import { Comments } from "@/components/comments";
import { ReadingProgress } from "@/components/motion";

type Props = { params: Promise<{ slug: string }>; section: Section };

async function findEntry({ params, section }: Props) {
  const { slug } = await params;
  return (await getPosts(section)).find(({ post }) => post.slug === slug) ?? notFound();
}

export async function articleMetadata(props: Props): Promise<Metadata> {
  const { post } = await findEntry(props);
  const url = `/${post.section}/${post.slug}`;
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
  const life = post.section === "life";
  const related = life ? relatedLife(await listPosts("life"), post) : [];
  const back = life ? "/life" : "/posts";
  return (
    <article className="reading post-reading">
      <ReadingProgress />
      <Link
        href={back}
        className="inline-flex min-h-11 items-center gap-2 text-sm text-muted hover:text-accent"
      >
        <ArrowLeft size={16} /> {life ? "生活随笔" : "全部文章"}
      </Link>
      <div className="mt-4 flex items-center justify-between gap-5 sm:mt-6">
        <div className="min-w-0">
          <h1 className="mb-4 text-3xl leading-snug font-bold tracking-tight sm:mb-5 sm:text-4xl">
            {post.title}
          </h1>
          <PostMeta post={post} linked />
          {!life && (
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
          )}
        </div>
        {life && post.cover && (
          <Image
            className="life-art w-1/4 max-w-32"
            alt=""
            src={publicPath(post.cover)}
            width={192}
            height={post.category === "音乐" ? 192 : 288}
            unoptimized
          />
        )}
      </div>
      <div className="mt-6 border-t border-line pt-6 sm:mt-8 sm:pt-8">
        <ArticleBody content={content} format={format} section={post.section} />
        {life && post.source && (
          <div className="mt-4">
            <WorkSource post={post} />
          </div>
        )}
      </div>
      {related.length > 0 && (
        <nav className="mt-10 border-t border-line pt-6" aria-label="继续阅读">
          <h2 className="mb-3 text-lg font-semibold">继续阅读</h2>
          {related.map((next) => (
            <Link
              key={next.slug}
              className="flex items-center gap-3 py-3 hover:text-accent"
              href={`/life/${next.slug}`}
            >
              <span className="shrink-0 text-sm text-accent">{next.category}</span>
              <span>{next.title}</span>
              <ArrowRight size={16} className="ml-auto shrink-0" />
            </Link>
          ))}
        </nav>
      )}
      <Link
        href={back}
        className="mt-12 inline-flex items-center gap-2 text-muted hover:text-accent"
      >
        <ArrowLeft size={16} /> {life ? "返回生活随笔" : "返回文章列表"}
      </Link>
      {giscus && (
        <section className="mt-12 border-t border-line pt-8" aria-label="文章评论">
          <h2 className="mb-6 text-xl font-semibold">评论</h2>
          <Comments key={`${post.section}/${post.slug}`} config={giscus} />
        </section>
      )}
    </article>
  );
}
