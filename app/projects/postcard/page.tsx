import { Studio } from "@/components/studio";

export const metadata = {
  title: "明信片",
  description: "导入自己的照片或选用示例插画，自定义寄语、落款和署名，在浏览器里生成 PNG 明信片。",
  alternates: { canonical: "/projects/postcard" },
};

export default function PostcardPage() {
  return <Studio mode="postcard" title={metadata.title} />;
}
