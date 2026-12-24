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

function normalize(value: string) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s._-]+/g, "");
}

export function searchTags(tags: string[], query: string) {
  const term = normalize(query);
  return term ? tags.filter((tag) => normalize(tag).includes(term)) : tags;
}
