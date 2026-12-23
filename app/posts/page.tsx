import { PostList } from "@/components/posts";
import { listPosts } from "@/lib/posts";

export const metadata = { title: "全部文章", alternates: { canonical: "/posts" } };

export default async function PostsPage() {
  const posts = await listPosts();
  return (
    <section className="shell pt-14">
      <div className="flex items-center justify-between border-b border-line pb-6">
        <h1 className="section-heading">全部文章</h1>
        <span className="text-sm text-muted">共 {posts.length} 篇</span>
      </div>
      <PostList posts={posts} />
    </section>
  );
}
