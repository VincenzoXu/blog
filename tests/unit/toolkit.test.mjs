import { test } from "node:test";
import assert from "node:assert/strict";
import { jsonDiff, textDiff } from "../../lib/diff.ts";
import { jsonToTypeScript } from "../../lib/json-types.ts";
import { parseJWT } from "../../lib/text-tools.ts";
import { convertColor } from "../../lib/color.ts";
import { statusCodes } from "../../content/http-status.ts";

test("JSON Diff 区分值类型和长 ID，忽略空白与对象键顺序", () => {
  assert.deepEqual(jsonDiff('{"x":"a:b","y":[1,null]}', '{"y":[1.0,null],"x":"a\\u003ab"}'), []);
  const result = jsonDiff(
    '{"a.b":[9007199254740992, "1"],"f":null}',
    '{"a.b":[9007199254740993,1],"g":false}',
  );
  assert.deepEqual(result, [
    { path: '$["a.b"][0]', before: "9007199254740992", after: "9007199254740993" },
    { path: '$["a.b"][1]', before: '"1"', after: "1" },
    { path: "$.f", before: "null", after: undefined },
    { path: "$.g", before: undefined, after: "false" },
  ]);
  assert.deepEqual(jsonDiff("{}", '{"__proto__":{"a":null}}'), [
    { path: "$.__proto__", before: undefined, after: '{"a": null}' },
  ]);
  assert.equal(jsonDiff("[1]", '{"0":1}')[0].path, "$");
  assert.throws(() => jsonDiff("{}", "{oops"), /新内容/);
});

test("文本对比按行对齐插入、删除与空行", () => {
  const rows = textDiff("start\nfirst\nlast", "start\nsecond\nthird\nlast");
  assert.deepEqual(
    rows.map((row) => row.kind),
    ["same", "remove", "add", "add", "same"],
  );
  assert.equal(rows.at(-1).right, 4);
  assert.deepEqual(textDiff("", "a"), [{ kind: "add", value: "a", right: 1 }]);
  assert.deepEqual(
    textDiff("a\r\n b", "a\nb ", true).map((row) => row.kind),
    ["same", "same"],
  );
  assert.equal(textDiff("a", "a\n")[1].kind, "add");
  assert.throws(() => textDiff("a\n".repeat(2500), "b\n".repeat(2500)), /分段/);
});

test("JSON 类型生成合并对象数组并转义特殊字段", () => {
  const result = jsonToTypeScript(
    '[{"id":1,"user-name":"A","profile":{"active":true}},{"id":"2","profile":null}]',
    "Users",
  );
  assert.match(result, /export type Users = Array</);
  assert.ok(result.includes("id: number | string;"));
  assert.ok(result.includes('"user-name"?: string;'));
  assert.ok(result.includes("profile: null | {"));
  assert.ok(result.includes("active: boolean;"));
  assert.equal(jsonToTypeScript("[]", "Data"), "export type Data = Array<unknown>;");
  assert.throws(() => jsonToTypeScript("{}", "class"), /类型名/);
  assert.throws(() => jsonToTypeScript("{", "Data"), /JSON/);
});

test("JWT 解析支持中文、Bearer 和时间，不把畸形数据作为有效声明", () => {
  const part = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const result = parseJWT(
    "Bearer " +
      part({ typ: "JWT", alg: "HS256" }) +
      "." +
      part({ sub: "测试", exp: 0, iat: 123, nbf: "not-a-number" }) +
      ".ZGVtbw",
  );
  assert.equal(JSON.parse(result.payload).sub, "测试");
  assert.equal(result.times.find((time) => time.key === "exp").iso, "1970-01-01T00:00:00.000Z");
  assert.equal(result.times.find((time) => time.key === "nbf").iso, "时间值无效");
  assert.throws(() => parseJWT("abc.def"), /三段/);
  assert.throws(() => parseJWT("e30.W10.ZGVtbw"), /Payload/);
});

test("HEX、RGB、HSL 互转保留 Alpha 并校验边界", () => {
  assert.equal(convertColor("#0f08").hex, "#00FF0088");
  assert.equal(convertColor("hsl(-120,100%,50%)").hex, "#0000FF");
  assert.equal(convertColor("rgb(100% 0% 0% / 50%)").hex, "#FF000080");
  assert.equal(convertColor("#fff").hsl, "hsl(0, 0%, 100%)");
  for (const color of ["#000", "#315D91", "#36D4E4", "#ff0500", "#aabbcc80"]) {
    const { hex, rgb, hsl } = convertColor(color);
    assert.equal(convertColor(rgb).hex, hex);
    assert.equal(convertColor(hsl).hex, hex);
  }
  assert.throws(() => convertColor("rgba(0,0,0,1.2)"));
  assert.throws(() => convertColor("rgb(256,0,0)"));
  assert.throws(() => convertColor("#12345"));
});

test("HTTP 状态码无重复并覆盖五类响应", () => {
  const codes = statusCodes.map(([code]) => code);
  assert.equal(new Set(codes).size, codes.length);
  for (const code of [100, 200, 304, 404, 429, 504]) assert.ok(codes.includes(code));
});
