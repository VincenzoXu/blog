import type { Post } from "./posts";

export type SearchEntry = Post & { body: string };

export function searchPosts(index: SearchEntry[], query: string) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return index
    .flatMap((post) => {
      const title = post.title.toLowerCase();
      const meta = [post.description, post.category, post.topic, post.work, ...post.tags]
        .join(" ")
        .toLowerCase();
      const body = post.body.toLowerCase();
      let score = 0;
      let match = -1;
      for (const term of terms) {
        if (title.includes(term)) score += 5;
        else if (meta.includes(term)) score += 3;
        else {
          const start = body.indexOf(term);
          if (start === -1) return [];
          if (match === -1) match = start;
          score++;
        }
      }
      const from = Math.max(0, match - 22);
      const snippet =
        match === -1
          ? post.description
          : (from ? "…" : "") +
            post.body.slice(from, from + 94) +
            (post.body.length > from + 94 ? "…" : "");
      return [{ post, score, snippet }];
    })
    .sort((a, b) => b.score - a.score);
}
