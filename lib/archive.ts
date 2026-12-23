export function archiveUrl(category = "", tag = "") {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (tag) params.set("tag", tag);
  return params.size ? `/posts?${params}` : "/posts";
}
