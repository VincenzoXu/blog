"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Tag } from "lucide-react";
import { archiveUrl } from "@/lib/archive";
import type { Post } from "@/lib/posts";
import { PostList } from "./posts";

type ArchiveProps = { posts: Post[]; category?: string; tag?: string };

export function Archive({ posts, category = "", tag = "" }: ArchiveProps) {
  const categories = [...new Set(posts.map((p) => p.category))];
  const tags = [...new Set(posts.flatMap((p) => p.tags))];
  const matches = posts.filter(
    (post) => (!category || post.category === category) && (!tag || post.tags.includes(tag)),
  );
  return (
    <section className="shell pt-10 sm:pt-14">
      <div className="flex items-center justify-between">
        <h1 className="section-heading">全部文章</h1>
        <span className="text-sm text-muted" aria-live="polite">
          共 {matches.length} 篇
        </span>
      </div>
      <nav
        className="mt-6 flex flex-wrap gap-x-6 gap-y-1 border-b border-line sm:gap-x-9"
        aria-label="按分类筛选"
      >
        {["", ...categories].map((value) => (
          <Link
            key={value}
            href={archiveUrl(value, tag)}
            scroll={false}
            aria-current={category === value ? "true" : undefined}
            className="archive-category"
          >
            {value || "全部"}
          </Link>
        ))}
      </nav>
      {tags.length > 0 && (
        <nav
          className="flex flex-wrap items-center gap-2 border-b border-line py-5"
          aria-label="按标签筛选"
        >
          <Tag aria-hidden size={16} className="mr-2 text-muted" />
          {tags.map((value) => (
            <Link
              key={value}
              className="tag-link"
              scroll={false}
              href={archiveUrl(category, tag === value ? "" : value)}
              aria-current={tag === value ? "true" : undefined}
            >
              {value}
            </Link>
          ))}
          {(category || tag) && (
            <Link
              href="/posts"
              scroll={false}
              className="ml-1 text-sm text-muted hover:text-accent"
            >
              清除筛选
            </Link>
          )}
        </nav>
      )}
      {matches.length || !posts.length ? (
        <PostList posts={matches} />
      ) : (
        <div className="py-16 text-center text-muted">
          <p className="mb-4">没有同时符合这些条件的文章。</p>
          <Link href="/posts" scroll={false} className="text-ink underline underline-offset-4">
            查看全部文章
          </Link>
        </div>
      )}
    </section>
  );
}

export function FilteredArchive({ posts }: { posts: Post[] }) {
  const params = useSearchParams();
  return (
    <Archive posts={posts} category={params.get("category") || ""} tag={params.get("tag") || ""} />
  );
}
