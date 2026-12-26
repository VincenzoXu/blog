function channel(value: string, max: number) {
  if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)%?$/.test(value)) throw new Error("颜色分量格式不正确。");
  const number = parseFloat(value),
    percent = value.endsWith("%");
  if (number < 0 || number > (percent ? 100 : max)) throw new Error("颜色分量超出范围。");
  return percent ? (number * max) / 100 : number;
}

function parse(input: string) {
  const color = input.trim().toLowerCase();
  const hex = /^#?([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/.exec(color);
  if (hex) {
    const full = hex[1].length <= 4 ? Array.from(hex[1], (x) => x + x).join("") : hex[1];
    const byte = (start: number) => parseInt(full.slice(start, start + 2), 16);
    return [byte(0), byte(2), byte(4), full.length === 8 ? byte(6) / 255 : 1];
  }
  const match = /^(rgba?|hsla?)\(([^()]+)\)$/.exec(color);
  if (!match) throw new Error("请输入 HEX、RGB 或 HSL 色值。");
  const body = match[2].trim();
  const parts = body.includes(",")
    ? body.split(/\s*,\s*/)
    : body.replace(/\s*\/\s*/, " ").split(/\s+/);
  if (parts.length !== 3 && parts.length !== 4) throw new Error("需要三个颜色分量，可附带透明度。");
  const [first, second, third, opacity = "1"] = parts;
  const alpha = channel(opacity, 1);
  if (match[1].startsWith("rgb"))
    return [channel(first, 255), channel(second, 255), channel(third, 255), alpha];
  const degrees = Number(first.replace(/deg$/, ""));
  if (!first || !Number.isFinite(degrees) || !second.endsWith("%") || !third.endsWith("%"))
    throw new Error("HSL 示例为 hsl(213, 49%, 38%)。");
  const hue = ((degrees % 360) + 360) % 360;
  const sat = channel(second, 1),
    light = channel(third, 1);
  const amplitude = sat * Math.min(light, 1 - light);
  function rgb(n: number) {
    const k = (n + hue / 30) % 12;
    return (light - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255;
  }
  return [rgb(0), rgb(8), rgb(4), alpha];
}

export function convertColor(input: string) {
  const [red, green, blue, alpha] = parse(input);
  const values = [red, green, blue].map(Math.round);
  const [r, g, b] = values.map((v) => v / 255);
  const min = Math.min(r, g, b),
    max = Math.max(r, g, b),
    delta = max - min;
  const light = (max + min) / 2;
  const sat = delta === 0 ? 0 : delta / (1 - Math.abs(2 * light - 1));
  let hue = 0;
  if (delta)
    hue =
      (max === r ? (g - b) / delta : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4) * 60;
  const pct = (value: number) => Number((value * 100).toFixed(2)) + "%";
  const hex = (v: number) => v.toString(16).padStart(2, "0").toUpperCase();
  const base = "#" + values.map(hex).join("");
  const suffix = alpha < 1 ? "a" : "";
  const opacity = alpha < 1 ? ", " + Number(alpha.toFixed(4)) : "";
  return {
    base,
    hex: base + (alpha < 1 ? hex(Math.round(alpha * 255)) : ""),
    rgb: "rgb" + suffix + "(" + values.join(", ") + opacity + ")",
    hsl:
      "hsl" +
      suffix +
      "(" +
      Number(((hue + 360) % 360).toFixed(2)) +
      ", " +
      pct(sat) +
      ", " +
      pct(light) +
      opacity +
      ")",
  };
}
