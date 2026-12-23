/* global process, URL, console */
// The built site (frontend/dist: npm run build in frontend/ first, and again after new pictures) and the preview of the robot's walk (/walk/) on one local address:
//   node robots/master3d/tools/serve.mjs [port]
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname, resolve, dirname, sep } from "node:path";
import { fileURLToPath } from "node:url";

const M3D = resolve(dirname(fileURLToPath(import.meta.url)), ".."),
  SITE = resolve(M3D, "..", "..", "frontend", "dist"),
  WALK = join(M3D, "preview"),
  PORT = Number(process.argv[2]) || 5173;
const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".webp": "image/webp",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};
createServer(async (q, r) => {
  try {
    let p = decodeURIComponent(new URL(q.url, "http://x").pathname);
    if (p === "/walk") return void r.writeHead(302, { Location: "/walk/" }).end();
    if (p.endsWith("/")) p += "index.html";
    const root = p.startsWith("/walk/") ? WALK : SITE,
      f = resolve(root, "." + (root === WALK ? p.slice(5) : p));
    if (!f.startsWith(root + sep)) throw 0;
    const b = await readFile(f);
    r.writeHead(200, {
      "Content-Type": TYPES[extname(f)] || "application/octet-stream",
      "Cache-Control": "no-store",
    }).end(b);
  } catch {
    r.writeHead(404).end("404");
  }
}).listen(PORT, "127.0.0.1", () => console.log(`http://localhost:${PORT}/  http://localhost:${PORT}/walk/`));
