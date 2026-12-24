import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const read = (file) => readFileSync(join("out", file), "utf8");
const home = read("index.html");
const canonical = (html) => html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
const site = new URL(process.env.SITE_URL || canonical(home));
const prefix = site.pathname.replace(/\/+$/, "");
const root = site.origin + prefix + "/";
const rss = read("rss.xml");
const sitemap = read("sitemap.xml");
const posts = JSON.parse(read("search-index.json"));

assert.equal(canonical(home), root);
assert.ok(read("robots.txt").includes(`Sitemap: ${root}sitemap.xml`));
assert.ok(rss.includes(`href="${root}rss.xml"`));
assert.ok(home.includes(`href="${prefix}/rss.xml"`));
const scenery = home.match(/background-image:url\(&quot;([^&]+)&quot;\)/)?.[1];
assert.ok(scenery?.startsWith(prefix + "/"), "Invalid homepage background URL");
assert.ok(existsSync(join("out", scenery.slice(prefix.length + 1))), "Missing homepage background");
assert.ok(existsSync("out/404.html"));
assert.ok(Array.isArray(posts));
for (const { slug } of posts) {
  assert.ok(rss.includes(`<link>${root}posts/${slug}/</link>`), `Missing RSS link: ${slug}`);
  assert.ok(sitemap.includes(`<loc>${root}posts/${slug}/</loc>`), `Missing sitemap link: ${slug}`);
}

const urls = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), (match) => match[1]);
assert.ok(urls.includes(root));
for (const url of urls) {
  assert.ok(url.startsWith(root) && url.endsWith("/"), `Unexpected sitemap URL: ${url}`);
  const html = read(join(url.slice(root.length), "index.html"));
  assert.equal(canonical(html), url);
  const article = posts.find(({ slug }) => url === `${root}posts/${slug}/`);
  const image = html.match(/property="og:image" content="([^"]+)"/)?.[1];
  if (article) {
    assert.equal(image, article.cover ? site.origin + prefix + article.cover : undefined, url);
    if (article.cover) assert.ok(existsSync(join("out", article.cover)), `Missing cover: ${url}`);
  } else {
    assert.ok(image?.startsWith(`${root}images/`), `Invalid social image: ${url}`);
  }
  assert.ok(!html.includes("/_next/image?"), `Server image optimizer on ${url}`);
  for (const [, path] of html.matchAll(/(?:src|href)="(\/(?!\/)[^"]*)"/g)) {
    assert.ok(path.startsWith(prefix + "/"), `Missing base path on ${url}: ${path}`);
    const file = decodeURIComponent(path.slice(prefix.length + 1).split(/[?#]/)[0]);
    assert.ok(existsSync(join("out", file)), `Missing file on ${url}: ${file}`);
  }
}
console.log(`Verified ${urls.length} pages and ${posts.length} posts at ${root}`);
