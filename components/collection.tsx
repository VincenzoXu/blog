"use client";

import { Button } from "@/components/ui/button";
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
  // Keep the stack in reading order. With two entries the same neighbour only appears once.
  return {
    left: interests.length > 2 ? at(-1) : null,
    right: interests.length > 1 ? at(1) : null,
    at,
  };
}

function Shelf({ current, interests }: { current: Interest; interests: Interest[] }) {
  const { left, right, at } = layout(current, interests);
  const stage = useRef<HTMLDivElement>(null);
  const start = useRef<{ clientX: number; clientY: number } | null>(null);
  const swiped = useRef(false);
  const [turn, setTurn] = useState<{ previous: Interest; direction: number } | null>(null);

  function select(direction: number) {
    if (interests.length < 2) return;
    setTurn(canAnimate() ? { previous: current, direction } : null);
    choose(at(direction), interests[0].id);
  }

  useLayoutEffect(() => {
    if (!stage.current || !turn) return;
    return turnPages(stage.current, turn.direction, () => setTurn(null));
  }, [turn, current]);

  const previous = turn && layout(turn.previous, interests);
  return (
    <figure
      className="shelf"
      aria-label="兴趣收藏"
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        select(event.key === "ArrowLeft" ? -1 : 1);
      }}
    >
      <div
        className="prints"
        ref={stage}
        onPointerDown={() => {
          swiped.current = false;
        }}
        onTouchStart={({ touches }) => {
          start.current = touches.length === 1 ? touches[0] : null;
        }}
        onTouchEnd={({ changedTouches }) => {
          if (!start.current) return;
          const dx = changedTouches[0].clientX - start.current.clientX;
          const dy = changedTouches[0].clientY - start.current.clientY;
          start.current = null;
          if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
          swiped.current = true;
          select(dx < 0 ? 1 : -1);
        }}
        onClickCapture={(event) => {
          if (swiped.current && event.detail) {
            swiped.current = false;
            event.preventDefault();
            event.stopPropagation();
          }
        }}
      >
        <svg aria-hidden className="orbit" viewBox="0 0 600 330" fill="none">
          <g transform="rotate(-16 300 165)">
            <ellipse
              cx="300"
              cy="165"
              rx="334"
              ry="122"
              stroke="currentColor"
              vectorEffect="non-scaling-stroke"
            />
            <circle cx="4" cy="221.5" r="5" fill="currentColor" />
            <circle cx="623" cy="134" r="4" fill="currentColor" />
          </g>
        </svg>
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
          <Button
            className="side-print left-print"
            data-cover={left.id}
            aria-label={`查看${left.label}`}
            onClick={() => select(-1)}
          >
            <Cover item={left} />
          </Button>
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
          <Button
            className="side-print right-print"
            data-cover={right.id}
            aria-label={`查看${right.label}`}
            onClick={() => select(1)}
          >
            <Cover item={right} />
          </Button>
        )}
      </div>
      <figcaption>
        {interests.length > 1 && (
          <Button aria-label="上一件收藏" onClick={() => select(-1)}>
            <ArrowLeft size={18} />
          </Button>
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
          <Button aria-label="下一件收藏" onClick={() => select(1)}>
            <ArrowRight size={18} />
          </Button>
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
    <section className="hero shell" aria-label="个人介绍" ref={enterIntro}>
      <div className="intro">
        <h1>
          {site.name}
          <span>.</span>
        </h1>
        <p>
          {site.intro}
          <br />
          {current ? "也记下喜欢的游戏、专辑和电影。" : "欢迎翻阅我的文章和项目。"}
        </p>
      </div>
      {current && <Shelf current={current} interests={interests} />}
    </section>
  );
}
