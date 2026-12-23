import type { Repo } from "@giscus/react";

const repo = process.env.GISCUS_REPO?.trim();
const repoId = process.env.GISCUS_REPO_ID?.trim();
const category = process.env.GISCUS_CATEGORY?.trim();
const categoryId = process.env.GISCUS_CATEGORY_ID?.trim();

export const giscus =
  repo && /^[^/\s]+\/[^/\s]+$/.test(repo) && repoId && category && categoryId
    ? { repo: repo as Repo, repoId, category, categoryId }
    : null;
