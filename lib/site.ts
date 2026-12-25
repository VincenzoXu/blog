export const site = {
  name: "Siren Xu",
  brand: "Siren’s Blog",
  intro: "前端开发者，在这里记录技术与生活。",
  description: "Siren Xu 的个人博客，分享前端笔记、个人项目、游戏、影视和音乐随笔。",
  url: process.env.BLOG_URL!,
};

// next/link adds basePath itself. Native URLs and next/image need the prefix.
export function publicPath(path: string) {
  return path.startsWith("/") && !path.startsWith("//")
    ? (process.env.BLOG_BASE_PATH || "") + path
    : path;
}

export function pageUrl(path: string) {
  return site.url + path + (process.env.BLOG_STATIC === "true" && !path.endsWith("/") ? "/" : "");
}
