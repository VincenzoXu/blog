"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Moon, Search, Sun } from "lucide-react";
import type { SearchEntry } from "@/lib/search";
import { publicPath, site } from "@/lib/site";

const ArticleSearch = dynamic(() => import("./article-search"));

const navigation = [
  ["/", "首页"],
  ["/posts", "文章"],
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
  const trigger = useRef<HTMLButtonElement>(null);
  const loading = useRef(false);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState<SearchEntry[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if (
        event.key !== "/" ||
        event.defaultPrevented ||
        event.isComposing ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      )
        return;
      if (
        event.target instanceof HTMLElement &&
        (event.target.isContentEditable ||
          event.target.closest("input, textarea, select, [role=dialog]"))
      )
        return;
      event.preventDefault();
      trigger.current?.click();
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  async function openSearch() {
    setOpen(true);
    if (index || loading.current) return;
    loading.current = true;
    setFailed(false);
    try {
      const response = await fetch(publicPath("/search-index.json"));
      if (!response.ok) throw new Error("搜索索引不可用");
      setIndex(await response.json());
    } catch {
      setFailed(true);
    } finally {
      loading.current = false;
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
            <button
              ref={trigger}
              className="search-trigger"
              aria-label="搜索文章"
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-keyshortcuts="/"
              onClick={openSearch}
            >
              <Search size={18} aria-hidden />
              <span>搜索文章</span>
              <kbd aria-hidden>/</kbd>
            </button>
            <button className="icon-button" aria-label="切换深浅主题" onClick={toggleTheme}>
              <Moon size={20} className="dark:hidden" />
              <Sun size={20} className="hidden dark:block" />
            </button>
          </div>
        </div>
      </div>
      {open && (
        <ArticleSearch
          index={index}
          failed={failed}
          onRetry={openSearch}
          onClose={() => setOpen(false)}
          trigger={trigger}
        />
      )}
    </header>
  );
}
