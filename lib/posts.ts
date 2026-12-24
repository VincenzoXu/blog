import { cache } from "react";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import { topics } from "./tags";

const directory = path.join(process.cwd(), "content", "posts");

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
  slug: string;
  title: string;
  description: string;
  date: string;
  category: string;
  topic: string;
  tags: string[];
  cover?: string;
  minutes: number;
};

async function loadPost(filename: string) {
  const format: "md" | "mdx" = filename.endsWith(".mdx") ? "mdx" : "md";
  const slug = path.basename(filename, "." + format);
  const { data, content } = matter(await readFile(path.join(directory, filename), "utf8"));
  const { title, description, category, cover, topic = "综合", tags = [] } = data;
  if (!topics.includes(topic)) {
    throw new Error(`${filename} 的 topic 请选择：${topics.join("、")}`);
  }
  const date = data.date instanceof Date ? data.date.toISOString().slice(0, 10) : data.date;
  if (
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
    ![title, description, category].every((value) => typeof value === "string" && value.trim()) ||
    !Array.isArray(tags) ||
    !tags.every((tag) => typeof tag === "string" && tag.trim()) ||
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date ||
    (cover != null && cover !== false && (typeof cover !== "string" || !/^\/[^/]/.test(cover)))
  ) {
    throw new Error(`请检查 ${filename} 的文件名和文章元数据，格式见 README.md`);
  }
  const words = content.match(/[\p{Script=Han}]|[\w]+/gu)?.length ?? 0;
  const labels = [...new Set(tags.map((tag: string) => tag.trim()))].filter((tag) => tag !== topic);
  const icon = topicCovers.get(labels[0]) ?? topicCovers.get(topic);
  const post: Post = {
    slug,
    title,
    description,
    date,
    category: category.trim(),
    topic,
    tags: labels,
    cover:
      cover === false ? undefined : (cover ?? (icon ? `/images/tech/${icon}.webp` : undefined)),
    minutes: Math.max(1, Math.ceil(words / 300)),
  };
  return { post, content, format };
}

export const getPosts = cache(async () => {
  const files = (await readdir(directory)).filter((file) => /\.mdx?$/.test(file));
  const entries = await Promise.all(files.map(loadPost));
  const slugs = new Set<string>();
  for (const { post } of entries) {
    if (slugs.has(post.slug)) throw new Error(`文章路径重复：${post.slug}.md 和 ${post.slug}.mdx`);
    slugs.add(post.slug);
  }
  return entries.sort(
    (a, b) => b.post.date.localeCompare(a.post.date) || a.post.slug.localeCompare(b.post.slug),
  );
});

export async function listPosts() {
  return (await getPosts()).map(({ post }) => post);
}
