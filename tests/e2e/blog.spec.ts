import { expect, test } from "@playwright/test";

// Relative URLs keep the GitHub Pages repository prefix in baseURL.
test("主题内搜索、清空输入和刷新后保留筛选", async ({ page }) => {
  await page.goto("posts/");
  const topics = page.getByRole("navigation", { name: "按主题筛选" });
  await topics.getByRole("link", { name: "Vue", exact: true }).click();
  const tags = page.getByRole("navigation", { name: "按知识点筛选" });
  const input = tags.getByRole("searchbox", { name: "搜索 Vue 下的小标签" });
  const reactive = tags.getByRole("link", { name: "# 响应式" });
  await input.fill("vue3");
  await expect(tags.getByRole("link", { name: "# Vue 3" })).toBeVisible();
  await expect(reactive).toBeHidden();
  await tags.getByRole("button", { name: "清空输入" }).click();
  await expect(input).toBeFocused();
  await reactive.click();
  await expect(page).toHaveURL(
    ({ searchParams }) =>
      searchParams.get("topic") === "Vue" && searchParams.get("tag") === "响应式",
  );
  await page.reload();
  await expect(reactive).toHaveAttribute("aria-current", "true");
  await expect(page.getByRole("heading", { name: /Vue 3 从 ref/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Vue Router 和 Vuex/ })).toBeHidden();
});

test("全文搜索可用键盘关闭、恢复焦点并打开匹配的文章", async ({ page }) => {
  await page.goto("./");
  const trigger = page.getByRole("button", { name: "搜索文章" });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "搜索文章" });
  const input = dialog.getByRole("searchbox", { name: "全文搜索" });
  await expect(input).toBeFocused();
  await input.fill("no-such-article-123456");
  await expect(dialog.getByRole("status")).toContainText("没有找到相关文章");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.keyboard.press("/");
  await expect(input).toHaveValue("");
  await input.fill("React Fiber");
  await dialog.getByRole("link", { name: /React 的一次输入/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("React 的一次输入");
  await expect(dialog).toBeHidden();
});

test("搜索索引加载失败可重试，成功后再次打开无需重新请求", async ({ page }) => {
  let requests = 0;
  await page.route("**/search-index.json", (route) => {
    requests++;
    return requests === 1 ? route.fulfill({ status: 503 }) : route.continue();
  });
  await page.goto("./");
  const trigger = page.getByRole("button", { name: "搜索文章" });
  const dialog = page.getByRole("dialog", { name: "搜索文章" });
  await trigger.click();
  await expect(dialog.getByRole("alert")).toContainText("加载失败");
  await dialog.getByRole("button", { name: "重新加载" }).click();
  await expect(dialog.getByRole("status")).toHaveText("最新文章");
  await dialog.getByRole("button", { name: "关闭搜索" }).click();
  await trigger.click();
  await expect(dialog.getByRole("status")).toHaveText("最新文章");
  expect(requests).toBe(2);
});

test("Markdown 表格内的相对链接可跳转，MDX 渲染提示、目录和高亮", async ({ page, baseURL }) => {
  await page.goto("posts/frontend-interviews/");
  await page.getByRole("table").getByRole("link", { name: "CSS 布局" }).click();
  const cssPost = new URL("posts/css-layout", baseURL);
  await expect(page).toHaveURL((url) => url.href.replace(/\/$/, "") === cssPost.href);
  await page.goto("posts/nextjs-mdx-blog/");
  await expect(page.locator("aside.note")).toContainText("发布后尽量保持文件名稳定");
  await expect(page.locator("pre.shiki").first()).toBeVisible();
  const section = page.getByRole("heading", { name: "先确定文章的地址" });
  const id = await section.getAttribute("id");
  expect(id).toBeTruthy();
  await expect(page.locator(`nav[aria-label="文章目录"] a[href="#${id}"]`).first()).toHaveText(
    "先确定文章的地址",
  );
});

test("移动端主题持久化，手记大图支持方向键和关闭", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("life/");
  await page.getByRole("button", { name: "切换深浅主题" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page
    .getByRole("button", { name: /放大查看/ })
    .first()
    .click();
  const dialog = page.getByRole("dialog", { name: "浏览手记插画" });
  await expect(dialog).toContainText("1 /");
  await page.keyboard.press("ArrowRight");
  await expect(dialog).toContainText("2 /");
  await dialog.getByRole("button", { name: "关闭大图" }).click();
  await expect(dialog).toBeHidden();
});

test("明信片编辑署名后重新生成本地预览", async ({ page }) => {
  await page.goto("projects/postcard/");
  await page.getByLabel("署名").fill("Siren");
  await expect(page.getByRole("img", { name: /明信片：.*Siren/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "保存为 PNG" })).toHaveAttribute("href", /^blob:/);
});
