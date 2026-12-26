import { test } from "node:test";
import assert from "node:assert/strict";
import { readTimestamp, readLocalTime, showTime } from "../../lib/timestamp.ts";
import { convertText } from "../../lib/text-tools.ts";

test("时间戳区分秒、毫秒和负数，保留小数秒精度", () => {
  assert.equal(readTimestamp("1700000000.123", "auto").ms, 1700000000123);
  assert.equal(readTimestamp("1700000000123", "auto").ms, 1700000000123);
  assert.equal(readTimestamp("-0.001", "s").ms, -1);
  assert.equal(readTimestamp("123", "ms").ms, 123);
  assert.throws(() => readTimestamp("1.1", "ms"), /整数/);
  assert.throws(() => readTimestamp("1e3", "auto"));
  assert.throws(() => showTime(Number.MAX_SAFE_INTEGER, "UTC"));
});

test("日期与时间戳换算不受系统时区影响", () => {
  assert.deepEqual(showTime(0, "Asia/Shanghai"), {
    local: "1970-01-01 08:00:00.000",
    offset: "UTC+08:00",
    iso: "1970-01-01T00:00:00.000Z",
  });
  assert.deepEqual(readLocalTime("1970-01-01 08:00:00.005", "Asia/Shanghai"), [5]);
  assert.deepEqual(readLocalTime("1970-01-01T05:30", "Asia/Kolkata"), [0]);
  assert.deepEqual(readLocalTime("1970-01-01", "UTC"), [0]);
  assert.throws(() => readLocalTime("2025-02-29", "UTC"), /无效/);
  assert.throws(() => readLocalTime("2024-02-29 24:00", "UTC"), /无效/);
});

test("夏令时缺失的时刻报错，重复的时刻返回两种选择", () => {
  assert.throws(() => readLocalTime("2024-03-10 02:30", "America/New_York"), /跳时/);
  const repeated = readLocalTime("2024-11-03 01:30", "America/New_York");
  assert.deepEqual(repeated, [Date.UTC(2024, 10, 3, 5, 30), Date.UTC(2024, 10, 3, 6, 30)]);
  assert.equal(showTime(Date.UTC(2024, 6, 1), "Europe/Dublin").offset, "UTC+01:00");
});

test("Base64 文本往返保留中文、表情、BOM 和空白，并支持 URL 安全字符", () => {
  const value = "\uFEFF 你好 🌏\n".repeat(3000);
  assert.equal(convertText("base64", convertText("base64", value, false), true), value);
  assert.equal(convertText("base64", "8J-YgA", true), "😀");
  assert.equal(convertText("base64", "U2ly\nZW4=", true), "Siren");
  assert.throws(() => convertText("base64", "?", true), /Base64/);
  assert.throws(() => convertText("base64", "/w==", true), /UTF-8/);
});

test("JSON 格式化只修改空白，保留长数字、转义、重复键和空容器", () => {
  const original = '{"z":9007199254740993,"a":[1.00,{},[],true,null],"z":"a \\" b,[]{}"}';
  const pretty = convertText("json", original, false);
  assert.ok(pretty.includes('\n  "z": 9007199254740993,'));
  assert.deepEqual(JSON.parse(pretty), JSON.parse(original));
  assert.equal(convertText("json", pretty, true), original);
  assert.throws(() => convertText("json", "{a:1}", true), /JSON/);
});

test("URL 参数编码能区分空格、加号和保留字符", () => {
  const encoded = convertText("url", "你 +&=#", false);
  assert.equal(encoded, "%E4%BD%A0%20%2B%26%3D%23");
  assert.equal(convertText("url", encoded, true), "你 +&=#");
  assert.throws(() => convertText("url", "%2", true), /URL/);
});
