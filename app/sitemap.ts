import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { listPosts } from "@/lib/posts";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await listPosts();
  return [
    "/",
    "/posts",
    "/projects",
    "/projects/postcard",
    "/projects/palette",
    "/life",
    "/about",
    ...posts.map((post) => `/posts/${post.slug}`),
  ].map((path) => ({
    url: new URL(path, site.url).href,
  }));
}
