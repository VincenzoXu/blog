import { TagSearch } from "@/components/tag-search";
import { listPosts } from "@/lib/posts";
import { groupTags } from "@/lib/tags";

export const metadata = {
  title: "标签搜索",
  description: "按技术主题和知识点查找文章。",
  alternates: { canonical: "/tags" },
};

export default async function TagsPage() {
  return <TagSearch groups={groupTags(await listPosts())} />;
}
