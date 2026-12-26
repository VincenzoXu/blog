import { Button, buttonVariants } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Download, ImagePlus } from "lucide-react";
import { convertColor } from "@/lib/color";
import { Actions, attempt, CopyButton, Hint } from "./shared";

export function ColorPanel() {
  const [input, setInput] = useState("#315D91");
  const { data, error } = attempt(() => (input.trim() ? convertColor(input) : null));
  return (
    <>
      <div className="tool-bar">
        <label htmlFor="color-value">HEX / RGB / HSL</label>
        <Actions example={() => setInput("rgba(49, 93, 145, 0.8)")} clear={() => setInput("")} />
      </div>
      <div className="tool-field gap-3">
        <input
          type="color"
          className="color-picker"
          aria-label="选择颜色"
          value={data?.base ?? "#315D91"}
          onChange={(e) => setInput(e.target.value)}
        />
        <Input
          id="color-value"
          value={input}
          spellCheck={false}
          placeholder="#315D91"
          onChange={(e) => setInput(e.target.value)}
        />
      </div>
      <Hint error={error}>支持 3、4、6、8 位 HEX 和带透明度的 RGB、HSL。点击色块可取色。</Hint>
      {data && (
        <div className="color-results">
          <div className="color-swatch">
            <div style={{ backgroundColor: data.hex }} />
          </div>
          <dl className="time-results">
            {[
              ["HEX", data.hex],
              ["RGB", data.rgb],
              ["HSL", data.hsl],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>
                  <code>{value}</code>
                  <CopyButton label={label} value={value} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </>
  );
}

type Source = { file: File; image: HTMLImageElement };
type Compressed = { url: string; size: number; width: number; height: number; key: string };
const formats = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" };
type Format = keyof typeof formats;
const accept = [...Object.keys(formats), "image/avif"];
function size(bytes: number) {
  return bytes >= 1048576
    ? (bytes / 1048576).toFixed(2) + " MB"
    : (bytes / 1024).toFixed(1) + " KB";
}

function compress(image: HTMLImageElement, format: Format, quality: number, limit: number) {
  const scale = Math.min(1, limit / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  const width = (canvas.width = Math.max(1, Math.round(image.naturalWidth * scale)));
  const height = (canvas.height = Math.max(1, Math.round(image.naturalHeight * scale)));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("当前浏览器无法处理图片。");
  if (format === "image/jpeg") {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, width, height);
  return new Promise<{ blob: Blob; width: number; height: number }>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob || blob.type !== format)
          reject(new Error("浏览器无法导出该格式，请调整尺寸或选择其他格式。"));
        else resolve({ blob, width, height });
      },
      format,
      quality / 100,
    );
  });
}

export function ImagePanel() {
  const picker = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [source, setSource] = useState<Source | null>(null);
  const [format, setFormat] = useState<Format>("image/webp");
  const [quality, setQuality] = useState(80);
  const [limit, setLimit] = useState("1920");
  const [failure, setFailure] = useState("");
  const [result, setResult] = useState<Compressed | null>(null);
  const max = Number(limit);
  const valid = Number.isInteger(max) && max >= 1 && max <= 8192;
  const current = source?.file === file ? source : null;
  const key = [current?.image.src, format, quality, limit].join("|");
  const output = result?.key === key ? result : null;

  function select(file: File | null) {
    setFailure("");
    setSource(null);
    setResult(null);
    if (file && !accept.includes(file.type)) {
      setFile(null);
      setFailure("请选择 JPG、PNG、WebP 或 AVIF 图片。");
    } else setFile(file);
  }
  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    const image = new window.Image();
    image.src = URL.createObjectURL(file);
    image
      .decode()
      .then(() => {
        if (!cancelled) setSource({ file, image });
      })
      .catch(() => {
        if (!cancelled) setFailure("无法读取图片，请检查格式或更换文件。");
      });
    return () => {
      cancelled = true;
      URL.revokeObjectURL(image.src);
    };
  }, [file]);
  useEffect(() => {
    if (!current || !valid) return;
    let cancelled = false;
    const delay = window.setTimeout(async () => {
      try {
        const { blob, width, height } = await compress(current.image, format, quality, max);
        if (cancelled) return;
        setFailure("");
        setResult({ url: URL.createObjectURL(blob), width, height, size: blob.size, key });
      } catch (error) {
        if (!cancelled) setFailure(error instanceof Error ? error.message : "压缩失败，请重试。");
      }
    }, 240);
    return () => {
      cancelled = true;
      window.clearTimeout(delay);
    };
  }, [current, format, quality, max, valid, key]);
  useEffect(
    () => () => {
      if (result) URL.revokeObjectURL(result.url);
    },
    [result],
  );

  return (
    <>
      <input
        hidden
        ref={picker}
        type="file"
        accept={accept.join(",")}
        onChange={(event) => {
          const next = event.target.files?.[0];
          event.target.value = "";
          if (next) select(next);
        }}
      />
      <Button
        className="image-drop"
        data-loaded={!!file}
        onClick={() => picker.current?.click()}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          const next = event.dataTransfer.files[0];
          if (next) select(next);
        }}
      >
        <ImagePlus size={file ? 21 : 30} />
        <span>{file ? file.name : "点击选择或拖入图片"}</span>
        <small>{file ? "更换图片" : "JPG、PNG、WebP、AVIF"}</small>
      </Button>
      <div className="tool-bar image-settings">
        <div>
          输出格式{" "}
          <SelectField<Format>
            label="输出格式"
            value={format}
            onValueChange={setFormat}
            items={[
              { value: "image/webp", label: "WebP" },
              { value: "image/jpeg", label: "JPEG" },
              { value: "image/png", label: "PNG" },
            ]}
          />
        </div>
        <label>
          最长边{" "}
          <Input
            className="tool-input"
            type="number"
            min={1}
            max={8192}
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
          />{" "}
          px
        </label>
        {format !== "image/png" && (
          <div className="w-52">
            质量 <Slider label="压缩质量" min={1} value={quality} onValueChange={setQuality} />{" "}
            <span className="w-10 text-right tabular-nums">{quality}%</span>
          </div>
        )}
      </div>
      <Hint error={!valid ? "最长边应为 1 至 8192 的整数。" : failure}>
        {file && !output
          ? "正在处理图片…"
          : "等比缩小，不放大小图。" +
            (format === "image/jpeg"
              ? "JPEG 的透明区域会填充白色。"
              : format === "image/png"
                ? "PNG 无损编码，可缩小尺寸以减小体积。"
                : "调整质量或尺寸可进一步减小体积。")}
      </Hint>
      {current && output && (
        <>
          <div className="tool-columns mt-6">
            <figure>
              <div className="image-preview">
                <Image
                  unoptimized
                  src={current.image.src}
                  alt="原图"
                  width={current.image.naturalWidth}
                  height={current.image.naturalHeight}
                />
              </div>
              <figcaption>
                原图 · {current.image.naturalWidth} × {current.image.naturalHeight} ·{" "}
                {size(current.file.size)}
              </figcaption>
            </figure>
            <figure>
              <div className="image-preview">
                <Image
                  unoptimized
                  src={output.url}
                  alt="压缩结果"
                  width={output.width}
                  height={output.height}
                />
              </div>
              <figcaption>
                输出 · {output.width} × {output.height} · {size(output.size)}
              </figcaption>
            </figure>
          </div>
          <div className="tool-bar">
            <strong role="status">
              {output.size < current.file.size
                ? "节省 " + ((1 - output.size / current.file.size) * 100).toFixed(1) + "%"
                : output.size === current.file.size
                  ? "大小未变"
                  : "比原图大 " + size(output.size - current.file.size)}
            </strong>
            <div className="tool-actions">
              <Button onClick={() => select(null)}>清空</Button>
              <a
                className={buttonVariants.default}
                href={output.url}
                download={
                  current.file.name.replace(/\.[^.]+$/, "") + "-compressed." + formats[format]
                }
              >
                <Download size={16} />
                下载图片
              </a>
            </div>
          </div>
        </>
      )}
    </>
  );
}
