import { Journal } from "@/components/journal";
import { moments } from "@/content/life";

export const metadata = {
  title: "生活手记",
  description: "把路上的风景和日常的小片刻记在这里。",
  alternates: { canonical: "/life" },
};

export default function LifePage() {
  return (
    <section className="shell pt-10 sm:pt-14">
      <h1 className="section-heading">生活手记</h1>
      <p className="mt-3 mb-9 text-secondary">把路上的风景和日常的小片刻记在这里。</p>
      {moments.length ? <Journal entries={moments} /> : <p className="text-muted">还没有手记。</p>}
    </section>
  );
}
