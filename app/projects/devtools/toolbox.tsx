"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeftRight,
  Binary,
  Braces,
  Check,
  Clock3,
  Copy,
  Link2,
  RefreshCw,
  X,
} from "lucide-react";
import { enterPanel } from "@/components/motion";
import { Input } from "@/components/ui/input";
import { readTimestamp, readLocalTime, showTime, type TimeUnit } from "@/lib/timestamp";
import { convertText, type TextTool } from "@/lib/text-tools";

const tools = [
  { id: "time", label: "时间戳", icon: Clock3 },
  { id: "base64", label: "Base64", icon: Binary },
  { id: "json", label: "JSON", icon: Braces },
  { id: "url", label: "URL", icon: Link2 },
] as const;

function CopyButton({ value, label }: { value: string; label: string }) {
  const [status, setStatus] = useState("");
  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(""), 2200);
    return () => clearTimeout(timer);
  }, [status]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("已复制");
    } catch {
      setStatus("复制失败，请手动复制");
    }
  }
  return (
    <button
      type="button"
      className="tool-copy"
      aria-label={"复制" + label}
      title={"复制" + label}
      disabled={!value}
      onClick={copy}
    >
      {status === "已复制" ? <Check size={16} /> : <Copy size={16} />}
      <span role="status">{status}</span>
    </button>
  );
}

const zones = [
  ["Asia/Shanghai", "中国 · 上海"],
  ["UTC", "协调世界时 · UTC"],
  ["Europe/Dublin", "爱尔兰 · 都柏林"],
  ["Europe/London", "英国 · 伦敦"],
  ["Europe/Berlin", "德国 · 柏林"],
  ["America/New_York", "美国 · 纽约"],
  ["America/Chicago", "美国 · 芝加哥"],
  ["America/Los_Angeles", "美国 · 洛杉矶"],
  ["Asia/Tokyo", "日本 · 东京"],
  ["Asia/Singapore", "新加坡"],
  ["Asia/Kolkata", "印度 · 加尔各答"],
  ["Australia/Sydney", "澳大利亚 · 悉尼"],
];

type TimeInput =
  { source: "stamp" | "date"; value: string; later?: boolean } | { source: "instant"; ms: number };

function stampText(ms: number, unit: TimeUnit) {
  const seconds = unit === "s" || (unit === "auto" && Math.abs(ms) < 1e10);
  return String(seconds ? ms / 1000 : ms);
}

function resolveTime(input: TimeInput, zone: string, unit: TimeUnit) {
  if (input.source !== "instant" && !input.value.trim()) return {};
  try {
    if (input.source === "date") {
      const matches = readLocalTime(input.value, zone);
      const ms = matches[input.later ? matches.length - 1 : 0];
      return { time: { ...showTime(ms, zone), ms, repeated: matches.length > 1 } };
    }
    const ms = input.source === "instant" ? input.ms : readTimestamp(input.value, unit).ms;
    return { time: { ...showTime(ms, zone), ms, repeated: false } };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "时间无效。" };
  }
}

function TimePanel() {
  const [zone, setZone] = useState("Asia/Shanghai");
  const [unit, setUnit] = useState<TimeUnit>("auto");
  const [draft, setDraft] = useState<TimeInput | null>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const ms = Date.now();
      setDraft((previous) => previous ?? { source: "instant", ms });
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const input = draft ?? { source: "stamp", value: "" };
  const { time, error } = resolveTime(input, zone, unit);
  const stamp = input.source === "stamp" ? input.value : time ? stampText(time.ms, unit) : "";
  const date = input.source === "date" ? input.value : (time?.local ?? "");
  const results = [
    ["Unix 秒", time ? String(time.ms / 1000) : ""],
    ["Unix 毫秒", time ? String(time.ms) : ""],
    ["ISO 8601 · UTC", time?.iso ?? ""],
  ];

  return (
    <>
      <div className="tool-bar">
        <select
          className="tool-zone"
          aria-label="时区"
          value={zone}
          onChange={(event) => {
            if (time && input.source === "date") setDraft({ source: "instant", ms: time.ms });
            setZone(event.target.value);
          }}
        >
          {zones.map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
        <div className="tool-actions">
          <button onClick={() => setDraft({ source: "instant", ms: Date.now() })}>
            <RefreshCw size={15} />
            当前时间
          </button>
          <button onClick={() => setDraft({ source: "stamp", value: "" })}>
            <X size={16} />
            清空
          </button>
        </div>
      </div>
      <div className="tool-pair">
        <div>
          <div className="tool-label">
            <label htmlFor="stamp">Unix 时间戳</label>
            <select
              aria-label="时间戳单位"
              value={unit}
              onChange={(event) => setUnit(event.target.value as TimeUnit)}
            >
              <option value="auto">自动识别</option>
              <option value="s">秒 (s)</option>
              <option value="ms">毫秒 (ms)</option>
            </select>
          </div>
          <div className="tool-field">
            <Input
              id="stamp"
              placeholder="输入秒或毫秒"
              value={stamp}
              autoComplete="off"
              aria-invalid={!!error && input.source === "stamp"}
              onChange={(event) => setDraft({ source: "stamp", value: event.target.value })}
            />
            <CopyButton label="时间戳" value={stamp} />
          </div>
        </div>
        <ArrowLeftRight aria-hidden className="tool-bidirectional" size={19} />
        <div>
          <div className="tool-label">
            <label htmlFor="local-date">当地时间</label>
            <span className="font-mono text-sm text-accent">{time?.offset}</span>
          </div>
          <div className="tool-field">
            <Input
              id="local-date"
              placeholder="YYYY-MM-DD HH:mm:ss.SSS"
              value={date}
              autoComplete="off"
              aria-invalid={!!error && input.source === "date"}
              onChange={(event) => setDraft({ source: "date", value: event.target.value })}
            />
            <CopyButton label="当地时间" value={date} />
          </div>
        </div>
      </div>
      <div className="tool-hint" role="status">
        {error ? (
          <span className="tool-error">{error}</span>
        ) : time?.repeated && input.source === "date" ? (
          <>
            该时间出现两次，当前为第{input.later ? "二" : "一"}次。
            <button
              className="text-accent underline"
              onClick={() => setDraft({ ...input, later: !input.later })}
            >
              切换到第{input.later ? "一" : "二"}次
            </button>
          </>
        ) : unit === "auto" ? (
          "两侧均可编辑。自动识别时，整数部分不超过 10 位按秒计算，其余按毫秒计算。"
        ) : (
          "两侧均可编辑。切换时区将显示同一时刻的当地时间。"
        )}
      </div>
      <dl className="time-results">
        {results.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>
              <code>{value || "—"}</code>
              <CopyButton value={value} label={name} />
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}

const examples = {
  base64: "你好，Siren 👋",
  json: '{"id":9007199254740993,"name":"Siren","tags":["开发","调试"]}',
  url: "调试工具 & Next.js / 100%",
};

function TextPanel({ tool }: { tool: TextTool }) {
  const [value, setValue] = useState("");
  const [reverse, setReverse] = useState(false);
  const modes = tool === "json" ? ["格式化", "压缩"] : ["编码", "解码"];
  let result = "",
    error = "";
  try {
    result = convertText(tool, value, reverse);
  } catch (reason) {
    error = reason instanceof Error ? reason.message : "转换失败。";
  }
  return (
    <>
      <div className="tool-bar">
        <div className="tool-modes" role="group" aria-label="转换方式">
          {modes.map((label, index) => (
            <button
              key={label}
              aria-pressed={reverse === !!index}
              onClick={() => setReverse(!!index)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="tool-actions">
          <button
            onClick={() =>
              setValue(reverse ? convertText(tool, examples[tool], false) : examples[tool])
            }
          >
            填入示例
          </button>
          <button onClick={() => setValue("")}>
            <X size={16} />
            清空
          </button>
        </div>
      </div>
      <div className="tool-pair">
        <div>
          <div className="tool-label">
            <label htmlFor={tool + "-input"}>输入</label>
          </div>
          <textarea
            id={tool + "-input"}
            value={value}
            placeholder={"粘贴要" + modes[Number(reverse)] + "的内容"}
            aria-invalid={!!error}
            spellCheck={false}
            autoComplete="off"
            onChange={(event) => setValue(event.target.value)}
          />
        </div>
        <button
          className="tool-swap"
          aria-label="交换输入与结果"
          title="交换输入与结果"
          disabled={!result}
          onClick={() => {
            setValue(result);
            setReverse(!reverse);
          }}
        >
          <ArrowLeftRight size={18} />
        </button>
        <div>
          <div className="tool-label">
            <label htmlFor={tool + "-output"}>结果</label>
            <CopyButton value={result} label="结果" />
          </div>
          <textarea
            id={tool + "-output"}
            readOnly
            value={result}
            placeholder="转换结果会显示在这里"
            spellCheck={false}
          />
        </div>
      </div>
      <div className="tool-hint" role="status">
        {error ? (
          <span className="tool-error">{error}</span>
        ) : tool === "base64" ? (
          "支持 UTF-8 文本，可解码标准 Base64 和 Base64URL。"
        ) : tool === "json" ? (
          "格式化使用两个空格缩进，保留原始数字精度和字段顺序。"
        ) : (
          "按单个 URL 参数值处理，空格编码为 %20，加号编码为 %2B。"
        )}
      </div>
    </>
  );
}

export function Toolbox() {
  const [active, setActive] = useState<(typeof tools)[number]["id"]>("time");
  return (
    <>
      <div className="tool-tabs" role="group" aria-label="选择工具">
        {tools.map(({ id, label, icon: Icon }) => (
          <button key={id} aria-pressed={active === id} onClick={() => setActive(id)}>
            <Icon size={18} />
            {label}
          </button>
        ))}
      </div>
      {tools.map(({ id, label }) => (
        <div
          key={id}
          hidden={active !== id}
          ref={active === id ? enterPanel : undefined}
          role="region"
          aria-label={label}
        >
          {id === "time" ? <TimePanel /> : <TextPanel tool={id} />}
        </div>
      ))}
    </>
  );
}
