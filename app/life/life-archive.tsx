"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ArrowRight, BookOpen, Clapperboard, Gamepad2, Headphones, X } from "lucide-react";
import { PostList } from "@/components/posts";
import { WorkSource } from "@/components/work-source";
import { enterPanel } from "@/components/motion";
import { ToggleGroup } from "@/components/ui/toggle-group";
import { SearchField } from "@/components/ui/search-field";
import { lifeUrl, type LifeFilter } from "@/lib/archive";
import { byMonth, groupWorks, matchLife } from "@/lib/life";
import type { Post } from "@/lib/posts";
import { publicPath } from "@/lib/site";

function CategoryIcon({ category }: { category: string }) {
  const Icon =
    category === "音乐"
      ? Headphones
      : category === "游戏"
        ? Gamepad2
        : category === "影视"
          ? Clapperboard
          : BookOpen;
  return <Icon size={15} aria-hidden />;
}

function WorkTile({
  entries,
  category,
  query,
}: {
  entries: Post[];
  category: string;
  query: string;
}) {
  const post = entries[0];
  const cover = entries.find((entry) => entry.cover)?.cover;
  const source = entries.find((entry) => entry.source);
  const multiple = entries.length > 1;
  const url = multiple
    ? lifeUrl(category, { query, collection: post.slug, timeline: true })
    : `/life/${post.slug}`;
  const credit = post.topic !== post.work && post.topic !== post.category ? post.topic : "";
  return (
    <li className="min-w-0">
      <Link className="life-tile group block" href={url}>
        <div className="life-frame" aria-hidden>
          {cover ? (
            <>
              <Image className="life-backdrop" src={publicPath(cover)} alt="" fill unoptimized />
              <Image
                className="life-art"
                src={publicPath(cover)}
                alt=""
                width={400}
                height={post.category === "音乐" ? 400 : 600}
                unoptimized
              />
            </>
          ) : (
            <span className="life-initial">{Array.from(post.work ?? post.title)[0]}</span>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-1 text-[13px]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-accent">
            <CategoryIcon category={post.category} />
            {post.category}
          </span>
          <time className="text-muted" dateTime={post.date}>
            {post.date.replaceAll("-", ".")}
          </time>
        </div>
        <h2 className="mt-2 text-xl font-bold leading-snug tracking-tight group-hover:text-accent group-focus-visible:text-accent">
          {post.work ?? post.title}
          {post.work && credit && (
            <span className="ml-2 inline-block text-sm font-normal tracking-normal text-muted">
              {credit}
            </span>
          )}
        </h2>
        <p className="mt-1.5 text-[15px] leading-relaxed text-balance text-secondary">
          {post.work ? post.title : post.description}
        </p>
        {multiple && (
          <span className="mt-2 inline-flex items-center gap-1 text-sm text-accent">
            {entries.length} 篇随笔 <ArrowRight size={14} />
          </span>
        )}
      </Link>
      {source && <WorkSource post={source} />}
    </li>
  );
}

function Timeline({ posts }: { posts: Post[] }) {
  return Array.from(byMonth(posts), ([date, entries]) => {
    const [year, month] = date.split("-");
    return (
      <section key={date} className="life-month">
        <h2 className="text-lg font-semibold tabular-nums text-accent">
          {year} 年 {Number(month)} 月
        </h2>
        <PostList posts={entries} nested />
      </section>
    );
  });
}

type Props = { posts: Post[]; category?: string } & LifeFilter;

export function LifeArchive({
  posts,
  category = "",
  timeline = false,
  collection,
  query: initialQuery = "",
}: Props) {
  // Typing is synchronous, but Next applies URL changes in a transition.
  // Also follow links and history navigation that change the query externally.
  const [query, setQuery] = useState(initialQuery);
  const [previousQuery, setPreviousQuery] = useState(initialQuery);
  if (initialQuery !== previousQuery) {
    setPreviousQuery(initialQuery);
    setQuery(initialQuery);
  }
  const categories = [...new Set(posts.map((post) => post.category))];
  const scoped = category ? posts.filter((post) => post.category === category) : posts;
  const selected = collection
    ? groupWorks(scoped).find((entries) => entries.some(({ slug }) => slug === collection))
    : undefined;
  const matches = matchLife(selected ?? scoped, query);
  const showTimeline = timeline || !!selected;

  function search(value: string) {
    setQuery(value);
    const url = new URL(location.href);
    if (value) url.searchParams.set("q", value);
    else url.searchParams.delete("q");
    history.replaceState(null, "", url);
  }

  return (
    <section className="life-archive shell pt-10 sm:pt-14">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <h1 className="section-heading">生活随笔</h1>
          <span role="status" className="sr-only text-sm text-muted sm:not-sr-only">
            共 {matches.length} 篇
          </span>
        </div>
        <ToggleGroup
          label="随笔视图"
          options={["收藏墙", "时间线"]}
          value={showTimeline ? "时间线" : "收藏墙"}
          onValueChange={(view) => {
            const url = new URL(location.href);
            url.searchParams.delete("collection");
            if (view === "时间线") url.searchParams.set("view", "timeline");
            else url.searchParams.delete("view");
            history.pushState(null, "", url);
          }}
        />
      </div>
      <div className="life-controls">
        <nav className="flex flex-wrap gap-x-6 gap-y-1 sm:gap-x-9" aria-label="按分类筛选">
          {["", ...categories].map((value) => (
            <Link
              key={value}
              href={lifeUrl(value, { timeline: showTimeline, query })}
              scroll={false}
              aria-current={category === value ? "true" : undefined}
              className="archive-category"
            >
              {value || "全部"}
            </Link>
          ))}
        </nav>
        <SearchField
          compact
          label="搜索生活随笔"
          placeholder="搜索作品、作者或随笔"
          value={query}
          onChange={search}
        />
      </div>
      {selected && (
        <Link
          href={lifeUrl(category, { query })}
          className="mt-5 inline-flex items-center gap-2 font-semibold text-accent hover:underline"
        >
          {selected[0].work ?? selected[0].title} <X size={16} />
          <span className="sr-only">返回收藏墙</span>
        </Link>
      )}
      <div ref={enterPanel} key={JSON.stringify([showTimeline, category, collection])}>
        {!matches.length ? (
          <div className="py-16 text-center text-muted">
            <p role="status">{posts.length ? "没有找到符合条件的随笔。" : "还没有发布随笔。"}</p>
            {posts.length > 0 && (
              <Link
                className="mt-4 inline-block text-accent underline underline-offset-4"
                href={lifeUrl("", { timeline: showTimeline })}
                scroll={false}
              >
                查看全部随笔
              </Link>
            )}
          </div>
        ) : showTimeline ? (
          <Timeline posts={matches} />
        ) : (
          <ul className="life-wall" aria-label="收藏墙">
            {groupWorks(matches).map((entries) => (
              <WorkTile key={entries[0].slug} entries={entries} category={category} query={query} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export function FilteredLife({ posts }: { posts: Post[] }) {
  const params = useSearchParams();
  return (
    <LifeArchive
      posts={posts}
      category={posts.find((post) => post.category === params.get("category"))?.category}
      query={params.get("q") ?? ""}
      collection={params.get("collection") ?? undefined}
      timeline={params.get("view") === "timeline"}
    />
  );
}
