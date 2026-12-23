// A picture of any address, to look at: node tools/look.mjs URL FILE.png [--w 1600] [--h 900] [--dpr 1] [--wait 3000] [--do "js run in the page first"]
import { writeFileSync } from "node:fs";
import { chrome, sleep } from "./lib/chrome.mjs";
const [url, file, ...rest] = process.argv.slice(2);
const opt = (name, or) => (rest.includes(`--${name}`) ? rest[rest.indexOf(`--${name}`) + 1] : or);
const c = await chrome();
try {
  const p = await c.page(url, { w: +opt("w", 1600), h: +opt("h", 900), dpr: +opt("dpr", 1) });
  await sleep(+opt("wait", 3000));
  const run = opt("do", "");
  if (run) {
    console.log("->", await p.eval(run));
    await sleep(700);
  }
  writeFileSync(file, Buffer.from(await p.shot(), "base64"));
  if (p.errors.length) console.log("errors in the page:\n" + p.errors.slice(0, 8).join("\n"));
} finally {
  await c.close();
}
