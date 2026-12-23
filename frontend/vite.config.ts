import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import react from "@vitejs/plugin-react";
import type { Connect, Plugin } from "vite";
import { defineConfig } from "vitest/config";

const page = (name: string): string => resolve(import.meta.dirname, name);

/** What is in the pictures, as a short hash: a changed picture gets a new address, hosts keep them for a year. */
function stampOf(dir: string): string {
  const hash = createHash("sha256");
  const files = readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(f => f.isFile())
    .map(f => join(f.parentPath, f.name))
    .sort();
  for (const f of files) hash.update(f.slice(dir.length).replaceAll("\\", "/")).update(readFileSync(f));
  return hash.digest("hex").slice(0, 10);
}

/** /admin and /schedules without the last "/", as the host has them: here the map would answer in their place. */
function pagesBySlash(): Plugin {
  const on = ({ middlewares }: { middlewares: Connect.Server }): void => {
    middlewares.use((req, res, next) => {
      const [, path, query = ""] = /^(\/(?:admin|schedules))(\?.*)?$/.exec(req.url ?? "") ?? [];
      if (path) res.writeHead(302, { Location: `${path}/${query}` }).end();
      else next();
    });
  };
  return { name: "pages-by-slash", configureServer: on, configurePreviewServer: on };
}

export default defineConfig(({ command }) => ({
  define: command === "build" ? { __STAMP__: JSON.stringify(stampOf(page("public/piecesV2"))) } : {},
  // Relative addresses: the site works on any static host and from a subfolder.
  base: "./",
  plugins: [react(), pagesBySlash()],
  build: {
    target: "es2022",
    rollupOptions: {
      input: { index: page("index.html"), admin: page("admin/index.html"), schedules: page("schedules/index.html") },
    },
  },
  test: { include: ["src/**/*.test.ts"], environment: "node", setupFiles: ["tools/ruTests.ts"], maxWorkers: 3 },
}));
