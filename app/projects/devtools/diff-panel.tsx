import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { useState, useMemo } from "react";
import { ArrowLeftRight } from "lucide-react";
import { jsonDiff, textDiff } from "@/lib/diff";
import { Actions, attempt, CopyButton, Hint } from "./shared";

const samples = {
  json: [
    '{\n  "user": { "name": "Siren", "level": 3 },\n  "draft": true\n}',
    '{\n  "user": { "level": 4, "name": "Siren" },\n  "tags": ["React", "Vue"]\n}',
  ],
  text: [
    "import React from 'react';\n\nconst version = 3;\nexport default version;",
    "import React from 'react';\n\nconst version = 4;\nconsole.log(version);\nexport default version;",
  ],
};
const limit = 500;
export function DiffPanel({ json = false }: { json?: boolean }) {
  const [left, setLeft] = useState(""),
    [right, setRight] = useState("");
  const [trim, setTrim] = useState(false),
    [only, setOnly] = useState(false);
  const { data, error } = useMemo(
    () =>
      attempt(() => {
        if (json) return { changes: jsonDiff(left, right) };
        return { lines: textDiff(left, right, trim) };
      }),
    [left, right, json, trim],
  );
  const changed = data?.lines?.filter((line) => line.kind !== "same");
  const lines = only ? changed : data?.lines;
  const count = data?.changes?.length ?? changed?.length ?? 0;
  const summary =
    data?.changes
      ?.map(({ path, before, after }) => path + "  " + (before ?? "∅") + " → " + (after ?? "∅"))
      .join("\n") ??
    changed?.map((line) => (line.kind === "add" ? "+ " : "- ") + line.value).join("\n");
  const filled = json ? !!(left.trim() && right.trim()) : !!(left || right);
  return (
    <>
      <div className="tool-bar">
        {json ? (
          <span className="text-muted">按字段比较，忽略对象键顺序</span>
        ) : (
          <label>
            <Checkbox checked={trim} onCheckedChange={setTrim} /> 忽略行首尾空格
          </label>
        )}
        <Actions
          example={() => {
            const [a, b] = samples[json ? "json" : "text"];
            setLeft(a);
            setRight(b);
          }}
          clear={() => {
            setLeft("");
            setRight("");
          }}
        />
      </div>
      <div className="tool-pair diff-input">
        <label>
          原始内容
          <Textarea
            value={left}
            placeholder={json ? "粘贴原始 JSON" : "粘贴原始文本"}
            spellCheck={false}
            onChange={(e) => setLeft(e.target.value)}
          />
        </label>
        <Button
          className="tool-swap"
          aria-label="交换两侧内容"
          onClick={() => {
            setLeft(right);
            setRight(left);
          }}
        >
          <ArrowLeftRight size={18} />
        </Button>
        <label>
          新内容
          <Textarea
            value={right}
            placeholder={json ? "粘贴新 JSON" : "粘贴新文本"}
            spellCheck={false}
            onChange={(e) => setRight(e.target.value)}
          />
        </label>
      </div>
      {!filled ? (
        <Hint>{json ? "在两侧输入 JSON，数组按下标比较。" : "按行对比文本，保留换行和缩进。"}</Hint>
      ) : error ? (
        <Hint error={error} />
      ) : (
        <>
          <div className="tool-bar">
            <strong role="status">
              {!count
                ? "内容一致"
                : json
                  ? count + " 处变化"
                  : "新增 " +
                    changed?.filter((row) => row.kind === "add").length +
                    " 行，删除 " +
                    changed?.filter((row) => row.kind === "remove").length +
                    " 行"}
            </strong>
            <div className="tool-actions">
              {!json && (
                <label>
                  <Checkbox checked={only} onCheckedChange={setOnly} /> 只看差异
                </label>
              )}
              <CopyButton label="差异" value={summary ?? ""} />
            </div>
          </div>
          {!!count && (
            <div className="diff-output">
              {data?.changes?.slice(0, limit).map(({ path, before, after }) => (
                <div className="diff-node" key={path}>
                  <code>{path}</code>
                  {before !== undefined && <pre data-diff="remove">− {before}</pre>}
                  {after !== undefined && <pre data-diff="add">+ {after}</pre>}
                </div>
              ))}
              {lines?.slice(0, limit).map(({ kind, left, right, value }, index) => (
                <pre key={index} data-diff={kind}>
                  <span>{left}</span>
                  <span>{right}</span>
                  {kind === "add" ? "+ " : kind === "remove" ? "− " : "  "}
                  {value || " "}
                </pre>
              ))}
            </div>
          )}
          {(lines?.length ?? count) > limit && (
            <Hint>仅预览前 {limit} 项。复制可获取全部差异。</Hint>
          )}
        </>
      )}
    </>
  );
}
