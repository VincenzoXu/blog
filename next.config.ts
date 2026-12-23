import type { NextConfig } from "next";

const config: NextConfig = {
  devIndicators: false,
  serverExternalPackages: ["@mdx-js/mdx", "@shikijs/rehype", "remark-gfm", "gray-matter"],
};

export default config;
