import type { Post } from "./posts";

// Main topics stay ordered and finite. Each post supplies its own knowledge tags.
export const topics = [
  "Vue",
  "React",
  "JavaScript",
  "TypeScript",
  "CSS",
  "工程化",
  "计算机网络",
  "数据可视化",
  "综合",
];

export function groupTags(posts: Pick<Post, "topic" | "tags">[]) {
  return topics.flatMap((topic) => {
    const articles = posts.filter((post) => post.topic === topic);
    if (!articles.length) return [];

    const counts = new Map<string, number>();
    for (const { tags } of articles) {
      for (const tag of tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
    const tags = Array.from(counts, ([name, count]) => ({ name, count }));
    return [{ topic, count: articles.length, tags: tags.sort((a, b) => b.count - a.count) }];
  });
}

export type TopicGroup = ReturnType<typeof groupTags>[number];

function normalize(value: string) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s._-]+/g, "");
}

export function searchTags(groups: TopicGroup[], query: string) {
  const terms = query.trim().split(/\s+/).map(normalize).filter(Boolean);
  if (!terms.length) return groups;

  return groups.flatMap((group) => {
    const parent = normalize(group.topic);
    const remaining = terms.filter((term) => !parent.includes(term));
    if (!remaining.length) return [group];
    const tags = group.tags.filter(({ name }) =>
      remaining.every((term) => normalize(name).includes(term)),
    );
    return tags.length ? [{ ...group, tags }] : [];
  });
}
