import { Studio } from "@/components/studio";

export const metadata = {
  title: "山海明信片",
  description: "选择风景，写下寄语和署名，在浏览器里生成一张 PNG 明信片。",
  alternates: { canonical: "/projects/postcard" },
};

export default function PostcardPage() {
  return <Studio mode="postcard" title={metadata.title} />;
}
