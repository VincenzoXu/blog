import Link from "next/link";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { Toolbox } from "./toolbox";
import "./tools.css";

export const metadata = {
  title: "调试工具箱",
  description: "在浏览器中换算不同时区的时间戳，编解码 Base64 和 URL 参数，格式化或压缩 JSON。",
  alternates: { canonical: "/projects/devtools" },
};

export default function DevToolsPage() {
  return (
    <section className="shell devtools pt-6 sm:pt-9">
      <Link
        href="/projects"
        className="inline-flex items-center gap-2 text-sm text-secondary hover:text-accent"
      >
        <ArrowLeft size={16} /> 全部项目
      </Link>
      <div className="mt-5 mb-5 flex flex-wrap items-center justify-between gap-3 sm:mb-7">
        <h1 className="section-heading">{metadata.title}</h1>
        <span className="inline-flex items-center gap-1.5 text-sm text-muted">
          <LockKeyhole size={15} /> 仅在浏览器本地处理
        </span>
      </div>
      <Toolbox />
    </section>
  );
}
