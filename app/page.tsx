import { Scenery } from "@/components/scenery";
import { ProjectList, SectionTitle, LifePreview } from "@/components/showcase";
import { moments } from "@/content/life";
import { projects } from "@/content/projects";
import { PostList } from "@/components/posts";
import { listPosts } from "@/lib/posts";

export const metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const posts = await listPosts();
  return (
    <>
      <Scenery />
      <section className="shell pt-7 sm:pt-10">
        <SectionTitle title="最新文章" href="/posts" more="全部文章" />
        <PostList posts={posts.slice(0, 3)} />
      </section>
      {projects.length > 0 && (
        <section className="shell mt-10 space-y-7">
          <SectionTitle title="个人项目" href="/projects" more="全部项目" />
          <ProjectList featured />
        </section>
      )}
      {moments.length > 0 && (
        <section className="shell mt-16 space-y-7">
          <SectionTitle title="生活手记" href="/life" more="全部手记" />
          <LifePreview />
        </section>
      )}
    </>
  );
}
