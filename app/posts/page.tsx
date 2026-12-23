import { Suspense } from "react";
import { Archive, FilteredArchive } from "@/components/archive";
import { listPosts } from "@/lib/posts";

export const metadata = { title: "全部文章", alternates: { canonical: "/posts" } };

export default async function PostsPage() {
  const posts = await listPosts();
  return (
    <Suspense fallback={<Archive posts={posts} />}>
      <FilteredArchive posts={posts} />
    </Suspense>
  );
}
