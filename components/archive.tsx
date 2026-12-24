"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Tags } from "lucide-react";
import { archiveUrl, type ArchiveFilter } from "@/lib/archive";
import type { Post } from "@/lib/posts";
import { groupTags, topics } from "@/lib/tags";
import { PostList } from "./posts";

type ArchiveProps = ArchiveFilter & { posts: Post[] };

export function Archive({ posts, category = "", topic = "", tag = "" }: ArchiveProps) {
  const categories = [...new Set(posts.map((post) => post.category))];
  const group = posts.filter((post) => !category || post.category === category);
  const groups = groupTags(group);
  const selected = groups.find((item) => item.topic === topic);
  const matches = group.filter(
    (post) => (!topic || post.topic === topic) && (!tag || post.tags.includes(tag)),
  );

  function categoryUrl(value: string) {
    const next = posts.filter((post) => !value || post.category === value);
    const scoped = next.filter((post) => !topic || post.topic === topic);
    return archiveUrl({
      category: value,
      topic: scoped.length ? topic : "",
      tag: scoped.some((post) => post.tags.includes(tag)) ? tag : "",
    });
  }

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
            href={categoryUrl(value)}
            scroll={false}
            aria-current={category === value ? "true" : undefined}
            className="archive-category"
          >
            {value || "全部"}
          </Link>
        ))}
      </nav>
      <div className="space-y-3 border-b border-line py-5">
        <nav className="flex flex-wrap items-center gap-2" aria-label="按主题筛选">
          {groups.map(({ topic: value }) => (
            <Link
              key={value}
              className="tag-link"
              scroll={false}
              href={archiveUrl({ category, topic: topic === value ? "" : value })}
              aria-current={topic === value ? "true" : undefined}
            >
              {value}
            </Link>
          ))}
          <Link
            className="ml-auto inline-flex items-center gap-1.5 py-1 text-sm text-secondary hover:text-accent"
            href="/tags"
          >
            <Tags size={16} aria-hidden />
            搜索标签
          </Link>
        </nav>
        {(category || topic || tag) && (
          <nav
            className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm"
            aria-label="按知识点筛选"
          >
            {selected?.tags.map(({ name }) => (
              <Link
                key={name}
                className="subtag"
                scroll={false}
                href={archiveUrl({ category, topic, tag: name === tag ? "" : name })}
                aria-current={name === tag ? "true" : undefined}
              >
                # {name}
              </Link>
            ))}
            {tag && !selected?.tags.some(({ name }) => name === tag) && (
              <Link
                className="subtag"
                aria-current="true"
                href={archiveUrl({ category, topic })}
                scroll={false}
              >
                # {tag} ×
              </Link>
            )}
            <Link href="/posts" scroll={false} className="ml-auto text-muted hover:text-accent">
              清除筛选
            </Link>
          </nav>
        )}
      </div>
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
  const tag = params.get("tag") || "";
  // Older links used ?tag=React for both levels.
  const legacy = !params.has("topic") && topics.includes(tag);
  return (
    <Archive
      posts={posts}
      category={params.get("category") || ""}
      topic={legacy ? tag : params.get("topic") || ""}
      tag={legacy ? "" : tag}
    />
  );
}
