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
