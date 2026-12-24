"use client";

import { useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Moon, Search, Sun, X } from "lucide-react";
import { searchPosts, type SearchEntry } from "@/lib/search";
import { publicPath, site } from "@/lib/site";

const navigation = [
  ["/", "首页"],
  ["/posts", "文章"],
  ["/tags", "标签"],
  ["/projects", "项目"],
  ["/life", "生活"],
  ["/about", "关于"],
];

function toggleTheme() {
  const dark = document.documentElement.classList.toggle("dark");
  try {
    localStorage.setItem("theme", dark ? "dark" : "light");
  } catch {
    /* The current tab still supports theme switching. */
  }
}

export function Header() {
  const current = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<SearchEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const results = index ? searchPosts(index, query) : [];

  async function openSearch() {
    dialog.current?.showModal();
    if (index) return;
    setFailed(false);
    try {
      const response = await fetch(publicPath("/search-index.json"));
      if (!response.ok) throw new Error("搜索索引不可用");
      setIndex(await response.json());
    } catch {
      setFailed(true);
    }
  }

  return (
    <header className="border-b border-line">
      <div className="shell site-bar flex h-[70px] items-center justify-between md:h-20">
        <Link
          href="/"
          className="brand flex items-center gap-1.5 font-serif text-[24px] font-bold tracking-tight sm:gap-2.5 sm:text-[29px]"
        >
          <svg viewBox="0 0 44 36" aria-hidden className="w-8 sm:w-[42px]">
            <circle cx="31" cy="8" r="5" fill="var(--accent)" />
            <path fill="currentColor" d="M0 32 17 4l9 15 4-6 14 19H0Z" />
            <path fill="var(--paper)" d="m8 25 9-16 7 13-7-7-3 6-1-2Zm17 1 5-9 8 11-8-6Z" />
          </svg>
          {site.name}
        </Link>
        <div className="navigation flex items-center gap-3 sm:gap-5 md:gap-7">
          <nav aria-label="主导航" className="flex gap-4 sm:gap-5 md:gap-9">
            {navigation.map(([href, label]) => {
              const active = href === "/" ? current === href : current.startsWith(href);
              return (
                <Link
                  key={href}
                  className="nav-link"
                  href={href}
                  aria-current={active ? "page" : undefined}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
          <span className="hidden h-5 w-px bg-line sm:block" />
          <div className="flex items-center gap-1 sm:gap-3">
            <button className="icon-button" aria-label="搜索文章" onClick={openSearch}>
              <Search size={20} />
            </button>
            <button className="icon-button" aria-label="切换深浅主题" onClick={toggleTheme}>
              <Moon size={20} className="dark:hidden" />
              <Sun size={20} className="hidden dark:block" />
            </button>
          </div>
        </div>
      </div>
      <dialog
        ref={dialog}
        aria-label="搜索文章"
        className="search-dialog"
        onClose={() => setQuery("")}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
      >
        <div className="flex items-center gap-3 border-b border-line p-4">
          <Search size={20} />
          <input
            type="search"
            placeholder="搜索标题、正文、分类或标签…"
            aria-label="全文搜索"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full min-w-0 outline-none"
          />
          <button
            aria-label="关闭搜索"
            className="icon-button"
            onClick={() => dialog.current?.close()}
          >
            <X size={19} />
          </button>
        </div>
        <div className="max-h-[52dvh] overflow-auto p-3" aria-live="polite">
          {results.map(({ post: p, snippet }) => (
            <Link
              key={p.slug}
              className="block rounded-lg px-3 py-4 hover:bg-line"
              href={`/posts/${p.slug}`}
              onClick={() => dialog.current?.close()}
            >
              <span className="mb-1 block text-sm text-muted">
                {p.date} · {p.category}
              </span>
              <span className="font-semibold">{p.title}</span>
              <span className="mt-1 block text-sm leading-relaxed text-secondary wrap-anywhere">
                {snippet}
              </span>
            </Link>
          ))}
          {failed ? (
            <div className="p-6 text-center">
              加载失败，
              <button onClick={openSearch} className="text-accent">
                重新加载
              </button>
            </div>
          ) : !index ? (
            <p className="p-6 text-center text-muted">正在加载文章…</p>
          ) : (
            !results.length && (
              <p className="p-6 text-center text-muted">没有找到相关文章，换个关键词试试。</p>
            )
          )}
        </div>
      </dialog>
    </header>
  );
}
