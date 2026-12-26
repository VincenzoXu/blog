"use client";

import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import Link from "next/link";
import { useId, useMemo, useState, type KeyboardEvent, type RefObject } from "react";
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
  const [active, setActive] = useState<number | null>(null);
  const results = useMemo(() => (index ? searchPosts(index, query) : []), [index, query]);
  const listId = useId();
  const resultId = (position: number) => `${listId}-${position}`;

  function navigateResults(event: KeyboardEvent<HTMLInputElement>) {
    // Some IMEs finish composition just before dispatching the confirming Enter.
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
    if (
      !results.length ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;

    if (event.key === "Enter") {
      event.preventDefault();
      if (!event.repeat) document.getElementById(resultId(active ?? 0))?.click();
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const next =
      event.key === "ArrowDown"
        ? ((active ?? -1) + 1) % results.length
        : ((active ?? 0) + results.length - 1) % results.length;
    setActive(next);
    document
      .getElementById(resultId(next))
      ?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }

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
            aria-controls={results.length ? listId : undefined}
            aria-describedby={results.length ? `${listId}-hint` : undefined}
            aria-activedescendant={active === null ? undefined : resultId(active)}
            onKeyDown={navigateResults}
            onBlur={() => setActive(null)}
            onChange={(value) => {
              setActive(null);
              setQuery(value);
            }}
          />
          <DialogClose className="search-close" aria-label="关闭搜索">
            <Kbd className="hidden sm:block">Esc</Kbd>
            <X size={19} className="sm:hidden" aria-hidden />
          </DialogClose>
        </div>
        {failed ? (
          <p role="alert" className="py-10 text-center text-sm text-muted">
            搜索索引加载失败，
            <Button onClick={onRetry} className="text-ink underline underline-offset-4">
              重新加载
            </Button>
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
            <div className="flex items-center justify-between px-5 pt-4 pb-2 text-xs text-muted sm:px-6">
              <p role="status">{query.trim() ? `找到 ${results.length} 篇文章` : "最新文章"}</p>
              <span id={`${listId}-hint`} className="hidden sm:inline">
                ↑↓ 选择　Enter 打开
              </span>
            </div>
            <ul key={query} id={listId} className="search-results">
              {results.map(({ post, snippet }, position) => (
                <li key={`${post.section}/${post.slug}`}>
                  <Link
                    id={resultId(position)}
                    data-active={active === position ? "" : undefined}
                    className="search-result group data-active:bg-accent/10 data-active:inset-ring-1 data-active:inset-ring-accent/50"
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
                        className="shrink-0 text-muted group-hover:text-accent group-data-active:text-accent"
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
