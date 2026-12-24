"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, Search } from "lucide-react";
import { archiveUrl } from "@/lib/archive";
import { searchTags, type TopicGroup } from "@/lib/tags";

function TopicRow({ group, searching }: { group: TopicGroup; searching: boolean }) {
  const [open, setOpen] = useState(false);
  const { topic, count, tags } = group;
  const expanded = searching || open;
  return (
    <li className="border-b border-line">
      <div className="flex items-center justify-between gap-3 py-4">
        <Link
          className="group inline-flex items-center gap-2 py-1 hover:text-accent"
          href={archiveUrl({ topic })}
        >
          <span className="text-lg font-semibold">{topic}</span>
          <span className="text-sm text-muted">{count} 篇</span>
          <ArrowUpRight aria-hidden size={16} className="text-muted group-hover:text-accent" />
        </Link>
        {!searching && tags.length > 0 && (
          <button
            type="button"
            className="inline-flex items-center gap-2 py-2 text-sm text-secondary hover:text-accent"
            aria-label={`${open ? "收起" : "展开"}${topic}的知识点`}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {tags.length} 个标签
            <ChevronDown aria-hidden size={16} className={open ? "rotate-180" : ""} />
          </button>
        )}
      </div>
      {expanded && tags.length > 0 && (
        <div className="flex flex-wrap gap-2 pb-5">
          {tags.map(({ name, count }) => (
            <Link
              className="tag-link inline-flex items-center gap-2"
              href={archiveUrl({ topic, tag: name })}
              key={name}
            >
              # {name}
              <span className="text-xs text-muted">
                {count}
                <span className="sr-only"> 篇</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </li>
  );
}

export function TagSearch({ groups }: { groups: TopicGroup[] }) {
  const [query, setQuery] = useState("");
  const results = searchTags(groups, query);
  const searching = query.trim().length > 0;
  return (
    <section className="reading">
      <h1 className="section-heading">标签搜索</h1>
      <label className="mt-6 flex items-center gap-3 rounded-xl border border-line bg-line/25 px-4 py-3.5 text-muted focus-within:border-accent">
        <Search aria-hidden size={20} />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="搜索标签"
          placeholder="搜索主题或知识点，如 Vue、Hooks、响应式"
          className="w-full min-w-0 text-base text-ink outline-none placeholder:text-sm placeholder:text-muted"
        />
      </label>
      <div className="mt-6 flex items-center justify-between border-b border-line pb-3 text-sm text-muted">
        <p aria-live="polite">
          {searching ? `匹配 ${results.length} 个主题` : `全部主题 · ${groups.length}`}
        </p>
        {searching ? (
          <button className="hover:text-accent" onClick={() => setQuery("")}>
            清空搜索
          </button>
        ) : (
          <Link href="/posts" className="hover:text-accent">
            查看全部文章 →
          </Link>
        )}
      </div>
      {results.length ? (
        <ul>
          {results.map((group) => (
            <TopicRow key={group.topic} group={group} searching={searching} />
          ))}
        </ul>
      ) : (
        <p className="py-16 text-center text-muted">没有匹配的标签，试试其他关键词。</p>
      )}
    </section>
  );
}
