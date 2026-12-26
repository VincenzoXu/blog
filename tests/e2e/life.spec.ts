import { test, expect } from "@playwright/test";

test("收藏墙可组合筛选、搜索和分享，清除空结果并恢复全部随笔", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 768 });
  await page.goto("life/");
  const wall = page.getByRole("list", { name: "收藏墙" });
  const search = page.getByRole("searchbox", { name: "搜索生活随笔" });
  await expect(wall.getByRole("link", { name: /Apple Music.*21/ })).toHaveAttribute(
    "href",
    /^https:\/\/music\.apple\.com\//,
  );
  await page
    .getByRole("navigation", { name: "按分类筛选" })
    .getByRole("link", { name: "音乐" })
    .click();
  await expect(page).toHaveURL((url) => url.searchParams.get("category") === "音乐");
  await search.fill("ａｄｅｌｅ 21");
  await expect(wall.getByRole("listitem")).toHaveCount(1);
  await expect(wall).toContainText("从头听到尾");
  await page.getByRole("button", { name: "时间线" }).click();
  await expect(page).toHaveURL(
    (url) =>
      url.searchParams.get("view") === "timeline" && url.searchParams.get("q") === "ａｄｅｌｅ 21",
  );
  await page.reload();
  await expect(page.getByRole("heading", { name: "2026 年 12 月" })).toBeVisible();
  await expect(search).toHaveValue("ａｄｅｌｅ 21");
  await expect(page.locator(".post-row")).toHaveCount(1);
  await page.goBack();
  await expect(wall).toBeVisible();
  await search.fill("不存在的作品名");
  await page.getByRole("link", { name: "查看全部随笔" }).click();
  await expect(search).toHaveValue("");
  await expect(wall).toContainText("Counter-Strike 2");
  await expect(wall).toContainText("Justin Bieber");
  await expect(page).toHaveURL((url) => !url.search);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await search.pressSequentially("adele");
  await expect(wall.getByRole("listitem")).toHaveCount(1);
  await page.getByRole("banner").getByRole("link", { name: "生活", exact: true }).click();
  await expect(search).toHaveValue("");
  await expect(wall).toContainText("Counter-Strike 2");
});

test("时间线按月分组，详情提供原站链接和同类随笔", async ({ page }) => {
  await page.goto("life/?view=timeline");
  await expect(page.getByRole("heading", { name: "2026 年 11 月" })).toBeVisible();
  await page.getByRole("link", { name: /Adele 的《21》/ }).click();
  await expect(page.getByRole("link", { name: /Apple Music/ })).toHaveAttribute("target", "_blank");
  const more = page.getByRole("navigation", { name: "继续阅读" });
  await expect(more.getByRole("link").first()).toContainText("Justice");
  await expect(more).not.toContainText("Adele");
  await more.getByRole("link").first().click();
  await expect(page.locator("h1")).toContainText("Justice");
});
