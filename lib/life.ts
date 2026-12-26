import type { Post } from "./posts";

// Only an explicit work can group essays. Otherwise each slug stands alone.
function workKey(post: Post) {
  return post.work ? JSON.stringify([post.category, post.work, post.topic]) : post.slug;
}

// Preserve publication order both between groups and inside each group.
function groupBy(posts: Post[], key: (post: Post) => string) {
  const groups = new Map<string, Post[]>();
  for (const post of posts) {
    const id = key(post);
    const entries = groups.get(id);
    if (entries) entries.push(post);
    else groups.set(id, [post]);
  }
  return groups;
}

export function groupWorks(posts: Post[]) {
  return Array.from(groupBy(posts, workKey).values());
}

export function byMonth(posts: Post[]) {
  return groupBy(posts, (post) => post.date.slice(0, 7));
}

function normalize(text: string) {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[《》]/g, "");
}

export function matchLife(posts: Post[], query: string) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return posts;
  return posts.filter(({ title, description, category, work, topic, tags }) => {
    const text = normalize([title, description, category, work, topic, ...tags].join(" "));
    return terms.every((term) => text.includes(term));
  });
}

export function relatedLife(posts: Post[], current: Post) {
  const key = workKey(current);
  function priority(post: Post) {
    if (workKey(post) === key) return 0;
    if (post.category === current.category) return 1;
    return 2;
  }
  return posts
    .filter((post) => post.slug !== current.slug)
    .sort((a, b) => priority(a) - priority(b))
    .slice(0, 2);
}
