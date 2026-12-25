"use client";

import Link from "next/link";
import { useState, type RefObject } from "react";
import { ArrowUpRight, SearchX, X } from "lucide-react";
import { searchPosts, type SearchEntry } from "@/lib/search";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "./ui/dialog";
import { SearchField } from "./ui/search-field";

type ArticleSearchProps = {
  index: SearchEntry[] | null;
  failed: boolean;
  onRetry: () => void;
  onClose: () => void;
  trigger: RefObject<HTMLButtonElement | null>;
};

export default function ArticleSearch({
  index,
  failed,
  onRetry,
  onClose,
  trigger,
}: ArticleSearchProps) {
  const [query, setQuery] = useState("");
  const results = index ? searchPosts(index, query) : [];

  return (
    <Dialog
      defaultOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="search-dialog" finalFocus={trigger}>
        <DialogTitle className="sr-only">搜索文章</DialogTitle>
        <div className="flex items-center gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
          <SearchField
            label="全文搜索"
            placeholder="搜索标题、正文或标签"
            value={query}
            onChange={setQuery}
          />
          <DialogClose className="search-close" aria-label="关闭搜索">
            <kbd className="hidden sm:block">Esc</kbd>
            <X size={19} className="sm:hidden" aria-hidden />
          </DialogClose>
        </div>
        {failed ? (
          <p role="alert" className="py-10 text-center text-sm text-muted">
            搜索索引加载失败，
            <button onClick={onRetry} className="text-ink underline underline-offset-4">
              重新加载
            </button>
          </p>
        ) : !index ? (
          <p role="status" className="py-10 text-center text-sm text-muted">
            正在加载文章…
          </p>
        ) : !results.length ? (
          <div role="status" className="py-10 text-center">
            <SearchX className="mx-auto mb-3 text-muted" aria-hidden />
            <p className="font-medium">没有找到相关文章</p>
            <p className="mt-1 text-sm text-muted">试试更短的关键词，或搜索技术标签。</p>
          </div>
        ) : (
          <>
            <p role="status" className="px-5 pt-4 pb-2 text-xs text-muted sm:px-6">
              {query.trim() ? `找到 ${results.length} 篇文章` : "最新文章"}
            </p>
            <ul key={query} className="search-results">
              {results.map(({ post, snippet }) => (
                <li key={`${post.section}/${post.slug}`}>
                  <Link
                    className="search-result group"
                    href={`/${post.section}/${post.slug}`}
                    onClick={onClose}
                  >
                    <span className="flex items-center gap-2 text-xs text-muted">
                      <span className="font-medium text-secondary">
                        {post.section === "life" ? `生活 · ${post.category}` : post.topic}
                      </span>
                      <span aria-hidden>·</span>
                      <time dateTime={post.date}>{post.date.replaceAll("-", ".")}</time>
                    </span>
                    <span className="mt-1 flex items-center justify-between gap-3 font-semibold">
                      {post.title}
                      <ArrowUpRight
                        aria-hidden
                        size={17}
                        className="shrink-0 text-muted group-hover:text-accent"
                      />
                    </span>
                    <span className="mt-1 line-clamp-2 text-sm leading-relaxed text-secondary wrap-anywhere">
                      {snippet}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
