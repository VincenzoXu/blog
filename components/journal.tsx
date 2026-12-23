"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Mail, Maximize2, X } from "lucide-react";
import type { Moment } from "@/content/life";
import { publicPath } from "@/lib/site";

export function Journal({ entries }: { entries: Moment[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const current = entries[index];
  const step = (direction: number) =>
    setIndex((previous) => (previous + direction + entries.length) % entries.length);
  return (
    <>
      <ol className="border-y border-line divide-y divide-line">
        {entries.map((entry, i) => (
          <li className="journal-entry" key={entry.id} id={entry.id}>
            <button
              aria-label={`放大查看：${entry.title}`}
              className="journal-image group"
              onClick={() => {
                setIndex(i);
                dialog.current?.showModal();
              }}
            >
              <Image
                alt={entry.alt}
                src={publicPath(entry.image)}
                width={720}
                height={450}
                className="size-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
              />
              <Maximize2
                size={18}
                className="absolute right-4 bottom-4 text-white drop-shadow-md"
              />
            </button>
            <div>
              <time className="text-sm tracking-wide text-muted" dateTime={entry.date}>
                {entry.date.replaceAll("-", ".")}
              </time>
              <h2 className="mt-2 mb-3 font-serif text-2xl font-bold">{entry.title}</h2>
              <p className="max-w-md leading-loose text-secondary">{entry.text}</p>
              <Link
                className="mt-5 inline-flex items-center gap-2 text-sm hover:text-accent"
                href={`/projects/postcard?entry=${encodeURIComponent(entry.id)}`}
              >
                <Mail size={16} /> 做成明信片
              </Link>
            </div>
          </li>
        ))}
      </ol>
      <dialog
        className="lightbox"
        aria-label="浏览手记插画"
        ref={dialog}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") step(-1);
          if (e.key === "ArrowRight") step(1);
        }}
      >
        <div className="relative">
          <button
            aria-label="关闭大图"
            onClick={() => dialog.current?.close()}
            className="absolute top-3 right-3 z-10 rounded-full bg-black/50 p-2 text-white hover:bg-black/75"
          >
            <X size={20} />
          </button>
          <Image
            key={current.id}
            src={publicPath(current.image)}
            width={1200}
            height={750}
            alt={current.alt}
            className="max-h-[68dvh] w-full object-contain"
          />
          <div className="flex items-center justify-between gap-3 px-3 py-4 sm:px-6">
            <button
              aria-label="上一张"
              className="icon-button"
              onClick={() => step(-1)}
              disabled={entries.length < 2}
            >
              <ArrowLeft size={19} />
            </button>
            <p aria-live="polite">
              {current.title}{" "}
              <span className="ml-2 text-sm text-muted">
                {index + 1} / {entries.length}
              </span>
            </p>
            <button
              aria-label="下一张"
              className="icon-button"
              onClick={() => step(1)}
              disabled={entries.length < 2}
            >
              <ArrowRight size={19} />
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
