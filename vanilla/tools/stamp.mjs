// The build step on Netlify (netlify.toml) and Vercel (vercel.json): stamps every script and stylesheet address with
// the deploy's version, so a browser never mixes a new page with scripts it kept from an older deploy (Safari on
// iPhone held on to old modules). Rewrites the published copy only, in the host's build folder; the files in the
// repository stay as they are, and the
// site still runs without this step (locally: npx serve frontend). Usage: node tools/stamp.mjs <site folder>.
//   in pages:   src="v2/app.js"  ->  src="v2/app.js?v=<version>", the same for href="....css"
//   in scripts: from "./sofa.js" / import "../house-floor.js"  ->  ...js?v=<version>
// Every module gets the same stamp, so each is still loaded once.
// The main page also gets a <link rel="modulepreload"> for every module its scripts import, at any depth: the browser
// then asks for all of them at once instead of finding each only when the one importing it has come (some five round
// trips), and compiles them while the rest arrive (a visit again on a phone: 3.0 s -> 2.3 s to the map).
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, extname, posix } from "node:path";

const root = process.argv[2] || ".";
// the commit: Netlify's COMMIT_REF, Vercel's VERCEL_GIT_COMMIT_SHA (else the time of the build)
const version = (process.env.COMMIT_REF || process.env.VERCEL_GIT_COMMIT_SHA || Date.now().toString(36)).slice(0, 10);
const pages = ["index.html", "schedules/index.html", "admin/index.html"];
const scripts = [".", "v2", "schedules", "admin"].flatMap(dir =>
  readdirSync(join(root, dir))
    .filter(f => extname(f) === ".js")
    .map(f => join(dir, f)),
);

let changed = 0;
const stamp = (file, re, fix) => {
  const path = join(root, file),
    before = readFileSync(path, "utf8"),
    after = before.replace(re, fix);
  if (after !== before) {
    writeFileSync(path, after);
    changed++;
  }
};
// not stamped: other sites' addresses and Vercel's own (/_vercel/insights/script.js, the analytics script)
for (const f of pages)
  stamp(
    f,
    /\b(src|href)="((?!https?:|data:|\/\/|\/_vercel\/)[^"?#]+\.(?:js|css))"/g,
    (_, a, u) => `${a}="${u}?v=${version}"`,
  );
for (const f of scripts)
  stamp(
    f,
    /\b(from|import)(\s*)(["'])(\.{1,2}\/[^"'?#]+\.js)\3/g,
    (_, k, sp, q, u) => `${k}${sp}${q}${u}?v=${version}${q}`,
  );

// the main page's modules, in the order they are found from its scripts
{
  const page = join(root, "index.html"),
    html = readFileSync(page, "utf8"),
    found = [],
    seen = new Set();
  const visit = file => {
    if (seen.has(file)) return;
    seen.add(file);
    found.push(file);
    const code = readFileSync(join(root, file), "utf8");
    for (const m of code.matchAll(/\b(?:from|import)\s*["'](\.{1,2}\/[^"'?#]+\.js)(?:\?[^"']*)?["']/g))
      visit(posix.normalize(posix.join(posix.dirname(file), m[1])));
  };
  for (const m of html.matchAll(/<script type="module" src="([^"?#]+\.js)(?:\?[^"]*)?"/g)) visit(posix.normalize(m[1]));
  const links = found.map(f => `<link rel="modulepreload" href="${f}?v=${version}">`).join("\n");
  if (found.length && !html.includes('rel="modulepreload"')) {
    writeFileSync(page, html.replace("</head>", `${links}\n</head>`));
    console.log(`index.html: ${found.length} modules preloaded`);
  }
}
console.log(`stamped ${changed} files with v=${version}`);
