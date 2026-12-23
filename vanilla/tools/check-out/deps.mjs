// deps.mjs <file> <startLine> <endLine>: the names a stretch of a file uses but does not define, and what the rest of
// the file has each as: an import, a function, a const, or a let (which may change: it cannot be handed over by value).
import { Linter } from "eslint";
import globals from "globals";
import { readFileSync } from "node:fs";

const [file, a, b] = [process.argv[2], +process.argv[3], +process.argv[4]];
const src = readFileSync(file, "utf8");
const lines = src.split("\n");
const part = lines.slice(a - 1, b).join("\n");
const restLines = lines.slice(0, a - 1).concat(lines.slice(b));
const rest = restLines.join("\n");
const linter = new Linter();
const options = { languageOptions: { ecmaVersion: "latest", sourceType: "module", globals: globals.browser } };
const msgs = linter.verify(part, { ...options, rules: { "no-undef": "error" } });
const fatal = msgs.filter(m => m.fatal);
if (fatal.length) {
  console.log("PARSE", fatal[0].message, "line", fatal[0].line + a - 1);
  process.exit(1);
}
const names = [...new Set(msgs.filter(m => m.ruleId === "no-undef").map(m => /'(.+?)'/.exec(m.message)[1]))].sort();

// the top-level names of the rest of the file, by kind (the file is Prettier's: a top-level statement starts at column 0,
// the further names of a `const a = 1,\n  b = 2;` chain at column 2)
const kinds = new Map();
let chain = "";
for (const l of restLines) {
  let m;
  if ((m = /^(?:export\s+)?(?:async\s+)?function\s*\*?\s*([\w$]+)/.exec(l))) kinds.set(m[1], "function");
  else if ((m = /^(?:export\s+)?(const|let|var)\s+(.*)$/.exec(l))) {
    chain = m[1];
    const head = m[2];
    const d = /^[{[]([^=]*?)[}\]]\s*=/.exec(head);
    if (d) for (const n of d[1].split(",")) kinds.set(n.trim().split(/\s*:\s*/).pop().split("=")[0].trim(), chain);
    else if (/^[{[]\s*$/.test(head)) chain += "{";
    else kinds.set(/^([\w$]+)/.exec(head)?.[1], chain);
  } else if (chain.endsWith("{") && (m = /^ {2}([\w$]+),?$/.exec(l))) kinds.set(m[1], chain.slice(0, -1));
  else if (chain && !chain.endsWith("{") && (m = /^ {2}([\w$]+)\s*(=|,|;)/.exec(l))) kinds.set(m[1], chain);
  else if (/^\S/.test(l) && !/^[}\])]/.test(l)) chain = "";
}
for (const m of src.matchAll(/^import\s+(?:\*\s+as\s+([\w$]+)|\{([^}]*)\}|([\w$]+))\s+from\s+"([^"]+)";/gms)) {
  const list = m[1] ? [m[1]] : m[3] ? [m[3]] : m[2].split(",").map(s => s.trim()).filter(Boolean);
  for (const n of list) kinds.set(n.split(/\s+as\s+/).pop(), `import ${m[1] ? "* as " + m[1] : n} from "${m[4]}"`);
}
// names the stretch itself assigns to (it would have to be given a setter)
const written = names.filter(n => new RegExp(`(?<![\\w.$])${n.replace(/\$/g, "\\$")}\\s*(=(?!=|>)|\\+\\+|--|[-+*/]=)`).test(part));
// names the stretch defines at its top level that the rest of the file uses
const defined = [];
for (const l of lines.slice(a - 1, b)) {
  const m = /^(?:async\s+)?function\s*\*?\s*([\w$]+)/.exec(l) || /^(?:const|let)\s+([\w$]+)/.exec(l);
  if (m) defined.push(m[1]);
}
const used = defined.filter(n => new RegExp(`(?<![\\w.$])${n.replace(/\$/g, "\\$")}(?![\\w$])`).test(rest));
const out = { imports: [], function: [], const: [], let: [], unknown: [], written, gives: used, keeps: defined.filter(n => !used.includes(n)) };
for (const n of names) {
  const k = kinds.get(n);
  if (!k) out.unknown.push(n);
  else if (k.startsWith("import")) out.imports.push(k);
  else out[k === "var" ? "let" : k].push(n);
}
console.log(JSON.stringify(out));
