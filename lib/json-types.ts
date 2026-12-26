const identifier = /^[a-z_$][\w$]*$/i;
const reserved = new Set(
  "break case catch class const continue debugger default delete do else enum export extends false finally for function if import in instanceof new null return super switch this throw true try typeof var void while with as implements interface let package private protected public static yield any unknown boolean bigint never number object string symbol undefined await".split(
    " ",
  ),
);

function infer(samples: unknown[], depth = 0): string {
  if (depth > 48) throw new Error("嵌套过深，请选择较小的 JSON 片段。");
  const indent = "  ".repeat(depth);
  const types = new Set<string>();
  const objects: Record<string, unknown>[] = [];
  const arrays: unknown[] = [];
  let hasArray = false;
  for (const value of samples) {
    if (value === null) types.add("null");
    else if (Array.isArray(value)) {
      hasArray = true;
      for (const child of value) arrays.push(child);
    } else if (typeof value === "object") objects.push(value as Record<string, unknown>);
    else types.add(typeof value);
  }
  if (hasArray) types.add("Array<" + infer(arrays, depth) + ">");
  if (objects.length) {
    const fields = new Map<string, unknown[]>();
    for (const item of objects)
      for (const [key, value] of Object.entries(item)) {
        const list = fields.get(key) ?? [];
        list.push(value);
        fields.set(key, list);
      }
    const lines = Array.from(fields, ([key, values]) => {
      const field = identifier.test(key) ? key : JSON.stringify(key);
      return (
        indent +
        "  " +
        field +
        (values.length < objects.length ? "?" : "") +
        ": " +
        infer(values, depth + 1) +
        ";"
      );
    });
    types.add(
      lines.length ? "{\n" + lines.join("\n") + "\n" + indent + "}" : "Record<string, unknown>",
    );
  }
  return Array.from(types).join(" | ") || "unknown";
}

export function jsonToTypeScript(value: string, name: string) {
  if (!identifier.test(name) || reserved.has(name) || name === "Array" || name === "Record")
    throw new Error("请使用有效的类型名，例如 UserResponse。");
  let root: unknown;
  try {
    root = JSON.parse(value);
  } catch {
    throw new Error("JSON 格式有误，请检查引号、逗号和括号。");
  }
  return "export type " + name + " = " + infer([root]) + ";";
}
