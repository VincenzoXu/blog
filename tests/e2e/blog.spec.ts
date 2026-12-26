import { expect, test } from "@playwright/test";
import type { SearchEntry } from "../../lib/search";

test("用键盘和侧边封面翻阅收藏，刷新后保留选择", async ({ page }) => {
  const index: SearchEntry[] = await (await page.request.get("search-index.json")).json();
  const interests = index.filter((post) => post.section === "life" && post.cover);
  test.skip(interests.length < 2, "至少需要两件收藏");
  await page.addInitScript(() => {
    if (!localStorage.getItem("blog-interest"))
      localStorage.setItem("blog-interest", "older:previous");
  });
  await page.goto("./");
  await expect(page.getByRole("group", { name: "切换兴趣" })).toHaveCount(0);
  await expect
    .poll(() => page.locator(".brand-icon").evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  const current = page.locator("figcaption");
  const captions = new Map([
    ["cs2", "Counter-Strike 2"],
    ["adele-21", "《21》"],
    ["bieber-justice", "《Justice》"],
    ["catch-me", "《猫鼠游戏》"],
  ]);
  const checkCaption = async (item: SearchEntry) => {
    const caption = captions.get(item.slug);
    if (caption) await expect(current).toHaveText(caption);
    await expect(page.locator(".prints > .main-print")).toHaveAttribute("data-cover", item.slug);
    await expect(page.locator(".prints .disc")).toHaveCount(0);
  };
  await checkCaption(interests[0]);
  await expect(page.locator(".prints > .main-print")).toHaveAttribute(
    "href",
    new RegExp(`/life/${interests[0].slug}/?$`),
  );
  const next = page.getByRole("button", { name: "下一件收藏" });
  await next.focus();
  await next.press("Enter");
  const selected = interests[1];
  await checkCaption(selected);
  await expect(next).toBeFocused();
  await page.reload();
  await checkCaption(selected);
  for (let step = 2; step <= interests.length; step++) {
    await expect(page.locator("button.right-print")).toHaveAttribute(
      "data-cover",
      interests[step % interests.length].slug,
    );
    await next.click();
    const item = interests[step % interests.length];
    await checkCaption(item);
    const image = page.locator(".prints > .main-print img");
    if (item.cover) {
      await expect
        .poll(() => image.getAttribute("src").then((src) => src?.endsWith(item.cover!)))
        .toBe(true);
      await expect
        .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
        .toBeGreaterThan(0);
    }
  }
  await expect(page.locator(".outgoing")).toHaveCount(0);
  const previous = interests.at(-1)!;
  if (interests.length > 2) {
    await expect(page.locator("button.left-print")).toHaveAttribute("data-cover", previous.slug);
  }
  await next.press("ArrowLeft");
  await checkCaption(previous);
  await next.press("ArrowRight");
  await checkCaption(interests[0]);
  await expect(page.locator(".outgoing")).toHaveCount(0);
  const side = page.locator("button.right-print");
  if (await side.count()) {
    const title = (await side.getAttribute("aria-label"))!.slice(2);
    await side.click();
    await expect(current).toContainText(title);
    await expect(page.locator(".outgoing")).toHaveCount(0);
  }
});

test("窄屏减少动态效果时保留可操作的收藏和搜索", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("./");
  await expect(page.locator(".intro h1")).toBeVisible();
  await expect(page.locator(".intro [style]")).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  if (await page.getByRole("button", { name: "上一件收藏" }).count()) {
    await page.getByRole("button", { name: "上一件收藏" }).click();
    await expect(page.locator(".outgoing, .prints > [data-cover][style]")).toHaveCount(0);
  }
  await page.getByRole("button", { name: "搜索文章" }).click();
  await expect(page.getByRole("searchbox")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("目录平滑定位，支持浏览器返回和减少动态效果", async ({ page }) => {
  await page.setViewportSize({ width: 882, height: 901 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("posts/frontend-interviews/");
  const toc = page.locator(".toc-inline");
  await toc.locator("summary").click();
  const target = page.locator(".prose h2").nth(1);
  const id = await target.getAttribute("id");
  const link = toc.locator(`a[href="#${id}"]`);
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "smooth");
  await link.click();
  await expect(page).toHaveURL((url) => decodeURIComponent(url.hash) === "#" + id);
  await expect
    .poll(() => target.evaluate((el) => Math.round(el.getBoundingClientRect().top)))
    .toBe(32);
  await expect(link).toHaveAttribute("aria-current", "location");
  await page.goBack();
  await expect(page).toHaveURL((url) => !url.hash);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
  await page.setViewportSize({ width: 1320, height: 820 });
  await page.locator(`.toc-side a[href="#${id}"]`).press("Enter");
  await expect(target).toBeInViewport();
  await expect(target).not.toHaveAttribute("style", /color/);
});

test("滚动长文时显示阅读进度，动态偏好变化立即生效", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("posts/frontend-interviews/");
  const progress = page.locator(".reading-progress");
  const width = () => progress.evaluate((bar) => bar.getBoundingClientRect().width / innerWidth);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight / 3));
  await expect.poll(width).toBeGreaterThan(0);
  await expect.poll(width).toBeLessThan(1);
  await page.locator(".prose").evaluate((body) =>
    window.scrollBy({
      top: Math.ceil(body.getBoundingClientRect().bottom - innerHeight),
      behavior: "instant",
    }),
  );
  await expect.poll(width).toBeCloseTo(1, 3);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(width).toBe(0);
});

test("短视窗下侧栏跟随正文，主标签悬停可读", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 480 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("posts/nextjs-rendering/");
  const topic = page.locator(".tag-topic");
  for (const mode of ["light", "dark"]) {
    if (mode === "dark") await page.getByRole("button", { name: "切换深浅主题" }).click();
    await topic.hover();
    await expect(topic).toHaveCSS(
      "color",
      await page.locator("body").evaluate((el) => getComputedStyle(el).backgroundColor),
    );
  }
  const finalLink = page.locator(".toc-side a").last();
  await page
    .locator(".prose h2")
    .last()
    .evaluate((el) => el.scrollIntoView());
  await expect(finalLink).toHaveAttribute("aria-current", "location");
  await expect(finalLink).toBeInViewport({ ratio: 0.95 });
});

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

test("键盘跳过导航，在全文搜索中切换并打开结果", async ({ page }) => {
  await page.goto("./");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "跳到正文" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  await page.keyboard.press("/");
  const input = page.getByRole("searchbox", { name: "全文搜索" });
  await input.fill("Vue");
  const links = page.getByRole("dialog").getByRole("link");
  await expect(links.nth(1)).toBeVisible();
  await input.press("ArrowDown");
  await input.press("ArrowDown");
  await expect(links.nth(1)).toHaveAttribute("data-active", "");
  await input.press("ArrowUp");
  await expect(links.first()).toHaveAttribute("data-active", "");
  await input.fill("React Fiber");
  await expect(input).not.toHaveAttribute("aria-activedescendant");
  await input.dispatchEvent("keydown", { key: "Enter", isComposing: true });
  await expect(input).toBeFocused();
  await input.press("Enter");
  await expect(page.locator("h1")).toContainText("React 的一次输入");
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

test("移动端生活分类、随笔详情与主题持久化", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("life/");
  await page.getByRole("button", { name: "切换深浅主题" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.getByRole("heading", { name: "生活随笔" })).toBeVisible();
  await expect(page.getByRole("link", { name: /明信片/ })).toHaveCount(0);
  const filter = page.getByRole("navigation", { name: "按分类筛选" }).getByRole("link").nth(1);
  const category = await filter.innerText();
  await filter.click();
  await expect(page).toHaveURL((url) => url.searchParams.get("category") === category);
  await page.reload();
  await expect(filter).toHaveAttribute("aria-current", "true");
  const entries = page.getByRole("list", { name: "收藏墙" }).getByRole("listitem");
  await expect(entries.first()).toContainText(category);
  await expect(entries.filter({ hasNotText: category })).toHaveCount(0);
  await entries.first().getByRole("link").first().click();
  await expect(page.locator(".prose")).toBeVisible();
  await page.getByRole("link", { name: "返回生活随笔" }).click();
  await expect(page.locator("h1")).toHaveText("生活随笔");
});

test("首页封面和全文搜索打开随笔，文章页保持独立", async ({ page }) => {
  await page.goto("./");
  const index: SearchEntry[] = await (await page.request.get("search-index.json")).json();
  const title = index.find((entry) => entry.section === "life" && entry.cover)!.title;
  await page.locator(".prints > .main-print").click();
  await expect(page.locator("h1")).toHaveText(title);
  await expect(page).toHaveURL(/\/life\/[a-z0-9-]+\/?$/);
  await page.goto("posts/?category=生活随笔");
  await expect(page.locator(".archive-category").filter({ hasText: "生活随笔" })).toHaveCount(0);
  await expect(page.locator(".archive-category[aria-current]")).toHaveText("全部");
  await expect(page.locator(".post-row").first()).toBeVisible();
  await expect(page.locator(".post-row[data-section=life]")).toHaveCount(0);
  await page.getByRole("button", { name: "搜索文章" }).click();
  await page.getByRole("searchbox").fill(title);
  await page.getByRole("dialog").getByRole("link").filter({ hasText: title }).first().click();
  await expect(page).toHaveURL(/\/life\/[a-z0-9-]+\/?$/);
  await expect(page.locator("h1")).toHaveText(title);
});

test("明信片编辑署名后重新生成本地预览", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 768 });
  await page.goto("projects/postcard/");
  await page.getByLabel("署名").fill("Siren");
  const preview = page.getByRole("img", { name: /明信片：.*Siren/ });
  await expect(preview).toBeVisible();
  await expect.poll(() => preview.evaluate((img) => img.clientWidth)).toBeGreaterThan(230);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await expect(page.getByRole("link", { name: "保存为 PNG" })).toHaveAttribute("href", /^blob:/);
});
