import assert from "node:assert/strict";
import test from "node:test";
import { archiveUrl } from "../../lib/archive.ts";
import { searchPosts } from "../../lib/search.ts";
import { searchTags } from "../../lib/tags.ts";

test("筛选链接只保留有效条件，中文及特殊字符可还原", () => {
  assert.equal(archiveUrl({ tag: "" }), "/posts");
  const filters = { category: "前端面试", topic: "Vue", tag: "Vue 3 & 响应式" };
  const url = new URL(archiveUrl(filters), "https://example.org");
  assert.equal(url.pathname, "/posts");
  assert.deepEqual(Object.fromEntries(url.searchParams), filters);
});

test("小标签搜索忽略大小写、全角、空格和常见分隔符", () => {
  const tags = ["Vue 3", "Vue Router", "Next.js", "响应式"];
  assert.deepEqual(searchTags(tags, "ＶＵＥ-3"), ["Vue 3"]);
  assert.deepEqual(searchTags(tags, "next_js"), ["Next.js"]);
  assert.deepEqual(searchTags(tags, "  "), tags);
  assert.deepEqual(searchTags(tags, "React"), []);
});

const post = {
  title: "渲染",
  description: "更新",
  category: "技术",
  topic: "React",
  tags: [],
  body: "",
};
const posts = [
  { ...post, body: "示例".repeat(30) + "Fiber" + "正文".repeat(60) },
  { ...post, tags: ["Fiber"] },
  { ...post, title: "Fiber 渲染" },
];

test("全文搜索要求所有关键词命中，优先标题、其次元数据、最后正文", () => {
  const results = searchPosts(posts, "  REACT   fiber ");
  assert.deepEqual(
    results.map(({ post }) => post),
    [posts[2], posts[1], posts[0]],
  );
  assert.match(results[2].snippet, /^….*Fiber.*…$/);
  assert.equal(results[0].snippet, post.description);
  assert.deepEqual(searchPosts(posts, "React Vue"), []);
});

test("空查询按文章原有顺序展示", () => {
  assert.deepEqual(
    searchPosts(posts, " ").map(({ post }) => post),
    posts,
  );
});
