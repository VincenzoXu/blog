"use client";

import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { publicPath, site } from "@/lib/site";
import { canAnimate, enterIntro, enterCaption, turnPages } from "./motion";

type Interest = { id: string; label: string; category: string; cover: string };

const storageKey = "blog-interest";
let lastChoice = "";

function readChoice() {
  try {
    return localStorage.getItem(storageKey) || lastChoice;
  } catch {
    return lastChoice;
  }
}

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener("interest-change", notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener("interest-change", notify);
  };
}

function choose(item: Interest, latest: string) {
  // A newly published cover takes precedence over a previous visit's selection.
  lastChoice = `${latest}:${item.id}`;
  try {
    localStorage.setItem(storageKey, lastChoice);
  } catch {
    // Keep the selection in memory when browser storage is unavailable.
  }
  window.dispatchEvent(new Event("interest-change"));
}

function Cover({ item }: { item: Interest }) {
  const square = item.category === "音乐";
  return (
    <Image
      className={square ? "print square-cover" : "print"}
      loading="eager"
      unoptimized
      src={publicPath(item.cover)}
      width={420}
      height={square ? 420 : 630}
      alt=""
    />
  );
}

function layout(current: Interest, interests: Interest[]) {
  const index = interests.indexOf(current);
  const at = (offset: number) => interests[(index + offset + interests.length) % interests.length];
  // Keep several interests visible even when a category holds multiple albums.
  const others = [...interests.slice(index + 1), ...interests.slice(0, index)];
  const different = others.filter((item) => item.category !== current.category);
  const right = different[0] ?? others[0];
  const left =
    different.findLast((item) => item.category !== right?.category) ??
    others.findLast((item) => item !== right);
  return { left, right, at };
}

function Shelf({ current, interests }: { current: Interest; interests: Interest[] }) {
  const { left, right, at } = layout(current, interests);
  const stage = useRef<HTMLDivElement>(null);
  const [turn, setTurn] = useState<{ previous: Interest; direction: number } | null>(null);

  function select(item: Interest, direction: number) {
    setTurn(canAnimate() ? { previous: current, direction } : null);
    choose(item, interests[0].id);
  }

  useLayoutEffect(() => {
    if (!stage.current || !turn) return;
    return turnPages(stage.current, turn.direction, () => setTurn(null));
  }, [turn, current]);

  const previous = turn && layout(turn.previous, interests);
  return (
    <figure className="shelf" aria-label="兴趣收藏">
      <div className="prints" ref={stage}>
        {turn && previous && (
          <div className="outgoing" inert aria-hidden>
            {previous.left && (
              <div className="side-print left-print" data-cover={previous.left.id}>
                <Cover item={previous.left} />
              </div>
            )}
            <div className="main-print" data-cover={turn.previous.id}>
              <Cover item={turn.previous} />
            </div>
            {previous.right && (
              <div className="side-print right-print" data-cover={previous.right.id}>
                <Cover item={previous.right} />
              </div>
            )}
          </div>
        )}
        {left && (
          <button
            className="side-print left-print"
            data-cover={left.id}
            aria-label={`查看${left.label}`}
            onClick={() => select(left, -1)}
          >
            <Cover item={left} />
          </button>
        )}
        <Link
          className="main-print"
          data-cover={current.id}
          href={`/life/${current.id}`}
          aria-label={`阅读随笔：${current.label}`}
        >
          <Cover item={current} />
        </Link>
        {right && (
          <button
            className="side-print right-print"
            data-cover={right.id}
            aria-label={`查看${right.label}`}
            onClick={() => select(right, 1)}
          >
            <Cover item={right} />
          </button>
        )}
      </div>
      <figcaption>
        {interests.length > 1 && (
          <button aria-label="上一件收藏" onClick={() => select(at(-1), -1)}>
            <ArrowLeft size={18} />
          </button>
        )}
        <span aria-live="polite" aria-atomic="true">
          <span key={current.id} ref={enterCaption}>
            <Link href={`/life/${current.id}`}>
              <span className="line-clamp-2 text-balance">{current.label}</span>
              <ArrowUpRight size={14} aria-hidden />
            </Link>
          </span>
        </span>
        {interests.length > 1 && (
          <button aria-label="下一件收藏" onClick={() => select(at(1), 1)}>
            <ArrowRight size={18} />
          </button>
        )}
      </figcaption>
    </figure>
  );
}

export function Collection({ interests }: { interests: Interest[] }) {
  const choice = useSyncExternalStore(subscribe, readChoice, () => "");
  const [latest, id] = choice.split(":");
  const current =
    (latest === interests[0]?.id && interests.find((item) => item.id === id)) || interests[0];
  return (
    <section className="hero shell" aria-label="个人介绍">
      <div className="intro" ref={enterIntro}>
        <h1>
          {site.name}
          <span>.</span>
        </h1>
        <p>
          {site.intro}
          <br />
          {current ? "点开封面，读读我的生活随笔。" : "欢迎翻阅我的文章和项目。"}
        </p>
      </div>
      {current && <Shelf current={current} interests={interests} />}
    </section>
  );
}
