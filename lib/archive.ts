export type ArchiveFilter = { category?: string; topic?: string; tag?: string };

export type LifeFilter = { timeline?: boolean; query?: string; collection?: string };

export function lifeUrl(category = "", { timeline, query, collection }: LifeFilter = {}) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (timeline) params.set("view", "timeline");
  if (collection) params.set("collection", collection);
  if (query) params.set("q", query);
  return params.size ? `/life?${params}` : "/life";
}

export function archiveUrl({ category, topic, tag }: ArchiveFilter = {}) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (topic) params.set("topic", topic);
  if (tag) params.set("tag", tag);
  return params.size ? `/posts?${params}` : "/posts";
}
