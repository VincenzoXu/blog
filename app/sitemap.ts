import type { MetadataRoute } from "next";
import { pageUrl } from "@/lib/site";
import { listPosts } from "@/lib/posts";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await listPosts();
  return [
    "/",
    "/posts",
    "/tags",
    "/projects",
    "/projects/postcard",
    "/projects/palette",
    "/life",
    "/about",
    ...posts.map((post) => `/posts/${post.slug}`),
  ].map((path) => ({
    url: pageUrl(path),
  }));
}
