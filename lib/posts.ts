import { cache } from "react";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";

const directory = path.join(process.cwd(), "content", "posts");

export type Post = {
  slug: string;
  title: string;
  description: string;
  date: string;
  category: string;
  tags: string[];
  cover: string;
  minutes: number;
};

async function loadPost(filename: string) {
  const slug = filename.slice(0, -4);
  const { data, content } = matter(await readFile(path.join(directory, filename), "utf8"));
  const { title, description, category, cover, tags = [] } = data;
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
    (cover && (typeof cover !== "string" || !/^\/[^/]/.test(cover)))
  ) {
    throw new Error(`请检查 ${filename} 的文件名和文章元数据，格式见 README.md`);
  }
  const words = content.match(/[\p{Script=Han}]|[\w]+/gu)?.length ?? 0;
  const post: Post = {
    slug,
    title,
    description,
    date,
    category: category.trim(),
    tags: [...new Set(tags.map((tag: string) => tag.trim()))],
    cover: cover || "/images/mountains.webp",
    minutes: Math.max(1, Math.ceil(words / 300)),
  };
  return { post, content };
}

export const getPosts = cache(async () => {
  const files = (await readdir(directory)).filter((file) => file.endsWith(".mdx"));
  const entries = await Promise.all(files.map(loadPost));
  return entries.sort(
    (a, b) => b.post.date.localeCompare(a.post.date) || a.post.slug.localeCompare(b.post.slug),
  );
});

export async function listPosts() {
  return (await getPosts()).map(({ post }) => post);
}
