import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { compileArticle, searchableText } from "../../lib/markdown.ts";

test("搜索包含代码和图片说明，忽略 MDX 属性和表达式且不执行代码", () => {
  const content = [
    '<Note label="隐藏">可见 {unknownFunction()}</Note>',
    "![图解](/cover.png) `ref`",
    "~~~js\nconst a = 1\n~~~",
  ].join("\n\n");
  assert.equal(searchableText({ content, format: "mdx" }), "可见 图解 ref const a = 1");
  assert.equal(searchableText({ content: "{value}", format: "md" }), "{value}");
});

test("目录仅收录二三级标题，同名标题的锚点在单篇内去重", async () => {
  const source = { format: "md", content: "# A\n\n## **Hello**\n\n### Hello\n\n#### Hello" };
  const { sections, Content } = await compileArticle(source, (path) => path);
  assert.deepEqual(sections, [
    { depth: 2, title: "Hello", id: "section-hello" },
    { depth: 3, title: "Hello", id: "section-hello-1" },
  ]);
  const html = renderToStaticMarkup(createElement(Content));
  for (const { id } of sections) assert.ok(html.includes(`id="${id}"`));
});

test("文章链接保留参数和锚点，图片支持子路径，外链保持原样", async () => {
  const content = [
    "[A](./a.md#hello) [B][ref] ![C](/images/c.webp) [D](https://example.org)",
    "[ref]: ./b.mdx?x=1#section",
  ].join("\n\n");
  const { Content } = await compileArticle({ content, format: "md" }, (path) =>
    path.startsWith("/") ? "/blog" + path : path,
  );
  const html = renderToStaticMarkup(createElement(Content));
  for (const url of ["/blog/posts/a/#hello", "/blog/posts/b/?x=1#section", "https://example.org"]) {
    assert.ok(html.includes(`href="${url}"`), url);
  }
  assert.ok(html.includes('src="/blog/images/c.webp"'));
});

test("生活随笔中的相对链接保留生活路径和静态部署前缀", async () => {
  const { Content } = await compileArticle(
    { content: "[下一篇](./music.mdx#section) ![封面](/images/art.jpg)", format: "md" },
    (path) => "/blog" + path,
    "life",
  );
  const html = renderToStaticMarkup(createElement(Content));
  assert.ok(html.includes('href="/blog/life/music/#section"'));
  assert.ok(html.includes('src="/blog/images/art.jpg"'));
});
