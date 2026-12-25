import type { MetadataRoute } from "next";
import { pageUrl } from "@/lib/site";
import { allEntries } from "@/lib/posts";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = await allEntries();
  return [
    "/",
    "/posts",
    "/projects",
    "/projects/postcard",
    "/projects/palette",
    "/life",
    "/about",
    ...entries.map(({ post }) => `/${post.section}/${post.slug}`),
  ].map((path) => ({
    url: pageUrl(path),
  }));
}
