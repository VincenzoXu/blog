"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Check, Copy } from "lucide-react";
import { moments, type Moment } from "@/content/illustrations";
import { Postcard } from "./postcard";
import { enterPanel } from "./motion";
import { publicPath } from "@/lib/site";

function Palette({ entry }: { entry: Moment }) {
  const [message, setMessage] = useState("点击色块，复制 HEX 色值。");
  async function copy(color: string) {
    try {
      await navigator.clipboard.writeText(color);
      setMessage(`已复制 ${color}`);
    } catch {
      setMessage(`请手动复制色值 ${color}`);
    }
  }
  return (
    <section ref={enterPanel} className="palette" aria-label="风景色卡">
      <Image
        className="aspect-[1.8] w-full rounded-t-xl object-cover"
        src={publicPath(entry.image)}
        alt={entry.alt}
        width={960}
        height={600}
      />
      <div className="flex overflow-hidden rounded-b-xl">
        {entry.colors.map((color) => (
          <button
            key={color}
            aria-label={`复制 ${color}`}
            onClick={() => copy(color)}
            className="swatch group"
          >
            <span
              className="flex w-full items-center justify-center"
              style={{ backgroundColor: color }}
            >
              <Copy
                size={18}
                className="rounded bg-black/50 p-1 text-white opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
              />
            </span>
            <code>{color}</code>
          </button>
        ))}
      </div>
      <p role="status" className="mt-5 text-center text-sm text-secondary select-text">
        {message}
      </p>
    </section>
  );
}

type Mode = "palette" | "postcard";

function Workspace({ mode, initial }: { mode: Mode; initial: Moment }) {
  const [selected, select] = useState(initial);
  const isCard = mode === "postcard";
  return (
    <>
      <div className="studio-picker" role="group" aria-label="选择插画">
        {moments.map((entry) => (
          <button
            key={entry.id}
            aria-pressed={entry.id === selected.id}
            onClick={() => select(entry)}
          >
            <Image alt="" width={100} height={64} src={publicPath(entry.image)} />
            <span>{entry.title}</span>
            {entry.id === selected.id && <Check aria-hidden size={15} />}
          </button>
        ))}
      </div>
      {isCard ? <Postcard entry={selected} /> : <Palette key={selected.id} entry={selected} />}
      <div className="mt-10 flex flex-wrap justify-between gap-4 border-t border-line pt-6 text-sm text-secondary">
        <Link href="/projects" className="hover:text-accent">
          返回项目列表
        </Link>
        <Link
          href={`/projects/${isCard ? "palette" : "postcard"}?entry=${encodeURIComponent(selected.id)}`}
          className="hover:text-accent"
        >
          {isCard ? "查看这幅画的配色" : "用这幅画做明信片"} →
        </Link>
      </div>
    </>
  );
}

function SelectedWorkspace({ mode }: { mode: Mode }) {
  const id = useSearchParams().get("entry");
  const entry = moments.find((item) => item.id === id) ?? moments[0];
  return entry ? (
    <Workspace key={entry.id} mode={mode} initial={entry} />
  ) : (
    <p className="mt-8">暂时没有可用的插画。</p>
  );
}

export function Studio({ mode, title }: { mode: Mode; title: string }) {
  return (
    <section className="shell pt-10 sm:pt-14">
      <Link
        href="/projects"
        className="inline-flex items-center gap-2 text-sm text-muted hover:text-accent"
      >
        <ArrowLeft size={16} />
        全部项目
      </Link>
      <h1 className="section-heading mt-6">{title}</h1>
      <Suspense fallback={<p className="py-10 text-muted">正在准备插画…</p>}>
        <SelectedWorkspace mode={mode} />
      </Suspense>
    </section>
  );
}
