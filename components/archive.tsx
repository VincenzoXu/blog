"use client";

import Link from "next/link";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { SearchField } from "./ui/search-field";
import { archiveUrl, lifeUrl, type ArchiveFilter } from "@/lib/archive";
import type { Post } from "@/lib/posts";
import { searchTags, topics } from "@/lib/tags";
import { PostList } from "./posts";

type ArchiveProps = ArchiveFilter & { posts: Post[]; life?: boolean };

function TopicTags({ tags, category, topic, tag }: ArchiveFilter & { tags: string[] }) {
  const [query, setQuery] = useState("");
  const visible = searchTags(tags, query);

  return (
    <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm" aria-label="按知识点筛选">
      {tags.length > 0 && (
        <SearchField
          compact
          label={`搜索 ${topic} 下的小标签`}
          placeholder="搜索小标签"
          value={query}
          onChange={setQuery}
        />
      )}
      {tag && !visible.includes(tag) && (
        <Link
          className="subtag"
          aria-current="true"
          href={archiveUrl({ category, topic })}
          scroll={false}
        >
          # {tag} ×
        </Link>
      )}
      {visible.map((name) => (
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
      {!!tags.length && !visible.length && (
        <span role="status" className="text-muted">
          没有匹配的小标签
        </span>
      )}
    </nav>
  );
}

export function Archive({
  posts,
  category = "",
  topic = "",
  tag = "",
  life = false,
}: ArchiveProps) {
  const categories = [...new Set(posts.map((post) => post.category))];
  const group = posts.filter((post) => !category || post.category === category);
  const available = new Set(group.map((post) => post.topic));
  const scoped = topic ? group.filter((post) => post.topic === topic) : group;
  const tags = topic ? [...new Set(scoped.flatMap((post) => post.tags))] : [];
  const matches = tag ? scoped.filter((post) => post.tags.includes(tag)) : scoped;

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
        <h1 className="section-heading">{life ? "生活随笔" : "全部文章"}</h1>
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
            href={life ? lifeUrl(value) : categoryUrl(value)}
            scroll={false}
            aria-current={category === value ? "true" : undefined}
            className="archive-category"
          >
            {value || "全部"}
          </Link>
        ))}
      </nav>
      {!life && (
        <div className="space-y-3 border-b border-line py-5">
          <nav className="flex flex-wrap items-center gap-2" aria-label="按主题筛选">
            {topics
              .filter((value) => available.has(value))
              .map((value) => (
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
            {(category || topic || tag) && (
              <Link
                href="/posts"
                scroll={false}
                className="ml-auto text-sm text-muted hover:text-accent"
              >
                清除筛选
              </Link>
            )}
          </nav>
          {(tags.length > 0 || tag) && (
            <TopicTags
              key={archiveUrl({ category, topic, tag })}
              tags={tags}
              category={category}
              topic={topic}
              tag={tag}
            />
          )}
        </div>
      )}
      {matches.length || !posts.length ? (
        <PostList posts={matches} />
      ) : (
        <div className="py-16 text-center text-muted">
          <p className="mb-4">没有同时符合这些条件的文章。</p>
          <Link
            href={life ? "/life" : "/posts"}
            scroll={false}
            className="text-ink underline underline-offset-4"
          >
            {life ? "查看全部随笔" : "查看全部文章"}
          </Link>
        </div>
      )}
    </section>
  );
}

export function FilteredArchive({ posts, life = false }: ArchiveProps) {
  const params = useSearchParams();
  const category = posts.find((post) => post.category === params.get("category"))?.category;
  if (life) return <Archive posts={posts} life category={category} />;
  const tag = params.get("tag") || "";
  // Older links used ?tag=React for both levels.
  const legacy = !params.has("topic") && topics.includes(tag);
  return (
    <Archive
      posts={posts}
      category={category}
      topic={legacy ? tag : params.get("topic") || ""}
      tag={legacy ? "" : tag}
    />
  );
}
