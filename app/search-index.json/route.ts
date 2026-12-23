import { createProcessor } from "@mdx-js/mdx";
import remarkGfm from "remark-gfm";
import { visit } from "unist-util-visit";
import { getPosts } from "@/lib/posts";
import type { SearchEntry } from "@/lib/search";

export const dynamic = "force-static";

const parser = createProcessor({ remarkPlugins: [remarkGfm] });

function searchableText(content: string) {
  const parts: string[] = [];
  visit(parser.parse(content), (node) => {
    if (node.type === "text" || node.type === "inlineCode" || node.type === "code") {
      parts.push(node.value);
    } else if (node.type === "image" && node.alt) {
      parts.push(node.alt);
    }
  });
  return parts.join(" ").replace(/\s+/g, " ").trim();
}

export async function GET() {
  const entries = await getPosts();
  const index: SearchEntry[] = entries.map(({ post, content }) => ({
    ...post,
    body: searchableText(content),
  }));
  return Response.json(index);
}
