// The published service in one file, dist/service.mjs, for the host's function (../../api/service.mjs).  npm run build
import { build } from "esbuild";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
await build({
  entryPoints: [join(root, "vercel.ts")],
  outfile: join(root, "dist/service.mjs"),
  bundle: true,
  platform: "node",
  target: "node24",
  format: "esm",
  // (packages written the old way ask for Node's own modules by `require`; pg asks for one it can do without)
  banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' },
  external: ["pg-native"],
});
