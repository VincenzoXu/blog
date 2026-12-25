// Serve the exported files at the same subpath as GitHub Pages, without an SPA fallback.
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";

const root = resolve("out");
const prefix =
  new URL(process.env.SITE_URL || "http://localhost").pathname.replace(/\/+$/, "") + "/";
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
  ".png": "image/png",
};

createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url, "http://localhost");
    if (!pathname.startsWith(prefix)) return response.writeHead(404).end();
    const path = decodeURIComponent(pathname.slice(prefix.length));
    let file = resolve(root, path, pathname.endsWith("/") ? "index.html" : "");
    if (!file.startsWith(root + sep)) return response.writeHead(404).end();
    // On Windows Next 16.5 exports e.g. __next.posts/__PAGE__.txt for a
    // prefetch of __next.posts.__PAGE__.txt. Linux uses the requested name.
    if (process.platform === "win32" && file.endsWith(".__PAGE__.txt") && !existsSync(file)) {
      file = file.replace(
        /__next\.([\w$.-]+)\.__PAGE__\.txt$/,
        (_, route) => "__next." + route.replaceAll(".", sep) + sep + "__PAGE__.txt",
      );
    }
    const body = await readFile(file);
    response.setHeader("Content-Type", types[extname(file)] || "application/octet-stream");
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
}).listen(4173, "127.0.0.1");
