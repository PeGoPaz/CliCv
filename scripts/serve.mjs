#!/usr/bin/env node
/**
 * Local static server for the site: npm run serve, then http://localhost:3000.
 * Answers a missing address with 404.html, the way GitHub Pages does, and turns
 * caching off so a rebuild shows up on the next reload.
 */
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

const TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
};

/** The file behind a request path, or undefined if there is none inside root. */
async function findFile(root, url) {
  try {
    const path = decodeURIComponent(url.split(/[?#]/)[0]);
    let file = resolve(join(root, path));
    if (file !== root && !file.startsWith(root + sep)) return undefined;
    if ((await stat(file)).isDirectory()) file = join(file, "index.html");
    return (await stat(file)).isFile() ? file : undefined;
  } catch {
    // Malformed escape or no such file: both are a 404 to the browser.
    return undefined;
  }
}

export function createSiteServer(dir = ROOT) {
  const root = resolve(dir);

  return createServer(async (req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }

    const found = await findFile(root, req.url);
    const file = found ?? join(root, "404.html");
    try {
      const body = await readFile(file);
      res.writeHead(found ? 200 : 404, {
        "Content-Type": TYPES[extname(file).toLowerCase()] ?? "application/octet-stream",
        "Content-Length": body.length,
        "Cache-Control": "no-store",
      });
      res.end(req.method === "HEAD" ? undefined : body);
    } catch {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Not found");
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 3000);
  const server = createSiteServer();
  server.on("error", (err) => {
    console.error(err.code === "EADDRINUSE" ? `Port ${port} is already in use.` : err.message);
    process.exit(1);
  });
  // localhost only: the folder being served is the whole repo, not just the site.
  server.listen(port, "localhost", () => console.log(`Serving on http://localhost:${port}`));
}
