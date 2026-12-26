import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("导入竖图、编辑底部文字和取景后下载同一张 PNG", async ({ page }) => {
  await page.setViewportSize({ width: 752, height: 901 });
  await page.goto("projects/postcard/?entry=evening-tide");
  await expect(page.getByRole("heading", { name: "明信片" })).toBeVisible();
  const picker = page.getByRole("group", { name: "选择明信片图片" });
  await expect(picker.getByRole("button")).toHaveCount(4);
  await expect(picker.getByRole("button", { name: "最后一班潮汐" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "导入图片" }).click();
  await (await chooser).setFiles("public/images/interests/cs2.jpg");
  const preview = page.getByRole("img", { name: /自定义明信片：/ });
  await expect(preview).toBeVisible();
  await expect(page.getByRole("button", { name: "显示全图" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByRole("link", { name: /查看这幅画的配色/ })).toHaveCount(0);
  const link = page.getByRole("link", { name: "保存为 PNG" });
  const initial = await preview.getAttribute("src");
  await page.getByRole("button", { name: "填满画框" }).click();
  await page.getByRole("slider", { name: "上下取景" }).press("Home");
  await expect(preview).toHaveAttribute("src", /^blob:/);
  expect(await preview.getAttribute("src")).not.toBe(initial);
  const footer = page.getByLabel("底部文字");
  await expect(footer).toHaveValue("From the mountains & the sea");
  await footer.fill("来自都柏林");
  await page.getByLabel("署名").fill("Siren");
  await expect(preview).toHaveAttribute("alt", /来自都柏林 Siren/);
  await expect(link).toHaveAttribute("href", (await preview.getAttribute("src"))!);
  const downloading = page.waitForEvent("download");
  await link.click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("postcard-custom.png");
  const png = await readFile(await download.path());
  expect(png.toString("ascii", 1, 4)).toBe("PNG");
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1440, 1080]);
  await picker.getByRole("button", { name: "松林里的灯" }).click();
  await expect(page.getByRole("link", { name: /查看这幅画的配色/ })).toHaveAttribute(
    "href",
    /entry=pine-window/,
  );
  await picker.getByRole("button", { name: "我的图片" }).click();
  await expect(footer).toHaveValue("来自都柏林");
  await expect(page.getByRole("slider")).toHaveValue("0");
  await footer.clear();
  await expect(preview).toHaveAttribute("alt", /^自定义明信片：\s+Siren$/);
  await page.getByRole("button", { name: "恢复默认", exact: true }).click();
  await expect(footer).toHaveValue("From the mountains & the sea");
});

test("手机上换图失败保留原稿，并可重新导入", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 768 });
  await page.goto("projects/postcard/");
  const input = page.locator("input[type=file]");
  await input.setInputFiles("public/images/lake.webp");
  await page.getByLabel(/写一句话/).fill("风从湖面吹来");
  const preview = page.getByRole("img", { name: /自定义明信片：风从湖面吹来/ });
  await expect(preview).toBeVisible();
  const src = await preview.getAttribute("src");
  await input.setInputFiles({
    name: "broken.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from("invalid"),
  });
  await expect(page.getByText(/无法读取这张图片/)).toBeVisible();
  await expect(preview).toHaveAttribute("src", src!);
  await input.setInputFiles("public/images/lake.webp");
  await expect(page.getByText(/无法读取这张图片/)).toHaveCount(0);
  await expect(preview).toHaveAttribute("src", /^blob:/);
  await expect(preview).not.toHaveAttribute("src", src!);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
