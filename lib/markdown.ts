import { createProcessor, evaluate } from "@mdx-js/mdx";
import rehypeShiki from "@shikijs/rehype";
import GithubSlugger from "github-slugger";
import type { Root } from "mdast";
import { toString } from "mdast-util-to-string";
import * as runtime from "react/jsx-runtime";
import remarkGfm from "remark-gfm";
import { visit } from "unist-util-visit";

export type ArticleSource = { content: string; format: "md" | "mdx" };
export type Section = { id: string; title: string; depth: 2 | 3 };

// Both readers understand the same Markdown dialect. Indexing only parses the source.
const remarkPlugins = [remarkGfm];
const parsers = {
  md: createProcessor({ format: "md", remarkPlugins }),
  mdx: createProcessor({ format: "mdx", remarkPlugins }),
};

export function searchableText({ content, format }: ArticleSource) {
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

function prepareArticle(
  tree: Root,
  sections: Section[],
  publicPath: (path: string) => string,
  section: string,
) {
  const slugger = new GithubSlugger();
  visit(tree, (node) => {
    if (node.type === "link" || node.type === "image" || node.type === "definition") {
      // Keep relative article links usable on GitHub and on the published site.
      const href = node.url.replace(/^\.\/([a-z0-9-]+)\.mdx?(?=[?#]|$)/, `/${section}/$1/`);
      node.url = publicPath(href);
    }
    if (node.type !== "heading" || (node.depth !== 2 && node.depth !== 3)) return;
    const title = toString(node).trim();
    if (!title) return;
    const id = slugger.slug("section-" + title);
    node.data ??= {};
    node.data.hProperties = { ...node.data.hProperties, id };
    sections.push({ depth: node.depth, id, title });
  });
}

const highlight = {
  theme: "github-dark",
  langs: ["js", "ts", "jsx", "tsx", "html", "css", "json", "bash", "yaml", "md", "python", "sql"],
  fallbackLanguage: "text",
};

// MDX can execute JavaScript. Only compile trusted local articles.
export async function compileArticle(
  { content, format }: ArticleSource,
  publicPath: (path: string) => string,
  section = "posts",
) {
  const sections: Section[] = [];
  const prepare = () => (tree: Root) => prepareArticle(tree, sections, publicPath, section);
  const { default: Content } = await evaluate(content, {
    ...runtime,
    format,
    remarkPlugins: [...remarkPlugins, prepare],
    rehypePlugins: [[rehypeShiki, highlight]],
  });
  return { Content, sections };
}
