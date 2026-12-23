import type { NextConfig } from "next";

const target = process.env.DEPLOY_TARGET || "vercel";
if (target !== "vercel" && target !== "github-pages") {
  throw new Error("DEPLOY_TARGET 必须为 vercel 或 github-pages");
}
const pages = target === "github-pages";
const productionHost = !pages && process.env.VERCEL_PROJECT_PRODUCTION_URL;
const url = new URL(
  process.env.SITE_URL || (productionHost ? `https://${productionHost}` : "http://localhost:3000"),
);
if (
  !["https:", "http:"].includes(url.protocol) ||
  url.username ||
  url.password ||
  url.search ||
  url.hash
) {
  throw new Error("SITE_URL 必须是公开的 HTTP(S) 站点地址，不能包含凭据、查询参数或锚点");
}
const basePath = url.pathname.replace(/\/+$/, "");
if (!pages && basePath) {
  throw new Error("Vercel 模式下请将 SITE_URL 设为不含子路径的域名");
}

const config: NextConfig = {
  ...(pages && { output: "export", trailingSlash: true, images: { unoptimized: true } }),
  basePath,
  // Only public values: Next.js embeds these constants in browser bundles.
  env: {
    BLOG_BASE_PATH: basePath,
    BLOG_URL: url.origin + basePath,
    BLOG_STATIC: String(pages),
  },
  devIndicators: false,
  allowedDevOrigins: ["127.0.0.1"],
  serverExternalPackages: ["@mdx-js/mdx", "@shikijs/rehype", "remark-gfm", "gray-matter"],
};

export default config;
