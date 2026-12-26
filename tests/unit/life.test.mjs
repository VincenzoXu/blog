import assert from "node:assert/strict";
import test from "node:test";
import { lifeUrl } from "../../lib/archive.ts";
import { byMonth, groupWorks, matchLife, relatedLife } from "../../lib/life.ts";

const game = {
  slug: "round",
  date: "2026-01-02",
  title: "等队友",
  description: "拐角前的距离",
  tags: ["CS2", "团队配合"],
  category: "游戏",
  work: "Counter-Strike 2",
  topic: "Counter-Strike 2",
};
const older = { ...game, slug: "flash", date: "2025-12-31", title: "等一颗闪光弹" };
const other = { ...game, slug: "other", work: "Another game" };
const movie = { ...game, slug: "movie", category: "影视" };

test("收藏墙按作品、主题和分类归组，时间线跨年仍按发布时间展示", () => {
  const album = { ...game, slug: "21", category: "音乐", topic: "Adele", work: "21" };
  const sameTitle = { ...album, slug: "other-21", topic: "另一位歌手" };
  const note = { ...game, slug: "note", work: undefined };
  const another = { ...note, slug: "note-two" };
  const posts = [game, album, movie, sameTitle, note, another, older];
  assert.deepEqual(groupWorks(posts), [
    [game, older],
    [album],
    [movie],
    [sameTitle],
    [note],
    [another],
  ]);
  assert.deepEqual([...byMonth(posts).keys()], ["2026-01", "2025-12"]);
  assert.deepEqual(byMonth(posts).get("2025-12"), [older]);
  assert.deepEqual(groupWorks([]), []);
});

test("生活搜索可跨字段组合关键词，兼容全角、书名号和空查询", () => {
  const posts = [game, older];
  assert.deepEqual(matchLife(posts, "ＣＳ２ 团队 队友"), [game]);
  assert.deepEqual(matchLife(posts, "《counter-strike 2》 闪光弹"), [older]);
  assert.deepEqual(matchLife(posts, "拐角 游戏"), posts);
  assert.deepEqual(matchLife(posts, "  "), posts);
  assert.deepEqual(matchLife(posts, "摄影"), []);
});

test("继续阅读排除当前文章，优先同作品、同类，缺少相关推荐时按时间补齐", () => {
  assert.deepEqual(relatedLife([game, movie, other, older], game), [older, other]);
  assert.deepEqual(relatedLife([game, movie], game), [movie]);
  assert.deepEqual(relatedLife([game], game), []);
});

test("生活视图、分类和关键词可分享，兼容旧分类链接", () => {
  assert.equal(lifeUrl(), "/life");
  assert.equal(lifeUrl("音乐"), "/life?category=" + encodeURIComponent("音乐"));
  const url = new URL(
    lifeUrl("音乐", { timeline: true, query: "A & B", collection: "album" }),
    "https://example.org",
  );
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    category: "音乐",
    view: "timeline",
    q: "A & B",
    collection: "album",
  });
});
