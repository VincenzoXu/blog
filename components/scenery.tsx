"use client";

import { MountainSnow, Trees, Waves } from "lucide-react";
import { useSyncExternalStore } from "react";
import { publicPath, site } from "@/lib/site";

const scenes = [
  { id: "lake", label: "雪山", Icon: MountainSnow },
  { id: "headland", label: "海岸", Icon: Waves },
  { id: "pines", label: "松林", Icon: Trees },
];

const storageKey = "blog-scenery";
let temporaryScene = scenes[0].id;

function readScene() {
  try {
    const saved = localStorage.getItem(storageKey);
    return scenes.find((item) => item.id === saved)?.id ?? temporaryScene;
  } catch {
    return temporaryScene;
  }
}

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener("scenery-change", notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener("scenery-change", notify);
  };
}

function setScene(id: string) {
  temporaryScene = id;
  try {
    localStorage.setItem(storageKey, id);
  } catch {
    // The selection is still available in this tab.
  }
  window.dispatchEvent(new Event("scenery-change"));
}

export function Scenery() {
  const scene = useSyncExternalStore(subscribe, readScene, () => scenes[0].id);
  return (
    <section className="hero" aria-label="个人介绍">
      <div
        key={scene}
        className="landscape"
        aria-hidden
        style={{ backgroundImage: `url("${publicPath(`/images/${scene}.webp`)}")` }}
      />
      <div className="shell relative">
        <h1 className="font-serif font-bold tracking-tight">
          你好，我是 <span>{site.name}</span>
          <em className="text-accent">.</em>
        </h1>
        <p className="mt-4 leading-[1.95] text-secondary">
          {site.intro}
          <br />
          {site.interests}
        </p>
        <div role="group" aria-label="切换首页风景" className="scene-picker">
          {scenes.map(({ id, label, Icon }) => (
            <button key={id} aria-pressed={id === scene} onClick={() => setScene(id)}>
              <Icon aria-hidden size={16} strokeWidth={1.7} />
              {label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
