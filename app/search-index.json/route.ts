import { searchableText } from "@/lib/markdown";
import { getPosts } from "@/lib/posts";
import type { SearchEntry } from "@/lib/search";

export const dynamic = "force-static";

export async function GET() {
  const entries = await getPosts();
  const index: SearchEntry[] = entries.map((entry) => ({
    ...entry.post,
    body: searchableText(entry),
  }));
  return Response.json(index);
}
