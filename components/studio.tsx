"use client";

import { Button } from "@/components/ui/button";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Check, Copy, ImagePlus } from "lucide-react";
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
          <Button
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
          </Button>
        ))}
      </div>
      <p role="status" className="mt-5 text-center text-sm text-secondary select-text">
        {message}
      </p>
    </section>
  );
}

type Mode = "palette" | "postcard";

type StudioProps = { mode: Mode; title: string };

function Workspace({ mode, title, initial }: StudioProps & { initial: Moment }) {
  const [selected, setSelected] = useState<Moment | null>(initial);
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  const [notice, setNotice] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  const pending = useRef<HTMLImageElement | null>(null);
  const isCard = mode === "postcard";

  useEffect(
    () => () => {
      pending.current = null;
    },
    [],
  );
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.src);
    },
    [photo],
  );

  function select(entry: Moment | null) {
    pending.current = null;
    setNotice("");
    setSelected(entry);
  }

  async function importPhoto(file: File) {
    pending.current = null;
    if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)) {
      setNotice("请选择 JPG、PNG、WebP 或 AVIF 图片。");
      return;
    }
    const image = new window.Image();
    pending.current = image;
    setNotice("正在读取图片…");
    image.src = URL.createObjectURL(file);
    try {
      await image.decode();
      if (pending.current === image) {
        setPhoto(image);
        select(null);
        return;
      }
    } catch {
      if (pending.current === image) {
        pending.current = null;
        setNotice("无法读取这张图片，请换一张试试。");
      }
    }
    URL.revokeObjectURL(image.src);
  }

  return (
    <>
      <div className="mt-6 flex items-center justify-between gap-3">
        <h1 className="section-heading">{title}</h1>
        {isCard && (
          <>
            <input
              ref={picker}
              hidden
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void importPhoto(file);
              }}
            />
            <Button variant="outline" onClick={() => picker.current?.click()}>
              <ImagePlus size={18} />
              {photo ? "更换图片" : "导入图片"}
            </Button>
          </>
        )}
      </div>
      {notice && (
        <p role="status" className="mt-3 text-right text-sm text-secondary">
          {notice}
        </p>
      )}
      <div
        className="studio-picker"
        role="group"
        aria-label={isCard ? "选择明信片图片" : "选择插画"}
      >
        {photo && (
          <Button className="my-photo" aria-pressed={!selected} onClick={() => select(null)}>
            <Image unoptimized alt="" width={100} height={64} src={photo.src} />
            <span>我的图片</span>
            {!selected && <Check aria-hidden size={15} />}
          </Button>
        )}
        {moments.map((entry) => (
          <Button
            key={entry.id}
            aria-pressed={entry.id === selected?.id}
            onClick={() => select(entry)}
          >
            <Image alt="" width={100} height={64} src={publicPath(entry.image)} />
            <span>{entry.title}</span>
            {entry.id === selected?.id && <Check aria-hidden size={15} />}
          </Button>
        ))}
      </div>
      {isCard ? (
        <Postcard entry={selected ?? initial} photo={selected ? null : photo} />
      ) : (
        selected && <Palette key={selected.id} entry={selected} />
      )}
      <div className="mt-10 flex flex-wrap justify-between gap-4 border-t border-line pt-6 text-sm text-secondary">
        <Link href="/projects" className="hover:text-accent">
          返回项目列表
        </Link>
        {selected && (
          <Link
            href={`/projects/${isCard ? "palette" : "postcard"}?entry=${encodeURIComponent(selected.id)}`}
            className="hover:text-accent"
          >
            {isCard ? "查看这幅画的配色" : "用这幅画做明信片"} →
          </Link>
        )}
      </div>
    </>
  );
}

function SelectedWorkspace(props: StudioProps) {
  const id = useSearchParams().get("entry");
  const entry = moments.find((item) => item.id === id) ?? moments[0];
  return entry ? (
    <Workspace key={entry.id} {...props} initial={entry} />
  ) : (
    <p className="mt-8">暂时没有可用的插画。</p>
  );
}

export function Studio({ mode, title }: StudioProps) {
  return (
    <section className="shell pt-10 sm:pt-14">
      <Link
        href="/projects"
        className="inline-flex items-center gap-2 text-sm text-muted hover:text-accent"
      >
        <ArrowLeft size={16} />
        全部项目
      </Link>
      <Suspense fallback={<h1 className="section-heading mt-6">{title}</h1>}>
        <SelectedWorkspace mode={mode} title={title} />
      </Suspense>
    </section>
  );
}
