import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

function button(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}
async function openTool(page: Page, id: string, label: string) {
  await page.goto("projects/devtools/#" + id);
  await expect(page.getByRole("heading", { name: label, exact: true })).toBeVisible();
}

test("按字段或行比较内容，切换工具保留输入和独立链接", async ({ page }) => {
  await openTool(page, "json-diff", "JSON Diff");
  await button(page, "填入示例").click();
  await expect(page.getByText("3 处变化")).toBeVisible();
  await expect(page.getByText("$.user.level")).toBeVisible();
  await button(page, "文本 Diff").click();
  await expect(page).toHaveURL(/#text-diff$/);
  await button(page, "填入示例").click();
  await expect(page.getByText("新增 2 行，删除 1 行")).toBeVisible();
  await page.getByRole("checkbox", { name: "只看差异" }).check();
  await expect(page.locator("[data-diff=same]")).toHaveCount(0);
  await button(page, "JSON Diff").click();
  await expect(page.getByText("$.user.level")).toBeVisible();
  await button(page, "JSON 转 TypeScript").click();
  await button(page, "填入示例").click();
  await expect(page.getByRole("textbox", { name: "TypeScript" })).toHaveValue(
    /roles\?: Array<string>/,
  );
  await page.getByLabel("类型名").fill("Person");
  await expect(page.getByRole("textbox", { name: "TypeScript" })).toHaveValue(
    /^export type Person/,
  );
});

test("独立线程正则匹配、高亮和错误恢复", async ({ page }) => {
  await openTool(page, "regex", "正则表达式");
  await button(page, "填入示例").click();
  await expect(page.locator("mark")).toHaveCount(2);
  await expect(page.getByText(/name = "Siren"/)).toBeVisible();
  const input = page.getByLabel("JavaScript 正则");
  await input.fill("[");
  await expect(page.getByText(/正则表达式无效/)).toBeVisible();
  await input.fill("(?=Siren)");
  await expect(page.locator("mark")).toHaveCount(1);
  await button(page, "清空").click();
  await expect(input).toHaveValue("");
});

test("手机展开更多，解码 JWT、生成 UUID、查询状态码和转换颜色", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 820 });
  await page.goto("projects/devtools/");
  await expect(page.getByLabel("Unix 时间戳")).toHaveValue(/^\d{13}$/);
  async function choose(name: string) {
    await button(page, "更多工具").click();
    await page.getByRole("menuitemradio", { name, exact: true }).click();
    await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  }
  await choose("JWT 解析");
  await button(page, "填入示例").click();
  await expect(page.getByLabel("Payload", { exact: true })).toHaveValue(/Siren/);
  await expect(page.getByText("已过期")).toBeVisible();
  const stamp = page.locator(".jwt-times code").first();
  expect(await stamp.evaluate((node) => node.getBoundingClientRect().height)).toBeLessThan(36);
  expect(page.url()).not.toContain("eyJ");
  await choose("UUID");
  await page.getByLabel("生成数量").fill("3");
  await button(page, "生成 UUID").click();
  const output = page.getByRole("textbox", { name: /UUID v4/ });
  const ids = (await output.inputValue()).split("\n");
  expect(new Set(ids).size).toBe(3);
  for (const id of ids)
    expect(id).toMatch(/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/);
  await page.getByRole("checkbox", { name: "保留连字符" }).uncheck();
  await expect(output).not.toHaveValue(/-/);
  await choose("HTTP 状态码");
  await page.getByLabel("搜索状态码").fill("限流");
  await expect(page.getByText("Too Many Requests")).toBeVisible();
  await page.getByRole("combobox", { name: "状态码类别" }).click();
  await page.getByRole("option", { name: "5xx · 服务端错误" }).click();
  await expect(page.getByText("0 条结果")).toBeVisible();
  await choose("颜色转换");
  await page.getByLabel("HEX / RGB / HSL").fill("hsl(120, 100%, 50%)");
  await expect(page.getByText("#00FF00", { exact: true })).toBeVisible();
  await expect(page.getByText("rgb(0, 255, 0)", { exact: true })).toBeVisible();
});

test("浏览器本地压缩及导出图片，损坏的输入允许重新选择", async ({ page }) => {
  await openTool(page, "image", "图片压缩");
  const picker = page.locator('input[type="file"]');
  await picker.setInputFiles({
    name: "broken.png",
    mimeType: "image/png",
    buffer: Buffer.from("bad"),
  });
  await expect(page.getByText(/无法读取图片/)).toBeVisible();
  await picker.setInputFiles("public/images/beacon.webp");
  await page.getByLabel("最长边").fill("320");
  await page.getByRole("combobox", { name: "输出格式" }).click();
  await page.getByRole("option", { name: "PNG" }).click();
  const preview = page.getByRole("img", { name: "压缩结果" });
  await expect(preview).toHaveAttribute("width", "320");
  await expect(preview).toHaveAttribute("height", "200");
  const downloaded = page.waitForEvent("download");
  await page.getByRole("link", { name: "下载图片" }).click();
  const file = await downloaded;
  expect(file.suggestedFilename()).toBe("beacon-compressed.png");
  const bytes = await readFile(await file.path());
  expect(bytes.toString("ascii", 1, 4)).toBe("PNG");
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([320, 200]);
  await page.getByRole("combobox", { name: "输出格式" }).click();
  await page.getByRole("option", { name: "JPEG" }).click();
  const quality = page.getByRole("slider", { name: "压缩质量" });
  await quality.press("ArrowLeft");
  await expect(quality).toHaveValue("79");
  await expect(page.getByRole("link", { name: "下载图片" })).toHaveAttribute(
    "download",
    "beacon-compressed.jpg",
  );
  await button(page, "清空").click();
  await expect(preview).toHaveCount(0);
});
