"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import type { GiscusProps } from "@giscus/react";

const Giscus = dynamic(() => import("@giscus/react"), { ssr: false });

function subscribe(notify: () => void) {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

type Config = Pick<GiscusProps, "repo" | "repoId" | "category" | "categoryId">;

export function Comments({ config }: { config: Config }) {
  const dark = useSyncExternalStore(
    subscribe,
    () => document.documentElement.classList.contains("dark"),
    () => false,
  );
  return (
    <Giscus
      {...config}
      mapping="pathname"
      strict="1"
      reactionsEnabled="1"
      inputPosition="top"
      theme={dark ? "dark_dimmed" : "light"}
      lang="zh-CN"
      loading="lazy"
    />
  );
}
