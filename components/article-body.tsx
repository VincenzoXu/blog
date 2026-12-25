import type { ReactNode } from "react";
import { compileArticle, type ArticleSource } from "@/lib/markdown";
import { publicPath } from "@/lib/site";
import { TableOfContents } from "./table-of-contents";

function Note({ children }: { children: ReactNode }) {
  return <aside className="note">{children}</aside>;
}

export async function ArticleBody(source: ArticleSource & { section: string }) {
  const { Content, sections } = await compileArticle(source, publicPath, source.section);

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
