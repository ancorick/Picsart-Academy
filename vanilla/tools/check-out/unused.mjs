// unused.mjs: takes out the variables ESLint reports as never used, where taking them out cannot change anything: a
// declared name whose value is made without calling anything (a number, a colour, an array of them, arithmetic).
// The rest are listed, to be looked at by hand.
import { ESLint } from "eslint";
import * as espree from "espree";
import { readFileSync, writeFileSync } from "node:fs";

const eslint = new ESLint();
const results = await eslint.lintFiles(["."]);
const impure = new Set(["CallExpression", "NewExpression", "AwaitExpression", "AssignmentExpression", "UpdateExpression", "YieldExpression", "TaggedTemplateExpression"]);
const pure = node => {
  let ok = true;
  const walk = n => {
    if (!n || typeof n.type !== "string" || !ok) return;
    if (impure.has(n.type)) ok = false;
    // (a function made is not a call: its body is not run here)
    if (n.type === "ArrowFunctionExpression" || n.type === "FunctionExpression") return;
    for (const k of Object.keys(n)) {
      const v = n[k];
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v.type === "string") walk(v);
    }
  };
  walk(node);
  return ok;
};
let removed = 0;
const left = [];
for (const r of results) {
  const msgs = r.messages.filter(m => m.ruleId === "no-unused-vars");
  if (!msgs.length) continue;
  let src = readFileSync(r.filePath, "utf8");
  const ast = espree.parse(src, { ecmaVersion: "latest", sourceType: "module", range: true, loc: true });
  const cuts = [];
  const visit = (n, parent) => {
    if (!n || typeof n.type !== "string") return;
    if (n.type === "VariableDeclaration") {
      const dead = n.declarations.filter(
        d => d.id.type === "Identifier" && msgs.some(m => m.line === d.id.loc.start.line && m.column === d.id.loc.start.column + 1),
      );
      const safe = dead.filter(d => !d.init || pure(d.init));
      for (const d of dead) if (!safe.includes(d)) left.push(`${r.filePath}:${d.id.loc.start.line} ${d.id.name} (its value calls something)`);
      const inLoopHead = parent && /^For/.test(parent.type) && (parent.init === n || parent.left === n);
      if (safe.length && !inLoopHead) {
        if (safe.length === n.declarations.length) cuts.push([n.range[0], n.range[1]]);
        else
          for (const d of safe) {
            const k = n.declarations.indexOf(d);
            // (with the comma after it; the last one: with the comma before it)
            if (k < n.declarations.length - 1) cuts.push([d.range[0], n.declarations[k + 1].range[0]]);
            else cuts.push([n.declarations[k - 1].range[1], d.range[1]]);
          }
      }
    }
    for (const k of Object.keys(n)) {
      const v = n[k];
      if (Array.isArray(v)) v.forEach(c => visit(c, n));
      else if (v && typeof v.type === "string") visit(v, n);
    }
  };
  visit(ast, null);
  // (two neighbours taken out of one chain may overlap: merged)
  cuts.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const c of cuts) {
    const last = merged[merged.length - 1];
    if (last && c[0] <= last[1]) last[1] = Math.max(last[1], c[1]);
    else merged.push([...c]);
  }
  for (const [a, b] of merged.reverse()) {
    src = src.slice(0, a) + src.slice(b);
    removed++;
  }
  if (merged.length) writeFileSync(r.filePath, src);
  for (const m of msgs) {
    const handled = left.some(l => l.startsWith(`${r.filePath}:${m.line} `));
    if (!handled && !/is assigned a value but never used/.test(m.message)) left.push(`${r.filePath}:${m.line} ${m.message}`);
  }
}
console.log(`removed ${removed} stretches`);
for (const l of left) console.log("left:", l.split("AI-office")[1] || l);
