export type TimeUnit = "auto" | "s" | "ms";

export function readTimestamp(value: string, unit: TimeUnit) {
  const parts = /^([+-]?)(\d+)(?:\.(\d{1,3}))?$/.exec(value.trim());
  if (!parts) throw new Error("请输入整数时间戳，秒数可带 1 至 3 位小数。");
  const [, sign, integer, fraction] = parts;
  const seconds = unit === "s" || (unit === "auto" && integer.length <= 10);
  if (fraction && !seconds) throw new Error("毫秒需为整数。输入小数秒时请选择「秒」。");
  const magnitude = seconds
    ? Number(integer) * 1000 + Number((fraction ?? "").padEnd(3, "0"))
    : Number(integer);
  if (!Number.isSafeInteger(magnitude)) throw new Error("时间戳超出支持的范围。");
  return { ms: sign === "-" ? -magnitude : magnitude, seconds };
}

const formatters = new Map<string, Intl.DateTimeFormat>();

// Read the offset at the requested instant, including daylight saving and half-hour zones.
function offsetAt(ms: number, zone: string) {
  let formatter = formatters.get(zone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en", { timeZone: zone, timeZoneName: "longOffset" });
    formatters.set(zone, formatter);
  }
  const offset = formatter.formatToParts(ms).find((part) => part.type === "timeZoneName")?.value;
  if (offset === "GMT") return 0;
  const match = /^GMT([+-])(\d\d):(\d\d)(?::(\d\d))?$/.exec(offset ?? "");
  if (!match) throw new Error("浏览器不支持此时区，请尝试其他时区。");
  const [, sign, hour, minute, second = "0"] = match;
  return (
    (sign === "-" ? -1 : 1) * ((Number(hour) * 60 + Number(minute)) * 60 + Number(second)) * 1000
  );
}

export function showTime(ms: number, zone: string) {
  const instant = new Date(ms);
  const year = instant.getUTCFullYear();
  if (!(year >= 1 && year <= 9999)) throw new Error("时间戳超出范围，请检查秒或毫秒单位。");
  const offset = offsetAt(ms, zone);
  const wall = new Date(ms + offset).toISOString();
  if (!/^\d{4}-/.test(wall) || wall.startsWith("0000")) throw new Error("日期超出范围。");
  const offsetText = new Date(Math.abs(offset)).toISOString().slice(11, offset % 60000 ? 19 : 16);
  return {
    local: wall.slice(0, -1).replace("T", " "),
    offset: "UTC" + (offset < 0 ? "−" : "+") + offsetText,
    iso: instant.toISOString(),
  };
}

export function readLocalTime(value: string, zone: string) {
  const match = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?$/.exec(
    value.trim(),
  );
  if (!match) throw new Error("请按 YYYY-MM-DD HH:mm:ss 输入，可附加毫秒。");
  const [, date, clock = "00:00", seconds = "00", fraction = ""] = match;
  const iso = date + "T" + clock + ":" + seconds + "." + fraction.padEnd(3, "0") + "Z";
  const wall = Date.parse(iso);
  if (!Number.isFinite(wall) || new Date(wall).toISOString() !== iso || date.startsWith("0000")) {
    throw new Error("日期或时间无效，请检查年月日和时分秒。");
  }
  // Try the offsets on both sides of the date. A DST gap has no matching instant;
  // a repeated hour has two, ordered so the caller can choose either.
  const day = 86400000;
  const offsets = new Set([
    offsetAt(wall - day, zone),
    offsetAt(wall, zone),
    offsetAt(wall + day, zone),
  ]);
  const matches = Array.from(offsets, (offset) => wall - offset)
    .filter((ms) => ms + offsetAt(ms, zone) === wall)
    .sort((a, b) => a - b);
  if (!matches.length) throw new Error("该时区在这个时刻发生跳时，请换一个当地时间。");
  return matches;
}
