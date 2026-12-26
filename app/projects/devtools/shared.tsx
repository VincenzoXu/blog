import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useEffect, useState } from "react";
import { Check, Copy, X } from "lucide-react";

export function CopyButton({ value, label }: { value: string; label: string }) {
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
    <Button
      type="button"
      className="tool-copy"
      aria-label={"复制" + label}
      title={"复制" + label}
      disabled={!value}
      onClick={copy}
    >
      {status === "已复制" ? <Check size={16} /> : <Copy size={16} />}
      <span role="status">{status}</span>
    </Button>
  );
}

export function Actions({ example, clear }: { example?: () => void; clear: () => void }) {
  return (
    <div className="tool-actions">
      {example && <Button onClick={example}>填入示例</Button>}
      <Button onClick={clear}>
        <X size={16} />
        清空
      </Button>
    </div>
  );
}
export function Output({
  label,
  value,
  placeholder = "转换结果会显示在这里",
}: {
  label: string;
  value: string;
  placeholder?: string;
}) {
  return (
    <div className="min-w-0">
      <div className="tool-label">
        <strong>{label}</strong>
        <CopyButton label={label} value={value} />
      </div>
      <Textarea
        aria-label={label}
        readOnly
        spellCheck={false}
        value={value}
        placeholder={placeholder}
      />
    </div>
  );
}
export function attempt<T>(compute: () => T) {
  try {
    return { data: compute(), error: "" };
  } catch (error) {
    return { data: null, error: error instanceof Error ? error.message : "处理失败，请检查输入。" };
  }
}
export function Hint({ error, children }: { error?: string; children?: React.ReactNode }) {
  return (
    <p className="tool-hint" role="status">
      {error ? <span className="tool-error">{error}</span> : children}
    </p>
  );
}
