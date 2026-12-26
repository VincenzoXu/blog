export type TextTool = "base64" | "json" | "url";

function encodeBase64(value: string) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(binary);
}

function decodeBase64(value: string) {
  let binary: string;
  try {
    binary = atob(value.replaceAll("-", "+").replaceAll("_", "/"));
  } catch {
    throw new Error("Base64 无效，请检查字符和末尾的填充符。");
  }
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    throw new Error("解码结果不是有效的 UTF-8 文本。");
  }
}

function formatJSON(value: string, compact: boolean) {
  try {
    JSON.parse(value);
  } catch (error) {
    const position = error instanceof Error && /position (\d+)/.exec(error.message);
    throw new Error(
      position
        ? "JSON 格式有误，请检查第 " + (Number(position[1]) + 1) + " 个字符附近。"
        : "JSON 格式有误，请检查引号、逗号和括号。",
    );
  }
  // Only change whitespace. Parsing and re-serializing can silently round large IDs.
  const tokens = value.match(/"(?:\\.|[^"\\])*"|[{}[\],:]|[^\s{}[\],:"]+/g) ?? [];
  if (compact) return tokens.join("");
  let depth = 0;
  const newline = () => "\n" + "  ".repeat(depth);
  return tokens
    .map((token, index) => {
      if (token === "{" || token === "[") {
        if (tokens[index + 1] === "}" || tokens[index + 1] === "]") return token;
        if (++depth > 256) throw new Error("JSON 嵌套超过 256 层，无法展开。");
        return token + newline();
      }
      if (token === "}" || token === "]") {
        if (tokens[index - 1] === "{" || tokens[index - 1] === "[") return token;
        depth--;
        return newline() + token;
      }
      if (token === ",") return "," + newline();
      if (token === ":") return ": ";
      return token;
    })
    .join("");
}

export function convertText(tool: TextTool, value: string, reverse: boolean) {
  if (value === "") return "";
  if (tool === "base64") return reverse ? decodeBase64(value) : encodeBase64(value);
  if (tool === "json") return formatJSON(value, reverse);
  try {
    return reverse ? decodeURIComponent(value) : encodeURIComponent(value);
  } catch {
    throw new Error("URL 参数无效，请检查百分号转义和 UTF-8 编码。");
  }
}

export function parseJWT(raw: string) {
  const parts = raw
    .trim()
    .replace(/^Bearer\s+/i, "")
    .split(".");
  if (parts.length !== 3 || !parts[0] || !parts[1] || parts.some((p) => !/^[\w-]*$/.test(p))) {
    throw new Error("请输入由三段 Base64URL 组成的 JWT，可包含 Bearer 前缀。");
  }
  function read(part: string, label: string) {
    try {
      const source = decodeBase64(part);
      const value = JSON.parse(source);
      if (!value || Array.isArray(value) || typeof value !== "object") throw new Error();
      return { formatted: formatJSON(source, false), value: value as Record<string, unknown> };
    } catch {
      throw new Error(label + " 无法解析为 JSON 对象。");
    }
  }
  const header = read(parts[0], "Header");
  const payload = read(parts[1], "Payload");
  const times = (["iat", "nbf", "exp"] as const).flatMap((key) => {
    const stamp = payload.value[key];
    if (stamp === undefined) return [];
    const date = typeof stamp === "number" ? new Date(stamp * 1000) : null;
    return [
      {
        key,
        ms: date?.getTime(),
        iso: date && Number.isFinite(date.getTime()) ? date.toISOString() : "时间值无效",
      },
    ];
  });
  return { header: header.formatted, payload: payload.formatted, times };
}
