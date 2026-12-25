import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";

// Next loads these at build time. Match its production settings for local previews.
for (const file of [".env.production.local", ".env.local", ".env.production", ".env"]) {
  if (existsSync(file)) process.loadEnvFile(file);
}

const pages = process.env.DEPLOY_TARGET === "github-pages";
const path = pages ? new URL(process.env.SITE_URL || "http://localhost").pathname : "/";
const baseURL = "http://127.0.0.1:4173" + path.replace(/\/+$/, "") + "/";

export default defineConfig({
  testDir: "./tests/e2e",
  forbidOnly: !!process.env.CI,
  use: { baseURL, trace: "retain-on-failure" },
  webServer: {
    command: pages ? "node scripts/serve-pages.mjs" : "pnpm start -H 127.0.0.1 -p 4173",
    url: baseURL,
  },
});
