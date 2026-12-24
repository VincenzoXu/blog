import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Clock3 } from "lucide-react";
import type { Post } from "@/lib/posts";
import { archiveUrl } from "@/lib/archive";
import { publicPath } from "@/lib/site";

export function PostMeta({ post, linked = false }: { post: Post; linked?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] text-muted">
      {linked ? (
        <Link
          className="category hover:underline"
          data-category={post.category}
          href={archiveUrl({ category: post.category })}
        >
          {post.category}
        </Link>
      ) : (
        <span className="category" data-category={post.category}>
          {post.category}
        </span>
      )}
      <time dateTime={post.date}>{post.date.replaceAll("-", ".")}</time>
      <span className="size-[3px] rounded-full bg-current opacity-60" />
      <span className="inline-flex items-center gap-1.5">
        <Clock3 size={14} />
        {post.minutes} 分钟
      </span>
    </div>
  );
}

export function PostList({ posts }: { posts: Post[] }) {
  if (!posts.length) return <p className="py-12 text-muted">还没有发布文章。</p>;
  return (
    <ul className="divide-y divide-line">
      {posts.map((post, index) => (
        <li key={post.slug}>
          <Link href={`/posts/${post.slug}`} className="post-row group">
            {post.cover && (
              <div className="post-cover">
                <Image
                  src={publicPath(post.cover)}
                  alt=""
                  width={480}
                  height={300}
                  loading={index ? "lazy" : "eager"}
                  className="size-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
                />
              </div>
            )}
            <div className="post-copy">
              <PostMeta post={post} />
              <h2 className="my-2 text-[19px] leading-snug font-semibold tracking-tight transition-colors group-hover:text-accent sm:my-2.5 sm:text-[23px]">
                {post.title}
              </h2>
              <p className="line-clamp-2 text-sm leading-relaxed text-muted sm:text-[15px]">
                {post.description}
              </p>
            </div>
            <ArrowUpRight
              aria-hidden
              size={21}
              strokeWidth={1.6}
              className="hidden justify-self-end text-muted transition-colors group-hover:text-accent md:block"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
