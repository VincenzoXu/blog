"use client";

import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuGroup,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SelectField } from "@/components/ui/select";
import { ToggleGroup } from "@/components/ui/toggle-group";
import { useEffect, useState } from "react";
import {
  ArrowLeftRight,
  Binary,
  Braces,
  Clock3,
  Link2,
  RefreshCw,
  X,
  ChevronDown,
  FileDiff,
  GitCompare,
  Regex,
  KeyRound,
  Fingerprint,
  Palette,
  ImageDown,
  Globe,
  FileType2,
} from "lucide-react";
import { CopyButton } from "./shared";
import { DiffPanel } from "./diff-panel";
import { RegexPanel } from "./regex-panel";
import { TypePanel, JwtPanel, UuidPanel, HttpPanel } from "./data-panels";
import { ColorPanel, ImagePanel } from "./media-panels";
import { enterPanel } from "@/components/motion";
import { Input } from "@/components/ui/input";
import { readTimestamp, readLocalTime, showTime, type TimeUnit } from "@/lib/timestamp";
import { convertText, type TextTool } from "@/lib/text-tools";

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

function ZoneOffset({ ms, zone }: { ms: number; zone: string }) {
  try {
    return showTime(ms, zone).offset;
  } catch {
    return null;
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
        <SelectField
          label="时区"
          icon={<Globe size={16} className="text-accent" aria-hidden />}
          value={zone}
          onValueChange={(next) => {
            if (time && input.source === "date") setDraft({ source: "instant", ms: time.ms });
            setZone(next);
          }}
          items={zones.map(([value, label]) => ({
            value,
            label,
            detail: time && <ZoneOffset ms={time.ms} zone={value} />,
          }))}
        />
        <div className="tool-actions">
          <Button onClick={() => setDraft({ source: "instant", ms: Date.now() })}>
            <RefreshCw size={15} />
            当前时间
          </Button>
          <Button onClick={() => setDraft({ source: "stamp", value: "" })}>
            <X size={16} />
            清空
          </Button>
        </div>
      </div>
      <div className="tool-pair">
        <div>
          <div className="tool-label">
            <label htmlFor="stamp">Unix 时间戳</label>
            <SelectField<TimeUnit>
              label="时间戳单位"
              compact
              value={unit}
              onValueChange={setUnit}
              items={[
                { value: "auto", label: "自动识别" },
                { value: "s", label: "秒 (s)" },
                { value: "ms", label: "毫秒 (ms)" },
              ]}
            />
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
            <Button
              className="text-accent underline"
              onClick={() => setDraft({ ...input, later: !input.later })}
            >
              切换到第{input.later ? "一" : "二"}次
            </Button>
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
        <ToggleGroup
          label="转换方式"
          options={modes}
          value={modes[Number(reverse)]}
          onValueChange={(next) => setReverse(next === modes[1])}
        />
        <div className="tool-actions">
          <Button
            onClick={() =>
              setValue(reverse ? convertText(tool, examples[tool], false) : examples[tool])
            }
          >
            填入示例
          </Button>
          <Button onClick={() => setValue("")}>
            <X size={16} />
            清空
          </Button>
        </div>
      </div>
      <div className="tool-pair">
        <div>
          <div className="tool-label">
            <label htmlFor={tool + "-input"}>输入</label>
          </div>
          <Textarea
            id={tool + "-input"}
            value={value}
            placeholder={"粘贴要" + modes[Number(reverse)] + "的内容"}
            aria-invalid={!!error}
            spellCheck={false}
            autoComplete="off"
            onChange={(event) => setValue(event.target.value)}
          />
        </div>
        <Button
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
        </Button>
        <div>
          <div className="tool-label">
            <label htmlFor={tool + "-output"}>结果</label>
            <CopyButton value={result} label="结果" />
          </div>
          <Textarea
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

const groups = [
  {
    title: "常用转换",
    items: [
      { id: "time", label: "时间戳", icon: Clock3, panel: <TimePanel /> },
      { id: "base64", label: "Base64", icon: Binary, panel: <TextPanel tool="base64" /> },
      { id: "json", label: "JSON", icon: Braces, panel: <TextPanel tool="json" /> },
      { id: "url", label: "URL", icon: Link2, panel: <TextPanel tool="url" /> },
    ],
  },
  {
    title: "数据与文本",
    items: [
      { id: "json-diff", label: "JSON Diff", icon: GitCompare, panel: <DiffPanel json /> },
      { id: "text-diff", label: "文本 Diff", icon: FileDiff, panel: <DiffPanel /> },
      { id: "json-ts", label: "JSON 转 TypeScript", icon: FileType2, panel: <TypePanel /> },
      { id: "regex", label: "正则表达式", icon: Regex, panel: <RegexPanel /> },
    ],
  },
  {
    title: "网络与标识",
    items: [
      { id: "jwt", label: "JWT 解析", icon: KeyRound, panel: <JwtPanel /> },
      { id: "uuid", label: "UUID", icon: Fingerprint, panel: <UuidPanel /> },
      { id: "http", label: "HTTP 状态码", icon: Globe, panel: <HttpPanel /> },
    ],
  },
  {
    title: "设计与图片",
    items: [
      { id: "color", label: "颜色转换", icon: Palette, panel: <ColorPanel /> },
      { id: "image", label: "图片压缩", icon: ImageDown, panel: <ImagePanel /> },
    ],
  },
];
const tools = groups.flatMap((group) => group.items);

export function Toolbox() {
  const [active, setActive] = useState("time");
  const [opened, setOpened] = useState(["time"]);
  function show(id: string) {
    setActive(id);
    setOpened((previous) => (previous.includes(id) ? previous : [...previous, id]));
  }
  function chooseTool(id: string) {
    show(id);
    history.replaceState(null, "", "#" + id);
    requestAnimationFrame(() => {
      const title = document.querySelector<HTMLElement>(
        ".tool-layout [role=region]:not([hidden]) .tool-title",
      );
      if (title && title.getBoundingClientRect().top < 0) title.scrollIntoView({ block: "start" });
    });
  }
  useEffect(() => {
    function fromHash() {
      const id = location.hash.slice(1);
      show(tools.find((tool) => tool.id === id)?.id ?? "time");
    }
    const frame = requestAnimationFrame(fromHash);
    window.addEventListener("hashchange", fromHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", fromHash);
    };
  }, []);
  return (
    <div className="tool-layout">
      <div className="tool-nav" role="group" aria-label="选择工具">
        {groups.map((group, index) => (
          <div key={group.title} className="tool-group">
            <p>{group.title}</p>
            <div>
              {group.items.map(({ id, label, icon: Icon }) => (
                <Button key={id} aria-pressed={active === id} onClick={() => chooseTool(id)}>
                  <Icon size={17} aria-hidden />
                  {label}
                </Button>
              ))}
              {index === 0 && (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    className="tool-more"
                    aria-label="更多工具"
                    data-active={!group.items.some((item) => item.id === active)}
                  >
                    更多 <ChevronDown size={14} />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent aria-label="更多工具">
                    <DropdownMenuRadioGroup value={active} onValueChange={chooseTool}>
                      {groups.slice(1).map(({ title, items }) => (
                        <DropdownMenuGroup key={title}>
                          <DropdownMenuLabel className="block px-3 py-2 text-xs text-muted">
                            {title}
                          </DropdownMenuLabel>
                          {items.map(({ id, label, icon: Icon }) => (
                            <DropdownMenuRadioItem key={id} value={id} label={label}>
                              <Icon size={16} />
                              {label}
                            </DropdownMenuRadioItem>
                          ))}
                        </DropdownMenuGroup>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="min-w-0">
        {tools
          .filter((tool) => opened.includes(tool.id))
          .map(({ id, label, panel, icon: Icon }) => (
            <div
              key={id}
              hidden={active !== id}
              ref={active === id ? enterPanel : undefined}
              role="region"
              aria-label={label}
            >
              <h2 className="tool-title">
                <Icon size={21} />
                {label}
              </h2>
              {panel}
            </div>
          ))}
      </div>
    </div>
  );
}
