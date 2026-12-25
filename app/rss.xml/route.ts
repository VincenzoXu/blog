import { allEntries } from "@/lib/posts";
import { pageUrl, site } from "@/lib/site";

export const dynamic = "force-static";

function xml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export async function GET() {
  const entries = await allEntries();
  const items = entries.map(({ post }) => {
    const url = xml(pageUrl(`/${post.section}/${post.slug}`));
    return `<item>
      <title>${xml(post.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${new Date(post.date).toUTCString()}</pubDate>
      <description>${xml(post.description)}</description>
      ${[...new Set([post.category, post.topic, ...post.tags])].map((value) => `<category>${xml(value)}</category>`).join("\n      ")}
    </item>`;
  });

  const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xml(site.name)} 的个人博客</title>
    <link>${xml(pageUrl("/"))}</link>
    <description>${xml(site.description)}</description>
    <language>zh-CN</language>
    <atom:link href="${xml(site.url)}/rss.xml" rel="self" type="application/rss+xml" />
    ${items.join("\n    ")}
  </channel>
</rss>`;
  return new Response(feed, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
