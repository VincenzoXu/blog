import { searchableText } from "@/lib/markdown";
import { allEntries } from "@/lib/posts";
import type { SearchEntry } from "@/lib/search";

export const dynamic = "force-static";

export async function GET() {
  const entries = await allEntries();
  const index: SearchEntry[] = entries.map((entry) => ({
    ...entry.post,
    body: searchableText(entry),
  }));
  return Response.json(index);
}
