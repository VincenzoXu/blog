import { cache } from "react";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import type { ArticleSource } from "./markdown";
import { topics } from "./tags";

export type Section = "posts" | "life";
const directory = path.join(process.cwd(), "content");

// Keep specific icons (Next.js, webpack, etc.) within broader topics.
const topicCovers = new Map([
  ["CSS", "css"],
  ["JavaScript", "javascript"],
  ["ES6", "javascript"],
  ["Vue", "vue"],
  ["React", "react"],
  ["ECharts", "echarts"],
  ["TypeScript", "typescript"],
  ["webpack", "webpack"],
  ["Vite", "vite"],
  ["Next.js", "nextjs"],
  ["Git", "git"],
  ["计算机网络", "network"],
  ["HTTP", "http"],
  ["性能优化", "performance"],
  ["工程化", "architecture"],
  ["面试复习", "interview"],
]);

export type Post = {
  section: Section;
  slug: string;
  title: string;
  description: string;
  date: string;
  category: string;
  topic: string;
  tags: string[];
  cover?: string;
  work?: string;
  source?: { label: string; url: string };
  minutes: number;
};

function hasText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isDate(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}

function resolveCover(
  cover: unknown,
  topic: string,
  tags: string[],
  filename: string,
  section: Section,
) {
  if (cover === false) return undefined;
  if (cover == null) {
    if (section === "life") return undefined;
    const icon = topicCovers.get(tags[0]) ?? topicCovers.get(topic);
    return icon ? `/images/tech/${icon}.webp` : undefined;
  }
  if (typeof cover !== "string" || !/^\/[^/]/.test(cover)) {
    throw new Error(`${filename} 的 cover 应为站内路径或 false`);
  }
  return cover;
}

async function loadPost(
  section: Section,
  filename: string,
): Promise<ArticleSource & { post: Post }> {
  const format = filename.endsWith(".mdx") ? "mdx" : "md";
  const slug = path.basename(filename, "." + format);
  const { data, content } = matter(await readFile(path.join(directory, section, filename), "utf8"));
  const {
    title,
    description,
    category,
    cover,
    work,
    source,
    topic = section === "life" ? (work ?? category) : "综合",
    tags = [],
  } = data;
  if (section === "posts" && !topics.includes(topic)) {
    throw new Error(`${filename} 的 topic 请选择：${topics.join("、")}`);
  }
  const date = data.date instanceof Date ? data.date.toISOString().slice(0, 10) : data.date;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error(`${filename} 的文件名只能使用小写字母、数字和分隔用的连字符`);
  }
  if (![title, description, category].every(hasText)) {
    throw new Error(`${filename} 的 title、description、category 均为必填文本`);
  }
  if (work !== undefined && !hasText(work))
    throw new Error(`${filename} 的 work 应为非空文本，纯数字名称请加引号`);
  if (
    source !== undefined &&
    (!hasText(source?.label) ||
      !hasText(source?.url) ||
      !URL.canParse(source.url) ||
      new URL(source.url).protocol !== "https:")
  ) {
    throw new Error(`${filename} 的 source 需要提供 label 和有效的 HTTPS 链接 url`);
  }
  if (!hasText(topic)) throw new Error(`${filename} 的 topic 应为非空文本`);
  if (!isDate(date)) throw new Error(`${filename} 的 date 应为有效的 YYYY-MM-DD 日期`);
  if (!Array.isArray(tags) || !tags.every(hasText)) {
    throw new Error(`${filename} 的 tags 应为非空字符串组成的数组`);
  }
  const words = content.match(/[\p{Script=Han}]|[\w]+/gu)?.length ?? 0;
  const labels = [...new Set(tags.map((tag) => tag.trim()))].filter((tag) => tag !== topic);
  const post: Post = {
    section,
    slug,
    title,
    description,
    date,
    category: category.trim(),
    work: work?.trim(),
    source: source && { label: source.label.trim(), url: source.url.trim() },
    topic,
    tags: labels,
    cover: resolveCover(cover, topic, labels, filename, section),
    minutes: Math.max(1, Math.ceil(words / 300)),
  };
  return { post, content, format };
}

function byDate(a: { post: Post }, b: { post: Post }) {
  return b.post.date.localeCompare(a.post.date) || a.post.slug.localeCompare(b.post.slug);
}

export const getPosts = cache(async (section: Section = "posts") => {
  const files = (await readdir(path.join(directory, section))).filter((file) =>
    /\.mdx?$/.test(file),
  );
  const entries = await Promise.all(files.map((file) => loadPost(section, file)));
  const slugs = new Set<string>();
  for (const { post } of entries) {
    if (slugs.has(post.slug)) throw new Error(`文章路径重复：${post.slug}.md 和 ${post.slug}.mdx`);
    slugs.add(post.slug);
  }
  return entries.sort(byDate);
});

export async function allEntries() {
  const [posts, life] = await Promise.all([getPosts("posts"), getPosts("life")]);
  return [...posts, ...life].sort(byDate);
}

export async function listPosts(section: Section = "posts") {
  return (await getPosts(section)).map(({ post }) => post);
}
