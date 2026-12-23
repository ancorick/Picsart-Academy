import { readFileSync } from "node:fs";
const only = process.argv[2] ? new RegExp(process.argv[2]) : /./;
const cache = new Map();
for (const l of readFileSync("tools/check-out/tsc.txt", "utf8").split("\n")) {
  const m = /^(.+?)\((\d+),(\d+)\): error (TS\d+): (.*)$/.exec(l);
  if (!m || !only.test(m[1])) continue;
  if (!cache.has(m[1])) cache.set(m[1], readFileSync(m[1], "utf8").split("\n"));
  console.log(`${m[1].replace("frontend/", "")}:${m[2]}:${m[3]} ${m[4]} ${m[5].slice(0, 105)}\n      ${cache.get(m[1])[m[2] - 1].trim().slice(0, 150)}`);
}
