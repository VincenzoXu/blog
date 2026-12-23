"use client";

import { useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Moon, Search, Sun, X } from "lucide-react";
import type { Post } from "@/lib/posts";
import { site } from "@/lib/site";

const navigation = [["/", "首页"], ["/posts", "文章"], ["/about", "关于"]];

function toggleTheme() {
  const dark = document.documentElement.classList.toggle("dark");
  try {
    localStorage.setItem("theme", dark ? "dark" : "light");
  } catch { /* The current tab still supports theme switching. */ }
}

export function Header({ posts }: { posts: Post[] }) {
  const current = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const results = posts.filter(p =>
    [p.title, p.description, p.category].some(value => value.toLowerCase().includes(term))
  );

  return (
    <header className="border-b border-line">
      <div className="shell flex h-[70px] items-center justify-between md:h-20">
        <Link href="/" className="flex items-center gap-1.5 font-serif text-[24px] font-bold tracking-tight sm:gap-2.5 sm:text-[29px]">
          <svg viewBox="0 0 44 36" aria-hidden className="w-8 sm:w-[42px]">
            <circle cx="31" cy="8" r="5" fill="var(--accent)" />
            <path fill="currentColor" d="M0 32 17 4l9 15 4-6 14 19H0Z" />
            <path fill="var(--paper)" d="m8 25 9-16 7 13-7-7-3 6-1-2Zm17 1 5-9 8 11-8-6Z"/>
          </svg>
          {site.name}
        </Link>
        <div className="flex items-center gap-3 sm:gap-7">
          <nav aria-label="主导航" className="flex gap-4 sm:gap-9">
            {navigation.map(([href, label]) => {
              const active = href === "/" ? current === href : current.startsWith(href);
              return <Link key={href} className="nav-link" href={href}
                aria-current={active ? "page" : undefined}>{label}</Link>;
            })}
          </nav>
          <span className="hidden h-5 w-px bg-line sm:block" />
          <div className="flex items-center gap-1 sm:gap-3">
            <button className="icon-button" aria-label="搜索文章" onClick={() => dialog.current?.showModal()}>
              <Search size={20} />
            </button>
            <button className="icon-button" aria-label="切换深浅主题" onClick={toggleTheme}>
              <Moon size={20} className="dark:hidden" />
              <Sun size={20} className="hidden dark:block" />
            </button>
          </div>
        </div>
      </div>
      <dialog ref={dialog} aria-label="搜索文章" className="search-dialog" onClose={() => setQuery("")}
        onClick={e => { if (e.target === dialog.current) dialog.current?.close(); }}>
        <div className="flex items-center gap-3 border-b border-line p-4">
          <Search size={20} />
          <input type="search" placeholder="搜索标题、摘要或分类…" aria-label="搜索标题、摘要或分类"
            value={query} onChange={e => setQuery(e.target.value)} className="w-full min-w-0 outline-none" />
          <button aria-label="关闭搜索" className="icon-button" onClick={() => dialog.current?.close()}><X size={19}/></button>
        </div>
        <div className="max-h-[52dvh] overflow-auto p-3">
          {results.map(p => <Link key={p.slug} className="block rounded-lg px-3 py-4 hover:bg-line"
            href={`/posts/${p.slug}`} onClick={() => dialog.current?.close()}>
            <span className="mb-1 block text-sm text-muted">{p.date} · {p.category}</span>
            {p.title}
          </Link>)}
          {!results.length && <p className="p-6 text-center text-muted">没有找到相关文章，换个关键词试试。</p>}
        </div>
      </dialog>
    </header>
  );
}
