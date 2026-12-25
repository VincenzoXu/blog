export type ArchiveFilter = { category?: string; topic?: string; tag?: string };

export function lifeUrl(category = "") {
  return category ? `/life?${new URLSearchParams({ category })}` : "/life";
}

export function archiveUrl({ category, topic, tag }: ArchiveFilter = {}) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (topic) params.set("topic", topic);
  if (tag) params.set("tag", tag);
  return params.size ? `/posts?${params}` : "/posts";
}
