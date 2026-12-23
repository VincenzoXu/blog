export const site = {
  name: "Siren Xu",
  intro: "一名热爱山野与代码的前端开发者。",
  interests: "在这里分享编程心得、设计思考和生活随笔。",
  description: "记录前端开发、设计与日常生活中的思考和灵感。",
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
