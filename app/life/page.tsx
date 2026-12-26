import { Suspense } from "react";
import { LifeArchive, FilteredLife } from "./life-archive";
import "./life.css";
import { listPosts } from "@/lib/posts";

export const metadata = {
  title: "生活随笔",
  description: "记下玩过的游戏、看过的电影、听过的专辑和日常所想。",
  alternates: { canonical: "/life" },
};

export default async function LifePage() {
  const posts = await listPosts("life");
  return (
    <Suspense fallback={<LifeArchive posts={posts} />}>
      <FilteredLife posts={posts} />
    </Suspense>
  );
}
