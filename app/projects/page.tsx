import { ProjectList } from "@/components/showcase";

export const metadata = {
  title: "项目",
  description: "一些可以在浏览器里直接使用的小工具。",
  alternates: { canonical: "/projects" },
};

export default function ProjectsPage() {
  return (
    <section className="shell pt-10 sm:pt-14">
      <h1 className="section-heading">个人项目</h1>
      <p className="mt-3 mb-9 text-secondary">把写博客时冒出来的小想法，做成能用的小工具。</p>
      <ProjectList />
    </section>
  );
}
