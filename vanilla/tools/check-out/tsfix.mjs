// tsfix.mjs: writes down two kinds of type the checker cannot work out by itself, in the files it reports errors in
// (tools/check-out/tsc.txt), only round the places it reports:
//   1. the rows of a `for (const [a, b] of [[..], [..]])` list, as a list of tuples (each column's type from its rows);
//   2. a function that takes a pair as `([x, y]) => ...`: its parameter is an array.
import * as espree from "espree";
import { readFileSync, writeFileSync } from "node:fs";

const errs = new Map(); // file -> [{ line, col, code }]
for (const l of readFileSync("tools/check-out/tsc.txt", "utf8").split("\n")) {
  const m = /^(.+?)\((\d+),(\d+)\): error (TS\d+)/.exec(l);
  if (m) (errs.get(m[1]) || errs.set(m[1], []).get(m[1])).push({ line: +m[2], col: +m[3], code: m[4] });
}
const isNum = n =>
  (n.type === "Literal" && typeof n.value === "number") ||
  (n.type === "UnaryExpression" && n.operator === "-" && isNum(n.argument)) ||
  (n.type === "BinaryExpression" && ["-", "*", "/"].includes(n.operator));
const typeOf = n => {
  if (!n) return "undefined";
  if (isNum(n)) return "number";
  if (n.type === "Literal") return n.value === null ? "null" : typeof n.value === "string" ? "string" : typeof n.value === "boolean" ? "boolean" : "any";
  if (n.type === "TemplateLiteral") return "string";
  if (n.type === "ArrayExpression") {
    const kinds = new Set(n.elements.map(typeOf));
    if (kinds.size === 1 && !kinds.has("any")) return `${[...kinds][0].includes("|") ? `(${[...kinds][0]})` : [...kinds][0]}[]`;
    return "any[]";
  }
  if (n.type === "ArrowFunctionExpression" || n.type === "FunctionExpression") return "Function";
  return "any";
};
const rowsOf = n =>
  n.type === "ArrayExpression" && n.elements.length && n.elements.every(e => e && e.type === "ArrayExpression")
    ? n.elements
    : n.type === "ConditionalExpression" && rowsOf(n.consequent) && rowsOf(n.alternate)
      ? [...rowsOf(n.consequent), ...rowsOf(n.alternate)]
      : null;
let done = 0;
for (const [file, list] of errs) {
  let src = readFileSync(file, "utf8");
  const ast = espree.parse(src, { ecmaVersion: "latest", sourceType: "module", range: true, loc: true });
  const within = n => list.some(e => e.line >= n.loc.start.line && e.line <= n.loc.end.line);
  const ins = []; // [position, text]
  const visit = (n, parent) => {
    if (!n || typeof n.type !== "string") return;
    if (n.type === "ForOfStatement" && within(n)) {
      const rows = rowsOf(n.right);
      if (rows) {
        const width = Math.max(...rows.map(r => r.elements.length));
        const cols = [];
        for (let k = 0; k < width; k++) {
          const kinds = new Set(rows.map(r => typeOf(r.elements[k])));
          cols.push(kinds.has("any") ? "any" : [...kinds].join(" | "));
        }
        ins.push([n.right.range[0], `/** @type {[${cols.join(", ")}][]} */ (`], [n.right.range[1], ")"]);
      }
    }
    const fn = n.type === "ArrowFunctionExpression" || n.type === "FunctionExpression" || n.type === "FunctionDeclaration";
    const named = n.type === "FunctionDeclaration" || (parent && parent.type === "VariableDeclarator" && parent.init === n);
    if (fn && named && n.params.some(p => p.type === "ArrayPattern")) {
      const before = src.slice(0, n.range[0]).trimEnd();
      if (!before.endsWith("*/")) {
        const tags = n.params.map((p, k) =>
          p.type === "ArrayPattern" ? `@param {any[]} p${k}` : p.type === "Identifier" ? `@param {any} ${p.name}` : p.type === "AssignmentPattern" && p.left.type === "Identifier" ? `@param {any} [${p.left.name}]` : `@param {any} p${k}`,
        );
        ins.push([n.range[0], `/** ${tags.join(" ")} */ `]);
      }
    }
    for (const k of Object.keys(n)) {
      const v = n[k];
      if (Array.isArray(v)) v.forEach(c => visit(c, n));
      else if (v && typeof v.type === "string") visit(v, n);
    }
  };
  visit(ast, null);
  // (from the end, so the places before stay where they are; at the same place the closing bracket goes first)
  ins.sort((a, b) => b[0] - a[0] || (a[1] === ")" ? 1 : -1));
  for (const [at, text] of ins) src = src.slice(0, at) + text + src.slice(at);
  if (ins.length) {
    writeFileSync(file, src);
    done += ins.length;
    console.log(file, ins.length);
  }
}
console.log("written:", done);
