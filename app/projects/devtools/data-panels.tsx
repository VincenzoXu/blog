import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { SelectField } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
import { RefreshCw } from "lucide-react";
import { jsonToTypeScript } from "@/lib/json-types";
import { parseJWT } from "@/lib/text-tools";
import { statusCodes } from "@/content/http-status";
import { Actions, attempt, CopyButton, Hint, Output } from "./shared";

export function TypePanel() {
  const [value, setValue] = useState("");
  const [name, setName] = useState("ResponseData");
  const { data, error } = attempt(() => (value.trim() ? jsonToTypeScript(value, name.trim()) : ""));
  return (
    <>
      <div className="tool-bar">
        <label>
          类型名{" "}
          <Input
            className="tool-input"
            value={name}
            spellCheck={false}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <Actions
          example={() => {
            setName("UserList");
            setValue(
              '[\n  { "id": 1, "name": "Siren", "roles": ["dev"] },\n  { "id": 2, "name": null }\n]',
            );
          }}
          clear={() => setValue("")}
        />
      </div>
      <div className="tool-columns">
        <label>
          <span className="tool-label">JSON 数据</span>
          <Textarea
            value={value}
            spellCheck={false}
            placeholder="粘贴接口返回的 JSON"
            onChange={(e) => setValue(e.target.value)}
          />
        </label>
        <Output label="TypeScript" value={data ?? ""} />
      </div>
      <Hint error={error}>
        合并数组内的对象类型，缺失字段标为可选，空数组推断为 Array&lt;unknown&gt;。
      </Hint>
    </>
  );
}

const claims = { iat: "签发", nbf: "生效", exp: "过期" };
function ClaimTimes({ times }: { times: ReturnType<typeof parseJWT>["times"] }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <dl className="time-results jwt-times">
      {times.map(({ key, ms, iso }) => (
        <div key={key}>
          <dt>
            {claims[key]} · {key}
          </dt>
          <dd>
            <code>{iso}</code>
            {key !== "iat" && ms !== undefined && Number.isFinite(ms) && (
              <span className="text-sm text-accent">
                {key === "exp"
                  ? now >= ms
                    ? "已过期"
                    : "未过期"
                  : now >= ms
                    ? "已生效"
                    : "尚未生效"}
              </span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function JwtPanel() {
  const [token, setToken] = useState("");
  const { data, error } = attempt(() => (token.trim() ? parseJWT(token) : null));
  return (
    <>
      <div className="tool-bar">
        <label htmlFor="jwt-input">JWT 文本</label>
        <Actions
          example={() =>
            setToken(
              "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJTaXJlbiIsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoxNzAwMDAzNjAwfQ.ZGVtbw",
            )
          }
          clear={() => setToken("")}
        />
      </div>
      <Textarea
        className="short-input"
        id="jwt-input"
        spellCheck={false}
        autoComplete="off"
        placeholder="粘贴三段式 JWT，支持 Bearer 前缀"
        value={token}
        onChange={(e) => setToken(e.target.value)}
      />
      <Hint>仅解码 Header 和 Payload，未验证签名。时间按 UTC 展示，不能据此判断身份是否可信。</Hint>
      {error && <Hint error={error} />}
      {data && data.times.length > 0 && <ClaimTimes times={data.times} />}
      <div className="tool-columns mt-5">
        <Output label="Header" value={data?.header ?? ""} placeholder="令牌头部" />
        <Output label="Payload" value={data?.payload ?? ""} placeholder="声明与数据" />
      </div>
    </>
  );
}

export function UuidPanel() {
  const [amount, setAmount] = useState("5"),
    [upper, setUpper] = useState(false),
    [hyphens, setHyphens] = useState(true);
  const [ids, setIds] = useState<string[]>([]);
  const count = Number(amount);
  const valid = Number.isInteger(count) && count >= 1 && count <= 1000;
  const [failure, setFailure] = useState("");
  const value = ids
    .map((id) => {
      const text = hyphens ? id : id.replaceAll("-", "");
      return upper ? text.toUpperCase() : text;
    })
    .join("\n");
  function generate() {
    if (!valid) return;
    if (!globalThis.crypto?.randomUUID) {
      setFailure("需要在 HTTPS 或 localhost 下使用支持 randomUUID 的浏览器。");
      return;
    }
    setIds(Array.from({ length: count }, () => crypto.randomUUID()));
  }
  return (
    <>
      <div className="tool-bar">
        <label>
          生成数量{" "}
          <Input
            className="tool-input"
            type="number"
            value={amount}
            min={1}
            max={1000}
            onChange={(e) => setAmount(e.target.value)}
          />
        </label>
        <label>
          <Checkbox checked={upper} onCheckedChange={setUpper} /> 大写
        </label>
        <label>
          <Checkbox checked={hyphens} onCheckedChange={setHyphens} /> 保留连字符
        </label>
        <Button variant="default" onClick={generate} disabled={!valid}>
          <RefreshCw size={16} />
          生成 UUID
        </Button>
      </div>
      <Output
        label={"UUID v4 · " + ids.length + " 条"}
        value={value}
        placeholder="点击生成，每行一个 UUID"
      />
      <Hint error={valid ? failure : "请输入 1 到 1000 之间的整数。"}>
        使用浏览器的 crypto.randomUUID() 在本地生成，每次最多 1000 条。
      </Hint>
    </>
  );
}

export function HttpPanel() {
  const [query, setQuery] = useState(""),
    [group, setGroup] = useState(0);
  const search = query.trim().toLowerCase();
  const rows = statusCodes.filter(
    ([code, name, description]) =>
      (!group || Math.floor(code / 100) === group) &&
      (code + " " + name + " " + description).toLowerCase().includes(search),
  );
  return (
    <>
      <div className="tool-bar">
        <Input
          className="tool-input grow"
          type="search"
          value={query}
          aria-label="搜索状态码"
          placeholder="搜索状态码、英文名称或中文说明"
          onChange={(e) => setQuery(e.target.value)}
        />
        <SelectField
          label="状态码类别"
          value={group}
          onValueChange={setGroup}
          items={[
            "全部类别",
            "1xx · 信息",
            "2xx · 成功",
            "3xx · 重定向",
            "4xx · 客户端错误",
            "5xx · 服务端错误",
          ].map((label, value) => ({ value, label }))}
        />
      </div>
      <div className="flex justify-between text-muted text-sm mb-3">
        <span role="status">{rows.length} 条结果</span>
        <a
          className="text-accent hover:underline"
          href="https://www.iana.org/assignments/http-status-codes/"
          target="_blank"
          rel="noreferrer"
        >
          IANA 登记表 ↗
        </a>
      </div>
      {!rows.length && <Hint>没有找到状态码，请更换关键词或类别。</Hint>}
      <ul className="http-list">
        {rows.map(([code, name, description]) => (
          <li key={code}>
            <code>{code}</code>
            <div>
              <strong>{name}</strong>
              <p>{description}</p>
            </div>
            <CopyButton value={code + " " + name} label={String(code)} />
          </li>
        ))}
      </ul>
    </>
  );
}
