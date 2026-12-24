import { evaluate } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import rehypeShiki from "@shikijs/rehype";
import remarkGfm from "remark-gfm";
import type { ReactNode } from "react";
import GithubSlugger from "github-slugger";
import type { Root } from "mdast";
import { toString } from "mdast-util-to-string";
import { visit } from "unist-util-visit";
import { publicPath } from "@/lib/site";
import { TableOfContents, type Section } from "./table-of-contents";

function Note({ children }: { children: ReactNode }) {
  return <aside className="note">{children}</aside>;
}

export async function ArticleBody({ source, format }: { source: string; format: "md" | "mdx" }) {
  const sections: Section[] = [];
  function prepareArticle() {
    return (tree: Root) => {
      visit(tree, (node) => {
        if (node.type === "link" || node.type === "image" || node.type === "definition") {
          // Sibling links work both in a Markdown reader and on the published site.
          const href = node.url.replace(/^\.\/([a-z0-9-]+)\.mdx?(?=[?#]|$)/, "/posts/$1/");
          node.url = publicPath(href);
        }
      });
      const slugger = new GithubSlugger();
      visit(tree, "heading", (heading) => {
        const { depth } = heading;
        if (depth !== 2 && depth !== 3) return;
        const title = toString(heading).trim();
        if (!title) return;
        const id = slugger.slug("section-" + title);
        heading.data ??= {};
        heading.data.hProperties = { ...heading.data.hProperties, id };
        sections.push({ depth, id, title });
      });
    };
  }

  // MDX can run JavaScript. Only compile trusted files from the repository.
  const { default: Content } = await evaluate(source, {
    ...runtime,
    format,
    remarkPlugins: [remarkGfm, prepareArticle],
    rehypePlugins: [
      [
        rehypeShiki,
        {
          theme: "github-dark",
          langs: [
            "js",
            "ts",
            "jsx",
            "tsx",
            "html",
            "css",
            "json",
            "bash",
            "yaml",
            "md",
            "python",
            "sql",
          ],
          fallbackLanguage: "text",
        },
      ],
    ],
  });

  return (
    <div className="article-content">
      {sections.length > 0 && <TableOfContents sections={sections} />}
      <div className="prose">
        <Content
          components={{
            Note,
            table: (props) => (
              <div className="overflow-x-auto">
                <table {...props} />
              </div>
            ),
          }}
        />
      </div>
    </div>
  );
}
