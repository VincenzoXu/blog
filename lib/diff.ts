export type Change = { path: string; before?: string; after?: string };
type RecordValue = Record<string, unknown>;

// Keep numeric tokens separate from strings so long integer IDs survive JSON.parse.
// A JSON string literal is encoded with its quotes. Object keys stay untouched.
function parseDocument(text: string, side: string) {
  try {
    JSON.parse(text);
    const tokens = /"(?:\\.|[^"\\])*"(?:\s*:)?|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
    const encoded = text.replace(tokens, (token) => {
      if (token.endsWith(":")) return token;
      if (token.startsWith('"')) return JSON.stringify(JSON.stringify(JSON.parse(token)));
      // Normalize common equivalent forms (1, 1.0, 1e0), never round long IDs or decimals.
      const num = Number(token);
      const digits = token.split(/[eE]/)[0].replace(/[-.]/g, "").replace(/^0+/, "");
      const normalize = digits.length <= 15 && Number.isFinite(num) && (num !== 0 || !digits);
      return JSON.stringify(normalize ? String(num) : token);
    });
    return JSON.parse(encoded) as unknown;
  } catch {
    throw new Error(side + "不是有效的 JSON。");
  }
}
function object(value: unknown): value is RecordValue {
  return value !== null && typeof value === "object";
}
function display(value: unknown): string | undefined {
  if (value === undefined) return undefined;
  if (!object(value)) return String(value);
  if (Array.isArray(value)) return "[" + value.map(display).join(", ") + "]";
  return (
    "{" +
    Object.entries(value)
      .map(([key, child]) => JSON.stringify(key) + ": " + display(child))
      .join(", ") +
    "}"
  );
}

export function jsonDiff(left: string, right: string) {
  const changes: Change[] = [];
  function walk(a: unknown, b: unknown, path: string, depth: number) {
    if (a === b) return;
    if (depth > 128) throw new Error("数据嵌套过深，请选择子节点对比。");
    if (object(a) && object(b) && Array.isArray(a) === Array.isArray(b)) {
      const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
      for (const key of keys) {
        const segment = Array.isArray(a)
          ? "[" + key + "]"
          : /^[a-z_$][\w$]*$/i.test(key)
            ? "." + key
            : "[" + JSON.stringify(key) + "]";
        walk(
          Object.hasOwn(a, key) ? a[key] : undefined,
          Object.hasOwn(b, key) ? b[key] : undefined,
          path + segment,
          depth + 1,
        );
      }
    } else changes.push({ path, before: display(a), after: display(b) });
  }
  walk(parseDocument(left, "原始内容"), parseDocument(right, "新内容"), "$", 0);
  return changes;
}

export type Line = {
  kind: "same" | "add" | "remove";
  value: string;
  left?: number;
  right?: number;
};

export function textDiff(left: string, right: string, trim = false) {
  const split = (value: string) => (value === "" ? [] : value.split(/\r\n?|\n/));
  const a = split(left),
    b = split(right);
  const x = trim ? a.map((line) => line.trim()) : a,
    y = trim ? b.map((line) => line.trim()) : b;
  const rows: Line[] = [];
  let i = 0,
    j = 0,
    m = a.length,
    n = b.length;
  function same() {
    rows.push({ kind: "same", value: a[i], left: i + 1, right: j + 1 });
    i++;
    j++;
  }
  // Exclude shared ends before allocating the longest-common-subsequence table.
  while (i < m && j < n && x[i] === y[j]) same();
  while (i < m && j < n && x[m - 1] === y[n - 1]) {
    m--;
    n--;
  }
  const startRow = i,
    startColumn = j,
    width = n - j + 1;
  if ((m - i + 1) * width > 4000000) throw new Error("差异范围过大，请分段比较。");
  const grid = new Uint32Array((m - i + 1) * width);
  const at = (r: number, c: number) => (r - startRow) * width + (c - startColumn);
  for (let r = m - 1; r >= i; r--) {
    for (let c = n - 1; c >= j; c--) {
      grid[at(r, c)] =
        x[r] === y[c]
          ? 1 + grid[at(r + 1, c + 1)]
          : Math.max(grid[at(r + 1, c)], grid[at(r, c + 1)]);
    }
  }
  while (i < m || j < n) {
    if (i < m && j < n && x[i] === y[j]) same();
    else if (j >= n || (i < m && grid[at(i + 1, j)] >= grid[at(i, j + 1)]))
      rows.push({ kind: "remove", value: a[i], left: ++i });
    else rows.push({ kind: "add", value: b[j], right: ++j });
  }
  while (i < a.length) same();
  return rows;
}
