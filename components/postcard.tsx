"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Download } from "lucide-react";
import type { Moment } from "@/content/illustrations";
import { publicPath } from "@/lib/site";
import { Input } from "./ui/input";

function drawCard(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  message: string,
  signature: string,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  ctx.fillStyle = "#fffcf4";
  ctx.fillRect(0, 0, 1440, 1080);

  // Crop to the picture frame without stretching the original artwork.
  const scale = Math.max(1352 / image.naturalWidth, 680 / image.naturalHeight);
  const width = 1352 / scale;
  const height = 680 / scale;
  ctx.drawImage(
    image,
    (image.naturalWidth - width) / 2,
    (image.naturalHeight - height) / 2,
    width,
    height,
    44,
    44,
    1352,
    680,
  );
  ctx.save();
  ctx.translate(1250, 181);
  ctx.rotate(0.18);
  ctx.strokeStyle = ctx.fillStyle = "rgba(255,252,238,.86)";
  ctx.lineWidth = 4;
  for (const radius of [78, 88]) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = -1; i <= 1; i++) {
    const y = i * 16;
    ctx.beginPath();
    ctx.moveTo(-250, y);
    ctx.bezierCurveTo(-186, y - 24, -141, y + 24, -79, y);
    ctx.stroke();
  }
  ctx.textAlign = "center";
  ctx.font = "bold 21px Georgia, serif";
  ctx.fillText("POST CARD", 0, 38);
  ctx.beginPath();
  ctx.moveTo(-48, 4);
  ctx.lineTo(-16, -42);
  ctx.lineTo(15, 4);
  ctx.moveTo(2, -15);
  ctx.lineTo(18, -32);
  ctx.lineTo(46, 4);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = "#203440";
  ctx.font = '40px Georgia,"Songti SC","SimSun",serif';
  const lines: string[] = [];
  let line = "";
  for (const char of message.trim()) {
    if (ctx.measureText(line + char).width > 1290) {
      lines.push(line);
      line = "";
    }
    line += char;
  }
  lines.push(line);
  lines.forEach((value, i) => ctx.fillText(value, 72, 823 + i * 66, 1290));
  ctx.strokeStyle = "#dbd9cf";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(72, 951);
  ctx.lineTo(1368, 951);
  ctx.stroke();
  ctx.fillStyle = "#9a6045";
  ctx.font = "italic 33px Georgia, serif";
  ctx.fillText("From the mountains & the sea", 72, 1020);
  ctx.textAlign = "right";
  ctx.font = '36px Georgia,"Songti SC","SimSun",serif';
  ctx.fillStyle = "#203440";
  ctx.fillText(signature.trim(), 1368, 1020, 780);
  ctx.textAlign = "left";
  return true;
}

export function Postcard({ entry }: { entry: Moment }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [custom, setCustom] = useState<string | null>(null);
  const message = custom ?? entry.text.slice(0, 52);
  const [signature, setSignature] = useState("");
  const [loaded, setLoaded] = useState<{ image: HTMLImageElement; src: string } | null>(null);
  const [failure, setFailure] = useState("");
  const [png, setPng] = useState<{ url: string; key: string } | null>(null);
  const key = JSON.stringify([entry.image, message, signature]);
  const ready = png?.key === key;

  useEffect(() => {
    const image = new window.Image();
    image.onload = () => {
      setFailure("");
      setLoaded({ image, src: entry.image });
    };
    image.onerror = () => setFailure("插画加载失败，请换一幅画或刷新页面。");
    image.src = publicPath(entry.image);
    return () => {
      image.onload = null;
      image.onerror = null;
    };
  }, [entry.image]);

  useEffect(() => {
    if (!canvas.current || loaded?.src !== entry.image) return;
    const surface = canvas.current;
    const drawn = drawCard(surface, loaded.image, message, signature);
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (!drawn) {
        setFailure("浏览器暂不支持画布。");
        return;
      }
      surface.toBlob((blob) => {
        if (cancelled) return;
        if (!blob) {
          setFailure("图片生成失败，请重新选择插画。");
          return;
        }
        setFailure("");
        setPng({ url: URL.createObjectURL(blob), key });
      }, "image/png");
    }, 140);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [loaded, entry.image, key, message, signature]);

  useEffect(
    () => () => {
      if (png) URL.revokeObjectURL(png.url);
    },
    [png],
  );

  return (
    <div className="postcard-workspace">
      <div className="card-desk">
        <canvas
          ref={canvas}
          width={1440}
          height={1080}
          aria-hidden={ready}
          aria-label={`${entry.title}明信片预览：${message} ${signature}`}
        />
        {ready && (
          <Image
            unoptimized
            src={png.url}
            alt={`${entry.title}明信片：${message} ${signature}`}
            width={1440}
            height={1080}
          />
        )}
      </div>
      <div className="card-form">
        <label htmlFor="greeting" className="flex items-center justify-between">
          写一句话 <span className="text-xs text-muted">{message.length} / 52</span>
        </label>
        <textarea
          rows={3}
          id="greeting"
          value={message}
          maxLength={52}
          onChange={(e) => setCustom(e.target.value.replace(/[\r\n]+/g, " "))}
        />
        <button
          className="mb-6 block text-sm text-muted hover:text-accent"
          onClick={() => setCustom(null)}
        >
          恢复默认寄语
        </button>
        <label htmlFor="signature">署名</label>
        <Input
          id="signature"
          value={signature}
          placeholder="选填"
          maxLength={18}
          onChange={(e) => setSignature(e.target.value)}
        />
        <a
          className="download-card"
          aria-disabled={!ready}
          href={ready ? png.url : undefined}
          download={`postcard-${entry.id}.png`}
        >
          <Download size={17} /> 保存为 PNG
        </a>
        <p className="mt-3 text-sm text-muted" role="status">
          {failure || (ready ? "图片在本地生成，也可长按或右键保存。" : "正在生成图片…")}
        </p>
      </div>
    </div>
  );
}
