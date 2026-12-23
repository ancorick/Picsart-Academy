// The robots' pictures pixel by pixel against the old site's (../vanilla/frontend/v2/pictures.js, dress.js) in a headless Chrome:
// node src/view/robots/compare.mjs [from] [to] [first pages of the map]. The first looks are the wardrobe's whole ones,
// after them dealt ones. same: the wardrobe's pictures; shader: the map's sum done on the processor; cell: close cells.
import { createServer } from "node:http";
import { createServer as vite } from "vite";
import { chrome, NEW, OLD_SITE, serve } from "../../../tools/lib/chrome.mjs";

const [from = "0", to = "21", pages = "18"] = process.argv.slice(2);
const old = await serve({ old: OLD_SITE });
// (the page is of another port: the old files have to be let into it)
const open = createServer(async (q, r) => {
  const a = await fetch(old.base + q.url);
  r.writeHead(a.status, { "Content-Type": a.headers.get("content-type") ?? "", "Access-Control-Allow-Origin": "*" });
  r.end(Buffer.from(await a.arrayBuffer()));
});
await new Promise((ok) => open.listen(0, "127.0.0.1", ok));
const site = await vite({ root: NEW, server: { port: 5390, hmr: false, watch: null }, logLevel: "error" });
await site.listen();
const c = await chrome();
let bad = true;
try {
  const p = await c.page(`${site.resolvedUrls.local[0]}dev/robots.html?still&pages=${pages}`, {
    before: "const I = Image; window.Image = function () { const i = new I(); i.crossOrigin = 'anonymous'; return i; };",
  });
  await p.until("!!window.compare");
  const got = await p.eval(`compare("http://127.0.0.1:${open.address().port}/old", ${from}, ${to})`);
  for (const [k, s] of Object.entries({ ...got.same, shader: got.shader, cell: got.cell }))
    console.log(`${k}: ${s.pictures} pictures, worst ${s.worst} of 255, over 2: ${s.over2} px`, ...s.shapes);
  console.log(...got.log, ...p.errors.slice(0, 5));
  bad = [got.same.half, got.same.full, got.shader, got.cell].some((s) => !s.pictures || s.over2 || s.shapes.length);
} finally {
  await c.close();
  await site.close();
  old.close();
  open.close();
  open.closeAllConnections();
}
process.exit(+bad);
