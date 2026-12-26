"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Download } from "lucide-react";
import type { Moment } from "@/content/illustrations";
import { publicPath } from "@/lib/site";
import { Input } from "./ui/input";

const defaultFooter = "From the mountains & the sea";
const frameWidth = 1352;
const frameHeight = 680;

function drawPhoto(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  position: number,
  fit: boolean,
) {
  const { naturalWidth, naturalHeight } = image;
  const scale = (fit ? Math.min : Math.max)(frameWidth / naturalWidth, frameHeight / naturalHeight);
  const width = naturalWidth * scale;
  const height = naturalHeight * scale;
  const offset = fit ? 0.5 : position / 100;
  ctx.save();
  ctx.translate(44, 44);
  ctx.beginPath();
  ctx.rect(0, 0, frameWidth, frameHeight);
  ctx.clip();
  if (fit) {
    ctx.fillStyle = "#253746";
    ctx.fillRect(0, 0, frameWidth, frameHeight);
  }
  ctx.drawImage(
    image,
    (frameWidth - width) * offset,
    (frameHeight - height) * offset,
    width,
    height,
  );
  ctx.restore();
}

function drawCard(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  message: string,
  footer: string,
  signature: string,
  position: number,
  fit: boolean,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  ctx.fillStyle = "#fffcf4";
  ctx.fillRect(0, 0, 1440, 1080);

  drawPhoto(ctx, image, position, fit);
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
  ctx.textAlign = "right";
  ctx.font = '36px Georgia,"Songti SC","SimSun",serif';
  ctx.fillStyle = "#203440";
  const signatureWidth = Math.min(648, ctx.measureText(signature.trim()).width);
  ctx.fillText(signature.trim(), 1368, 1020, 648);
  ctx.textAlign = "left";
  ctx.fillStyle = "#9a6045";
  ctx.font = 'italic 33px Georgia,"Songti SC","SimSun",serif';
  ctx.fillText(footer.trim(), 72, 1020, signatureWidth ? 1256 - signatureWidth : 1296);
  return true;
}

export function Postcard({ entry, photo }: { entry: Moment; photo: HTMLImageElement | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [custom, setCustom] = useState<string | null>(null);
  const message = custom ?? (photo ? "" : entry.text.slice(0, 52));
  const [footer, setFooter] = useState(defaultFooter);
  const [crop, setCrop] = useState({ src: "", position: 50, fit: false });
  const { position, fit } =
    photo && crop.src === photo.src
      ? crop
      : { position: 50, fit: !!photo && photo.naturalHeight > photo.naturalWidth };
  const title = photo ? "自定义" : entry.title;
  const [signature, setSignature] = useState("");
  const [loaded, setLoaded] = useState<{ image: HTMLImageElement; src: string } | null>(null);
  const [failure, setFailure] = useState("");
  const [png, setPng] = useState<{ url: string; key: string } | null>(null);
  const key = JSON.stringify([
    photo?.src ?? entry.image,
    message,
    footer,
    signature,
    position,
    fit,
  ]);
  const ready = png?.key === key;

  useEffect(() => {
    if (photo) return;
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
  }, [entry.image, photo]);

  useEffect(() => {
    const image = photo ?? (loaded?.src === entry.image ? loaded.image : null);
    if (!canvas.current || !image) return;
    const surface = canvas.current;
    const drawn = drawCard(surface, image, message, footer, signature, position, fit);
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (!drawn) {
        setFailure("浏览器暂不支持画布。");
        return;
      }
      surface.toBlob((blob) => {
        if (cancelled) return;
        if (!blob) {
          setFailure("图片生成失败，请重新选择图片。");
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
  }, [loaded, entry.image, photo, key, message, footer, signature, position, fit]);

  useEffect(
    () => () => {
      if (png) URL.revokeObjectURL(png.url);
    },
    [png],
  );

  return (
    <div className="postcard-workspace">
      <div className="min-w-0">
        <div className="card-desk">
          <canvas
            ref={canvas}
            width={1440}
            height={1080}
            aria-hidden={ready}
            aria-label={`${title}明信片预览：${message} ${footer} ${signature}`}
          />
          {ready && (
            <Image
              unoptimized
              src={png.url}
              alt={`${title}明信片：${message} ${footer} ${signature}`}
              width={1440}
              height={1080}
            />
          )}
        </div>
        {photo && (
          <div className="photo-framing">
            <div role="group" aria-label="图片显示方式">
              {["填满画框", "显示全图"].map((label, index) => (
                <button
                  key={label}
                  aria-pressed={fit === (index === 1)}
                  onClick={() => setCrop({ src: photo.src, position, fit: index === 1 })}
                >
                  {label}
                </button>
              ))}
            </div>
            {!fit && (
              <label>
                {photo.naturalWidth / photo.naturalHeight > frameWidth / frameHeight
                  ? "左右取景"
                  : "上下取景"}
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={position}
                  onChange={(event) =>
                    setCrop({ src: photo.src, position: event.target.valueAsNumber, fit: false })
                  }
                />
              </label>
            )}
          </div>
        )}
      </div>
      <div className="card-form">
        <label htmlFor="greeting" className="flex items-center justify-between">
          写一句话 <span className="text-xs text-muted">{message.length} / 52</span>
        </label>
        <textarea
          rows={3}
          id="greeting"
          placeholder="写下想寄给朋友的话"
          value={message}
          maxLength={52}
          onChange={(e) => setCustom(e.target.value.replace(/[\r\n]+/g, " "))}
        />
        <button
          className="mb-4 block text-sm text-muted hover:text-accent"
          onClick={() => setCustom(null)}
        >
          {photo ? "清空寄语" : "恢复默认寄语"}
        </button>
        <div className="flex items-center justify-between">
          <label htmlFor="postcard-footer">底部文字</label>
          <button
            className="text-sm text-muted hover:text-accent"
            onClick={() => setFooter(defaultFooter)}
          >
            恢复默认
          </button>
        </div>
        <Input
          id="postcard-footer"
          value={footer}
          placeholder="选填，留空则不显示"
          maxLength={36}
          onChange={(event) => setFooter(event.target.value)}
        />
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
          download={`postcard-${photo ? "custom" : entry.id}.png`}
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
