import type { NextConfig } from "next";

const config: NextConfig = {
  devIndicators: false,
  allowedDevOrigins: ["127.0.0.1"],
  serverExternalPackages: ["@mdx-js/mdx", "@shikijs/rehype", "remark-gfm", "gray-matter"],
};

export default config;
