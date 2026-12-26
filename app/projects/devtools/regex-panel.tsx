import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Fragment, useEffect, useState } from "react";
import { publicPath } from "@/lib/site";
import { Actions, Hint } from "./shared";

type Match = { start: number; end: number; groups: string[] };
type Result = { rows?: Match[]; more?: boolean; error?: string };
const options = [
  ["g", "全局"],
  ["i", "忽略大小写"],
  ["m", "多行"],
  ["s", "点号匹配换行"],
  ["u", "Unicode"],
];

function Matches({ text, rows }: { text: string; rows: Match[] }) {
  return (
    <>
      <pre className="regex-preview">
        {rows.map(({ start, end }, index) => (
          <Fragment key={start}>
            {text.slice(rows[index - 1]?.end ?? 0, start)}
            <mark>{text.slice(start, end) || "∅"}</mark>
          </Fragment>
        ))}
        {text.slice(rows.at(-1)?.end ?? 0)}
      </pre>
      <ol className="match-list">
        {rows.map(({ start, end, groups }, index) => (
          <li key={start}>
            <span>
              #{index + 1} · [{start}, {end})
            </span>
            <code>{text.slice(start, end) || "空匹配"}</code>
            {groups.length > 0 && <code className="text-muted">{groups.join("   ")}</code>}
          </li>
        ))}
      </ol>
    </>
  );
}

export function RegexPanel() {
  const [pattern, setPattern] = useState(""),
    [text, setText] = useState(""),
    [flags, setFlags] = useState("g");
  const [result, setResult] = useState<Result>({});
  const { rows, more, error } = result;
  function reset(nextPattern: string, nextText: string, nextFlags: string) {
    if (nextPattern === pattern && nextText === text && nextFlags === flags) return;
    setPattern(nextPattern);
    setText(nextText);
    setFlags(nextFlags);
    setResult({});
  }
  useEffect(() => {
    if (!pattern) return;
    let worker: Worker | undefined, timeout: number;
    const delay = window.setTimeout(() => {
      function finish(data: Result) {
        worker?.terminate();
        window.clearTimeout(timeout);
        setResult(data);
      }
      try {
        worker = new Worker(publicPath("/regex-worker.js"));
        worker.onmessage = (event) => finish(event.data);
        worker.onerror = () => finish({ error: "匹配服务无法启动，请刷新后重试。" });
        timeout = window.setTimeout(
          () => finish({ error: "匹配超过 1 秒，已停止。请简化表达式或缩短文本。" }),
          1000,
        );
        worker.postMessage({ pattern, text, flags });
      } catch {
        finish({ error: "浏览器无法启动独立匹配线程。" });
      }
    }, 180);
    return () => {
      window.clearTimeout(delay);
      window.clearTimeout(timeout);
      worker?.terminate();
    };
  }, [pattern, flags, text]);
  return (
    <>
      <div className="tool-bar">
        <label htmlFor="pattern">JavaScript 正则</label>
        <Actions
          example={() =>
            reset("(?<name>[a-z]+)@(\\w+\\.\\w+)", "Siren@example.com\nhello@blog.dev", "gi")
          }
          clear={() => reset("", "", "g")}
        />
      </div>
      <div className="tool-field gap-3 font-mono">
        <span>/</span>
        <Input
          id="pattern"
          placeholder="输入表达式，无需两侧斜杠"
          value={pattern}
          spellCheck={false}
          onChange={(e) => reset(e.target.value, text, flags)}
        />
        <span className="text-accent pr-2">/{flags}</span>
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2 my-4 text-sm">
        {options.map(([flag, label]) => (
          <label key={flag}>
            <Checkbox
              checked={flags.includes(flag)}
              onCheckedChange={(checked) =>
                reset(pattern, text, checked ? flags + flag : flags.replace(flag, ""))
              }
            />{" "}
            {flag} · {label}
          </label>
        ))}
      </div>
      <label>
        <span className="tool-label">测试文本</span>
        <Textarea
          className="short-input"
          placeholder="粘贴要匹配的文本"
          spellCheck={false}
          value={text}
          onChange={(e) => reset(pattern, e.target.value, flags)}
        />
      </label>
      <Hint error={error}>
        {!pattern
          ? "输入表达式后自动匹配。"
          : !rows
            ? "正在匹配…"
            : more
              ? "仅展示前 500 处匹配。"
              : "匹配 " + rows.length + " 处"}
      </Hint>
      {rows && rows.length > 0 && <Matches rows={rows} text={text} />}
    </>
  );
}
