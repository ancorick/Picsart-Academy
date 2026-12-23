// move.mjs <spec.json>: moves a stretch of frontend/v2/app.js (from the line `from` up to the line `to`, not included)
// into a module of its own, by the scopes of the code (eslint-scope), not by its text:
// - what the stretch uses of app.js's own (its lets, consts, functions) it reads and changes as app.<name>: app.js
//   shares them on the object `app` of state.js (getters, and setters for what the module changes);
// - what it uses of app.js's imports it imports itself, from the same modules;
// - what app.js (or the shared object) still uses of the stretch the module exports, and app.js imports;
// - what the stretch runs as the page starts (its statements, and the values that need app.js) goes into
//   setup<Name>(), called where the stretch was, so it all happens in the same order as before.
import * as espree from "espree";
import { analyze } from "eslint-scope";
import { readFileSync, writeFileSync } from "node:fs";

const spec = JSON.parse(readFileSync(process.argv[2], "utf8"));
const APP = "frontend/v2/app.js";
const src = readFileSync(APP, "utf8");
const parse = s => espree.parse(s, { ecmaVersion: "latest", sourceType: "module", range: true, loc: true, comment: true });
const ast = parse(src);
const scopes = analyze(ast, { ecmaVersion: 2022, sourceType: "module" });
const mod = scopes.globalScope.childScopes[0];

const lineStart = text => {
  const k = src.indexOf("\n" + text);
  if (k < 0 || src.indexOf("\n" + text, k + 1) >= 0) throw new Error(`not once: ${text}`);
  return k + 1;
};
const A = lineStart(spec.from),
  B = lineStart(spec.to);
const inBlock = n => n.range[0] >= A && n.range[1] <= B;
const stmts = ast.body.filter(inBlock);
for (const s of ast.body) if (s.range[0] < B && s.range[1] > A && !inBlock(s)) throw new Error(`a statement crosses the edge at ${s.loc.start.line}`);

// ---- a let declared in the stretch and changed outside it stays in app.js: its declaration is taken out of the
// stretch and put before it (then the stretch is looked at again)
{
  const stay = [];
  for (const v of mod.variables) {
    const def = v.defs[0];
    if (!def || def.type !== "Variable" || def.parent.kind === "const" || !inBlock(def.name)) continue;
    if (v.references.some(r => !inBlock(r.identifier) && r.isWrite())) stay.push(def);
  }
  if (stay.length) {
    let s = src;
    const lines = [];
    // (per declaration: the declarators that stay in the stretch written again, the others moved before it)
    for (const decl of [...new Set(stay.map(d => d.parent))].sort((a, b) => b.range[0] - a.range[0])) {
      const go = new Set(stay.filter(d => d.parent === decl).map(d => d.node));
      for (const d of decl.declarations) if (go.has(d)) lines.push(`let ${src.slice(d.range[0], d.range[1])};`);
      const keep = decl.declarations.filter(d => !go.has(d));
      const repl = keep.length ? `${decl.kind} ${keep.map(d => src.slice(d.range[0], d.range[1])).join(",\n  ")};` : "";
      // (the comment at the end of its line goes with the declarations moved, when all of them go)
      const tail = /^[ \t]*\/\/[^\n]*/.exec(s.slice(decl.range[1]));
      const end = decl.range[1] + (!repl && tail ? tail[0].length : 0);
      if (!repl && tail) lines[lines.length - 1] += tail[0];
      s = s.slice(0, decl.range[0]) + repl + s.slice(end + (!repl && s[end] === "\n" ? 1 : 0));
    }
    s = s.slice(0, A) + `// (of ${spec.file}, changed by app.js too)\n` + lines.join("\n") + "\n" + s.slice(A);
    // (the stretch now starts after them)
    writeFileSync(APP, s);
    const { spawnSync } = await import("node:child_process");
    const r = spawnSync(process.execPath, [process.argv[1], process.argv[2]], { stdio: "inherit" });
    process.exit(r.status);
  }
}
// ---- what each name of app.js's module scope is, and where it is used
const shared = new Map(); // name -> { write }
const imports = new Map(); // source -> Set of specifier texts
const exported = new Set();
const blockNames = new Map(); // name -> variable (declared in the stretch)
const edits = []; // [start, end, text] in src
for (const v of mod.variables) {
  const def = v.defs[0];
  if (!def) continue;
  const declIn = def.type !== "ImportBinding" && inBlock(def.name);
  const refsIn = v.references.filter(r => inBlock(r.identifier));
  const refsOut = v.references.filter(r => !inBlock(r.identifier));
  if (def.type === "ImportBinding") {
    if (!refsIn.length) continue;
    const decl = def.parent,
      sp = def.node;
    const text =
      sp.type === "ImportNamespaceSpecifier" ? `* as ${v.name}` : sp.type === "ImportDefaultSpecifier" ? `default as ${v.name}` : sp.imported.name === v.name ? v.name : `${sp.imported.name} as ${v.name}`;
    const from = decl.source.value;
    (imports.get(from) || imports.set(from, new Set()).get(from)).add(text);
    continue;
  }
  if (declIn) {
    blockNames.set(v.name, v);
    if (refsOut.length) {
      if (refsOut.some(r => r.isWrite() && !(r.init && inBlock(r.identifier))))
        throw new Error(`${v.name} is declared in the stretch and changed outside it: share it by hand`);
      exported.add(v.name);
    }
    continue;
  }
  if (!refsIn.length) continue;
  const write = refsIn.some(r => r.isWrite());
  if (write && def.kind === "const") throw new Error(`${v.name}: a const written`);
  shared.set(v.name, { write: write || (shared.get(v.name) || {}).write });
  for (const r of refsIn) {
    const id = r.identifier;
    edits.push([id.range[0], id.range[1], `app.${v.name}`]);
  }
}
// (a shorthand property { world } of a shared name: world: app.world)
const visit = (n, f) => {
  if (!n || typeof n.type !== "string") return;
  f(n);
  for (const k of Object.keys(n)) {
    if (k === "parent") continue;
    const v = n[k];
    if (Array.isArray(v)) v.forEach(c => visit(c, f));
    else if (v && typeof v.type === "string") visit(v, f);
  }
};
for (const s of stmts)
  visit(s, n => {
    if (n.type === "Property" && n.shorthand && n.value.type === "Identifier" && shared.has(n.value.name)) {
      const e = edits.find(e => e[0] === n.value.range[0]);
      if (e) e[2] = `${n.key.name}: app.${n.value.name}`;
    }
  });
const textOf = (a, b) => {
  let out = "",
    at = a;
  for (const [s, e, t] of edits.filter(e => e[0] >= a && e[1] <= b).sort((x, y) => x[0] - y[0])) {
    out += src.slice(at, s) + t;
    at = e;
  }
  return out + src.slice(at, b);
};

// ---- the stretch, statement by statement: what stays at the module's top and what waits for setup()
const usesNames = (n, names) => {
  let hit = false;
  visit(n, c => {
    if (c.type === "Identifier" && names.has(c.name)) hit = true;
  });
  return hit;
};
const fnNames = new Set(stmts.filter(s => s.type === "FunctionDeclaration").map(s => s.id.name));
const later = new Set(); // names given their value in setup()
const top = [],
  setup = [];
let prevEnd = A;
// (a statement with the comment at the end of its line: the comment goes with it)
const endOf = s => {
  const m = /^[ \t]*\/\/[^\n]*/.exec(src.slice(s.range[1]));
  return m ? s.range[1] + m[0].length : s.range[1];
};
for (const s0 of stmts) {
  const lead = textOf(prevEnd, s0.range[0]); // its comments
  const s = { ...s0, range: [s0.range[0], endOf(s0)] };
  prevEnd = s.range[1];
  const ex = names => (names.some(n => exported.has(n)) ? "export " : "");
  if (s.type === "FunctionDeclaration") {
    top.push(lead + ex([s.id.name]) + textOf(s.range[0], s.range[1]));
    continue;
  }
  if (s.type === "VariableDeclaration") {
    const names = [];
    for (const d of s.declarations) visit(d.id, c => c.type === "Identifier" && names.push(c.name));
    const needs = s.declarations.some(d => d.init && (shared.size && usesNames(d.init, new Set([...shared.keys()])) || usesNames(d.init, fnNames) || usesNames(d.init, later) || usesNames(d.init, new Set(["app"]))));
    if (!needs) {
      top.push(lead + ex(names) + textOf(s.range[0], s.range[1]));
      continue;
    }
    names.forEach(n => later.add(n));
    top.push(`\n${ex(names)}let ${names.join(", ")};`);
    const parts = s.declarations
      .filter(d => d.init)
      .map(d => {
        const id = textOf(d.id.range[0], d.id.range[1]),
          init = textOf(d.init.range[0], d.init.range[1]);
        return d.id.type === "ObjectPattern" ? `({ ${id.slice(1, -1).trim()} } = ${init});` : `${id} = ${init};`;
      });
    setup.push(lead + parts.join("\n"));
    continue;
  }
  setup.push(lead + textOf(s.range[0], s.range[1]));
}
const setupName = `setup${spec.name}`;
const importLines = shared.size ? [`import { app } from "./state.js";`] : [];
for (const [from, set] of imports) {
  const list = [...set],
    ns = list.find(t => t.startsWith("* as")),
    def = list.find(t => t.startsWith("default as"));
  if (ns) importLines.push(`import ${ns} from "${from}";`);
  if (def) importLines.push(`import ${def.slice(11)} from "${from}";`);
  const named = list.filter(t => t !== ns && t !== def);
  if (named.length) importLines.push(`import { ${named.join(", ")} } from "${from}";`);
}
let out = `${spec.header.trim()}\n${importLines.join("\n")}\n\n${top.join("").trim()}\n`;
if (setup.length) out += `\n// (what the stretch did as the page started, called by app.js where it was)\nexport function ${setupName}() {\n${setup.join("").trim()}\n}\n`;
writeFileSync(`frontend/v2/${spec.file}`, out);

// ---- app.js: the stretch out, its setup called in its place, its exports imported, the shared names given to app
let rest = src.slice(0, A) + (setup.length ? `// ${spec.title}: ${spec.file}\n${setupName}();\n` : `// ${spec.title}: ${spec.file}\n`) + src.slice(B);
const wanted = [...exported, ...(setup.length ? [setupName] : [])];
const marker = 'import { share } from "./state.js";\n';
if (!rest.includes(marker)) rest = rest.replace(/^(import [^;]+;\n)(?![\s\S]*^import )/m, `$1${marker}`);
if (wanted.length) rest = rest.replace(marker, `${marker}import { ${wanted.join(", ")} } from "./${spec.file}";\n`);
// the shared names: one share({...}) after the imports, kept in order of the name
const SHARE = /\nshare\(\{\n([\s\S]*?)\n\}\);\n/;
const have = new Map();
const m = SHARE.exec(rest);
if (m) for (const l of m[1].split("\n")) { const k = /^\s*(\w+):/.exec(l); if (k) have.set(k[1], l.includes("=>") && l.includes("= v") ? "rw" : "r"); }
for (const [n, { write }] of shared) if (!have.has(n) || (write && have.get(n) === "r")) have.set(n, write ? "rw" : "r");
const body = [...have.keys()].sort((a, b) => a.localeCompare(b)).map(n => (have.get(n) === "rw" ? `  ${n}: [() => ${n}, v => (${n} = v)],` : `  ${n}: () => ${n},`)).join("\n");
const block = `\nshare({\n${body}\n});\n`;
if (m) rest = rest.replace(SHARE, block);
else {
  const lastImport = [...rest.matchAll(/^import [\s\S]*?;\n/gm)].pop();
  const at = lastImport.index + lastImport[0].length;
  rest = rest.slice(0, at) + `// what the modules beside app.js read of it, and change (state.js)` + block + rest.slice(at);
}
writeFileSync(APP, rest);

// ---- imports app.js no longer uses: taken out
const ast2 = parse(rest),
  mod2 = analyze(ast2, { ecmaVersion: 2022, sourceType: "module" }).globalScope.childScopes[0];
const dead = mod2.variables.filter(v => v.defs[0] && v.defs[0].type === "ImportBinding" && !v.references.length).map(v => v.defs[0]);
let fixed = rest;
for (const decl of [...new Set(dead.map(d => d.parent))].sort((a, b) => b.range[0] - a.range[0])) {
  const gone = new Set(dead.filter(d => d.parent === decl).map(d => d.node));
  const keep = decl.specifiers.filter(s => !gone.has(s));
  const text = fixed.slice(decl.range[0], decl.range[1]);
  let repl = "";
  if (keep.length) {
    const ns = keep.find(s => s.type === "ImportNamespaceSpecifier"),
      df = keep.find(s => s.type === "ImportDefaultSpecifier"),
      named = keep.filter(s => s.type === "ImportSpecifier").map(s => (s.imported.name === s.local.name ? s.local.name : `${s.imported.name} as ${s.local.name}`));
    repl = ns ? `import * as ${ns.local.name} from "${decl.source.value}";` : `import ${[df && df.local.name, named.length && `{ ${named.join(", ")} }`].filter(Boolean).join(", ")} from "${decl.source.value}";`;
  }
  const end = repl ? decl.range[1] : decl.range[1] + (fixed[decl.range[1]] === "\n" ? 1 : 0);
  fixed = fixed.slice(0, decl.range[0]) + repl + fixed.slice(end);
  void text;
}
writeFileSync(APP, fixed);
console.log(`${spec.file}: ${stmts.length} statements, ${top.length} at its top, ${setup.length} in ${setup.length ? setupName : "-"}; shared ${shared.size}: ${[...shared].map(([n, s]) => n + (s.write ? "(rw)" : "")).join(" ")}; exported: ${[...exported].join(" ")}; imports from ${imports.size} modules`);
