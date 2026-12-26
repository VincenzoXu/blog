"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, List } from "lucide-react";

import type { Section } from "@/lib/markdown";
import { highlightSection } from "./motion";

export function TableOfContents({ sections }: { sections: Section[] }) {
  const [active, setActive] = useState<string | undefined>(sections[0]?.id);
  const destination = useRef<string | null>(null);
  const sidebar = useRef<HTMLElement>(null);

  useEffect(() => {
    // Scroll only the sidebar. scrollIntoView could interrupt native anchor navigation.
    function revealCurrent() {
      const panel = sidebar.current;
      if (!panel?.clientHeight || panel.scrollHeight <= panel.clientHeight) return;
      const link = panel.querySelector("[aria-current]");
      if (!link) return;
      const { top, bottom } = link.getBoundingClientRect();
      const bounds = panel.getBoundingClientRect();
      if (top < bounds.top) panel.scrollTop += top - bounds.top;
      else if (bottom > bounds.bottom) panel.scrollTop += bottom - bounds.bottom;
    }
    revealCurrent();
    window.addEventListener("resize", revealCurrent);
    return () => window.removeEventListener("resize", revealCurrent);
  }, [active]);

  useEffect(() => {
    const headings = sections.map(({ id }) => document.getElementById(id));
    // Keep native anchor navigation, including history, focus and scroll margins.
    let clearHighlight: (() => void) | undefined;
    function onArrival() {
      if (!destination.current) return;
      const heading = document.getElementById(destination.current);
      destination.current = null;
      if (!heading?.matches(":target")) return;
      const { top, bottom } = heading.getBoundingClientRect();
      if (top < 0 || bottom > window.innerHeight) return;
      clearHighlight?.();
      clearHighlight = highlightSection(heading);
    }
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
    document.addEventListener("scrollend", onArrival);
    window.addEventListener("resize", update);
    window.addEventListener("hashchange", update);
    return () => {
      clearHighlight?.();
      document.removeEventListener("scrollend", onArrival);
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
          onClick={(event) => {
            if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
              destination.current = section.id;
            }
          }}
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
      <aside ref={sidebar} className="toc toc-side">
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
