import Link from "next/link";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { Toolbox } from "./toolbox";
import "./tools.css";

export const metadata = {
  title: "调试工具箱",
  description:
    "本地调试工具箱，支持时间戳、Base64、URL、JSON 与文本对比、正则测试、JWT 解析、UUID 生成、颜色转换、图片压缩、HTTP 状态码查询和 TypeScript 类型生成。",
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
