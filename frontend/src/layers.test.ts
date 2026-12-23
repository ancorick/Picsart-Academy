// Who may import whom (ARCHITECTURE.md, "Layers"), read from the files themselves.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const SRC = import.meta.dirname;

/** What a file of each layer may import of src/, its own layer included. */
const MAY: Record<string, readonly string[]> = {
  config: ["config"],
  office: ["config", "office"],
  sim: ["config", "office", "sim"],
  events: ["config", "office", "sim", "events"],
  view: ["config", "office", "sim", "events", "view"],
  scene: ["config", "office", "sim", "events", "view", "scene"],
  ui: ["config", "office", "sim", "events", "view", "ui"],
  app: ["config", "office", "sim", "events", "view", "scene", "ui", "app"],
  pages: ["config", "events", "pages"],
};
/** The one thing beside its layers a file may ask for: the management page shows the characters it dresses. */
const BESIDE: Record<string, readonly string[]> = { "pages/admin/characters/Robot.tsx": ["../../../view/robots/picture"] };
const DRAWING = new Set(["scene", "ui", "app", "pages"]);
const PURE = new Set(["config", "office", "sim"]);
const THREE_OR_REACT = /^(three|react|react-dom|postprocessing|@react-three)(\/|$)/;
// the browser's own things, and what gives another answer each time it is asked
const GLOBALS = new Set(["window", "document", "localStorage", "sessionStorage", "location", "navigator", "performance"]);

interface Source {
  name: string; // from src/, with "/"
  layer: string;
  test: boolean;
  tree: ts.SourceFile;
}

const files: Source[] = readdirSync(SRC, { recursive: true, encoding: "utf8" })
  .map(f => f.replaceAll("\\", "/"))
  .filter(f => /\.tsx?$/.test(f) && f.includes("/"))
  .map(name => ({
    name,
    layer: name.split("/")[0] ?? "",
    test: /\.(test|testkit)\.tsx?$|\/testkit\.ts$/.test(name),
    tree: ts.createSourceFile(name, readFileSync(join(SRC, name), "utf8"), ts.ScriptTarget.ES2023, true),
  }));

function walk(node: ts.Node, see: (n: ts.Node) => void): void {
  see(node);
  node.forEachChild(c => walk(c, see));
}

/** Everything a file asks for: import, export from, import(), new URL("x", import.meta.url), types too. */
function asks(tree: ts.SourceFile): string[] {
  const out: string[] = [];
  walk(tree, n => {
    if ((ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) && n.moduleSpecifier && ts.isStringLiteral(n.moduleSpecifier)) out.push(n.moduleSpecifier.text);
    else if (ts.isImportTypeNode(n) && ts.isLiteralTypeNode(n.argument) && ts.isStringLiteral(n.argument.literal)) out.push(n.argument.literal.text);
    else if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const [what] = n.arguments;
      if (what && ts.isStringLiteral(what)) out.push(what.text);
    } else if (ts.isNewExpression(n) && n.expression.getText(tree) === "URL" && n.arguments?.[1]?.getText(tree) === "import.meta.url") {
      const what = n.arguments[0];
      if (what && ts.isStringLiteral(what)) out.push(what.text);
    }
  });
  return out;
}

/** The layer a relative address leads to; "..": out of src/; null: a package. */
function layerOf(from: string, what: string): string | null {
  if (!what.startsWith(".")) return null;
  const to = relative(SRC, resolve(SRC, dirname(from), what)).replaceAll("\\", "/");
  return to.split("/")[0] ?? null;
}

/** The words of the browser and of chance a file uses, with their lines. */
function impure(tree: ts.SourceFile): string[] {
  const out: string[] = [];
  const say = (n: ts.Node, word: string): void => void out.push(`${word}:${tree.getLineAndCharacterOfPosition(n.getStart(tree)).line + 1}`);
  walk(tree, n => {
    if (ts.isPropertyAccessExpression(n)) {
      const text = n.getText(tree);
      if (text === "Date.now" || text === "Math.random") say(n, text);
    } else if (ts.isNewExpression(n) && n.expression.getText(tree) === "Date" && !n.arguments?.length) say(n, "new Date()");
    else if (ts.isIdentifier(n) && GLOBALS.has(n.text) && isRead(n)) say(n, n.text);
  });
  return out;
}

/** The name stands for the global: it is not a field's, a parameter's or a type's name of the same spelling. */
function isRead(n: ts.Identifier): boolean {
  const p = n.parent;
  if (ts.isPropertyAccessExpression(p)) return p.expression === n;
  if (ts.isPropertyAssignment(p)) return p.initializer === n;
  return !(ts.isPropertySignature(p) || ts.isPropertyDeclaration(p) || ts.isParameter(p) || ts.isVariableDeclaration(p) || ts.isBindingElement(p) || ts.isTypeReferenceNode(p) || ts.isMethodDeclaration(p) || ts.isTypeOfExpression(p));
}

describe("layers", () => {
  it("the reader sees every way of asking, and the globals alone", () => {
    const of = (text: string): ts.SourceFile => ts.createSourceFile("x.ts", text, ts.ScriptTarget.ES2023, true);
    expect(asks(of(`import a from "./a"; import type { B } from "./b"; export * from "./c"; import "./d"; const e = import("./e"); type F = import("./f").F; new Worker(new URL("./g.ts", import.meta.url)); // import "./no"`))).toEqual(["./a", "./b", "./c", "./d", "./e", "./f", "./g.ts"]);
    expect(layerOf("ui/map/Minimap.tsx", "../../scene/place")).toBe("scene");
    expect(layerOf("ui/map/Minimap.tsx", "three")).toBeNull();
    expect(layerOf("ui/map/Minimap.tsx", "../../../reference/src/app")).toBe("..");
    expect(impure(of(`const t = Date.now(), r = Math.random(), d = new Date(), e = new Date(5);\nwindow.x = page.location; const q = { location: 1 }; f(performance); interface P { document: D }`))).toEqual(["Date.now:1", "Math.random:1", "new Date():1", "window:2", "performance:2"]);
  });

  it("every folder of src/ is a layer", () => {
    expect(files.length).toBeGreaterThan(100);
    expect([...new Set(files.map(f => f.layer))].filter(l => !MAY[l])).toEqual([]);
  });

  it("a file imports from its own layer or one to the left; scene and ui never each other", () => {
    // (a test may read what lies outside: the old site, the pictures)
    const wrong = files.flatMap(f => asks(f.tree).filter(w => ![...(MAY[f.layer] ?? []), ...(f.test ? [".."] : [])].includes(layerOf(f.name, w) ?? f.layer) && !BESIDE[f.name]?.includes(w)).map(w => `${f.name} -> ${w}`));
    expect(wrong).toEqual([]);
  });

  it("three and react only where things are drawn", () => {
    const wrong = files.filter(f => !DRAWING.has(f.layer) && !f.test).flatMap(f => asks(f.tree).filter(w => THREE_OR_REACT.test(w)).map(w => `${f.name} -> ${w}`));
    expect(wrong).toEqual([]);
  });

  it("config, office and sim know no browser, no clock and no chance", () => {
    const wrong = files.filter(f => PURE.has(f.layer) && !f.test).flatMap(f => impure(f.tree).map(w => `${f.name} ${w}`));
    expect(wrong).toEqual([]);
  });

  it("nobody imports a test", () => {
    const wrong = files.filter(f => !f.test).flatMap(f => asks(f.tree).filter(w => /\.(test|testkit)$|\/testkit$/.test(w)).map(w => `${f.name} -> ${w}`));
    expect(wrong).toEqual([]);
  });

  it("no check of the types is switched off", () => {
    const wrong = files.filter(f => /@ts-(nocheck|ignore)/.test(f.tree.text)).map(f => f.name);
    expect(wrong).toEqual([]);
  });
});
