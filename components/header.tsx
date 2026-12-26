"use client";

import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Moon, Search, Sun } from "lucide-react";
import type { SearchEntry } from "@/lib/search";
import { publicPath, site } from "@/lib/site";
import { moveMarker } from "./motion";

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
  const nav = useRef<HTMLElement>(null);
  const lastActive = useRef<HTMLAnchorElement | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const loading = useRef(false);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState<SearchEntry[] | null>(null);
  const [failed, setFailed] = useState(false);

  useLayoutEffect(() => {
    const active = nav.current?.querySelector<HTMLAnchorElement>("a[aria-current]") ?? null;
    const previous = lastActive.current;
    lastActive.current = active;
    if (previous && active) return moveMarker(previous, active);
  }, [current]);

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
    <header>
      <div className="shell site-bar">
        <Link href="/" className="brand">
          <Image
            className="brand-icon"
            src={publicPath("/icon.png")}
            unoptimized
            width={36}
            height={36}
            alt=""
          />
          {site.brand}
        </Link>
        <div className="navigation">
          <nav ref={nav} aria-label="主导航">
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
          <div className="flex items-center gap-1 sm:gap-3">
            <Button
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
              <Kbd aria-hidden>/</Kbd>
            </Button>
            <Button className="icon-button" aria-label="切换深浅主题" onClick={toggleTheme}>
              <Moon size={20} className="dark:hidden" />
              <Sun size={20} className="hidden dark:block" />
            </Button>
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
