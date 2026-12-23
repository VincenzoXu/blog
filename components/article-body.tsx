import { evaluate } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import rehypeShiki from "@shikijs/rehype";
import remarkGfm from "remark-gfm";
import type { ReactNode } from "react";

function Note({ children }: { children: ReactNode }) {
  return <aside className="note">{children}</aside>;
}

export async function ArticleBody({ source }: { source: string }) {
  // MDX can run JavaScript. Only compile trusted files from the repository.
  const { default: Content } = await evaluate(source, {
    ...runtime,
    remarkPlugins: [remarkGfm],
    rehypePlugins: [[rehypeShiki, {
      theme: "github-dark",
      langs: ["js", "ts", "jsx", "tsx", "html", "css", "json", "bash", "yaml", "md", "python", "sql"],
      fallbackLanguage: "text",
    }]],
  });

  return (
    <div className="prose">
      <Content components={{ Note, table: props => <div className="overflow-x-auto"><table {...props} /></div> }} />
    </div>
  );
}
