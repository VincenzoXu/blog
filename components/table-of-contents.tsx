"use client";

import { useEffect, useState } from "react";
import { ChevronDown, List } from "lucide-react";

export type Section = { id: string; title: string; depth: number };

export function TableOfContents({ sections }: { sections: Section[] }) {
  const [active, setActive] = useState<string | undefined>(sections[0]?.id);

  useEffect(() => {
    const headings = sections.map(({ id }) => document.getElementById(id));
    function update() {
      // Short final sections may never reach the top of the viewport.
      const atEnd =
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      if (atEnd) {
        const target = headings.find(
          (heading) => heading?.matches(":target") && heading.getBoundingClientRect().top >= 0,
        );
        if (target || window.scrollY > 0) {
          setActive(target?.id ?? sections.at(-1)?.id);
          return;
        }
      }
      const current = headings.findLast(
        (heading) => heading && heading.getBoundingClientRect().top <= 100,
      );
      setActive(current?.id ?? sections[0]?.id);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener("hashchange", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("hashchange", update);
    };
  }, [sections]);

  const links = (
    <nav aria-label="文章目录">
      {sections.map((section) => (
        <a
          key={section.id}
          href={`#${section.id}`}
          aria-current={active === section.id ? "location" : undefined}
          className={section.depth === 3 ? "subheading" : undefined}
        >
          {section.title}
        </a>
      ))}
    </nav>
  );
  const label = (
    <>
      <List size={16} aria-hidden />
      文章目录
    </>
  );
  return (
    <>
      <aside className="toc toc-side">
        <h2>{label}</h2>
        {links}
      </aside>
      <details className="toc toc-inline">
        <summary>
          {label}
          <ChevronDown className="ml-auto" size={16} />
        </summary>
        {links}
      </details>
    </>
  );
}
