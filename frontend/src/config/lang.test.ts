// Is every Russian word of the site and of its service one that English knows.
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import ts from "typescript";
import { describe, expect, it, vi } from "vitest";
import { EN, PLURALS } from "./en";
import { ITEM_TYPES } from "./plan/items";

const SRC = resolve(import.meta.dirname, ".."),
  SERVICE = resolve(SRC, "../../backend"),
  RUSSIAN = /[а-яё]/i;
const list = (dir: string): string[] =>
  readdirSync(dir, { recursive: true, encoding: "utf8" })
    .map((f) => f.replaceAll("\\", "/"))
    .filter((f) => /\.tsx?$/.test(f) && !/\.test\.|testkit/.test(f));

/** Every Russian text of a file, its parts as {0}, and what function it is given to. */
function texts(file: string): { text: string; to: string }[] {
  const out: { text: string; to: string }[] = [],
    tree = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.ES2023, true);
  const see = (n: ts.Node): void => {
    let text = "";
    if (ts.isStringLiteralLike(n) || ts.isJsxText(n)) text = n.text;
    else if (ts.isTemplateExpression(n)) text = n.templateSpans.reduce((s, q, k) => `${s}{${k}}${q.literal.text}`, n.head.text);
    if (RUSSIAN.test(text) && text.length > 1)
      out.push({ text: text.trim(), to: ts.isCallExpression(n.parent) ? n.parent.expression.getText() : "" });
    n.forEachChild(see);
  };
  see(tree);
  return out;
}

describe("the two languages", () => {
  it("no word of the site is written past tr()", () => {
    const own = new Set(["config/en.ts", "config/lang.ts", "config/plan/items.ts"]),
      past = list(SRC)
        .filter((f) => !own.has(f))
        .flatMap((f) => texts(join(SRC, f)).filter((t) => t.to !== "tr" && t.to !== "ru").map((t) => `${f}: ${t.text}`));
    // (the languages' own names, and the word beside a floor's number, which stands on its other side)
    expect(past).toEqual(["ui/Hud.tsx: этаж", "ui/Hud.tsx: этаж"]);
  });
  it("the nouns after numbers", () => {
    const nouns = list(SRC).filter((f) => f !== "config/words.ts").flatMap((f) => [...readFileSync(join(SRC, f), "utf8").matchAll(/\bru\([^"]*"([^"]+)"/g)].map((m) => m[1]!));
    expect(nouns.filter((n) => !Object.hasOwn(PLURALS, n))).toEqual([]);
  });
  it("the editor's items", () => {
    const names = Object.values(ITEM_TYPES).flatMap((t) => [t.name, t.group]);
    expect(names.filter((n) => !Object.hasOwn(EN, n))).toEqual([]);
  });
  it("what the service answers", () => {
    vi.stubGlobal("officeLang", "en");
    const said = [...list(join(SERVICE, "lib")).map((f) => join(SERVICE, "lib", f)), join(SERVICE, "app.ts")]
      .filter((f) => !/join\.ts$/.test(f))
      .flatMap(texts)
      .map((t) => {
        let k = 0;
        return t.text.replace(/\{\d\}|\d+/g, () => `{${k++}}`);
      })
      // (a letter's pair for names, and the field's name put before what is wrong with it)
      .filter((t) => t.length > 2 && !["Имя", "Фамилия", "{0}: от {1} до {2} букв"].includes(t));
    vi.unstubAllGlobals();
    expect(said.length).toBeGreaterThan(50);
    expect(said.filter((t) => !Object.hasOwn(EN, t))).toEqual([]);
  });
  it("in English: the parts, the numbers, what is not known", async () => {
    vi.stubGlobal("officeLang", null);
    vi.resetModules();
    const { tr, trAny } = await import("./lang"),
      { ru } = await import("./words");
    expect([tr("Имя##целиком"), tr("Найти: {0}", "A$&")]).toEqual(["Name", "Find: A$&"]);
    expect([trAny("Имя: от 2 до 24 букв"), trAny("Chef")]).toEqual(["First name: 2 to 24 letters", "Chef"]);
    expect([ru(1, "студент", "студента", "студентов"), ru(21, "студент", "студента", "студентов")]).toEqual(["1 student", "21 students"]);
    vi.unstubAllGlobals();
  });
});
