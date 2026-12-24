import { createProcessor } from "@mdx-js/mdx";
import remarkGfm from "remark-gfm";
import { visit } from "unist-util-visit";
import { getPosts } from "@/lib/posts";
import type { SearchEntry } from "@/lib/search";

export const dynamic = "force-static";

const parsers = {
  md: createProcessor({ format: "md", remarkPlugins: [remarkGfm] }),
  mdx: createProcessor({ format: "mdx", remarkPlugins: [remarkGfm] }),
};

function searchableText(content: string, format: keyof typeof parsers) {
  const parts: string[] = [];
  visit(parsers[format].parse(content), (node) => {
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
  const index: SearchEntry[] = entries.map(({ post, content, format }) => ({
    ...post,
    body: searchableText(content, format),
  }));
  return Response.json(index);
}
