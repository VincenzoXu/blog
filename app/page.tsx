import { Collection } from "@/components/collection";
import { ProjectList, SectionTitle } from "@/components/showcase";
import { projects } from "@/content/projects";
import { PostList } from "@/components/posts";
import { listPosts } from "@/lib/posts";

export const metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const [posts, life] = await Promise.all([listPosts(), listPosts("life")]);
  const interests = life.flatMap(({ slug, category, cover, work, topic }) => {
    if (!cover) return [];
    const label =
      work && (category === "音乐" || category === "影视") ? `《${work}》` : (work ?? topic);
    return [{ id: slug, label, category, cover }];
  });
  return (
    <>
      <Collection interests={interests} />
      <section className="shell latest">
        <SectionTitle title="最新文章" href="/posts" more="全部文章" />
        <PostList posts={posts.slice(0, 3)} featured />
      </section>
      {projects.length > 0 && (
        <section className="shell home-projects">
          <SectionTitle title="个人项目" href="/projects" more="全部项目" />
          <ProjectList featured />
        </section>
      )}
      {life.length > 0 && (
        <section className="shell home-life">
          <SectionTitle title="生活随笔" href="/life" more="全部随笔" />
          <PostList posts={life.slice(0, 4)} featured />
        </section>
      )}
    </>
  );
}
