import { beforeEach, describe, expect, it, vi } from "vitest";
import { defaultItems } from "../config/plan/items";
import { editor, live, shape, useEditor, type EditorKey } from "./editor";
import { startSession, type Session } from "./session";
import { office, setOffice } from "./store";

const made: number[] = [];
vi.mock("../office/floor", () => ({
  buildFloor: (n: number, items: readonly unknown[]) => {
    made.push(items.length);
    return { n };
  },
}));

const at = (n: 1 | 2 = 1) => useEditor.getState().floors[n];
const p = (x: number, y: number, hit: string | null = null) => ({ x, y, hit });
const item = (id: string) => at().items.find((i) => i.id === id)!;
const last = () => at().items.at(-1)!;
const press = (key: string, more: Partial<EditorKey> = {}): boolean =>
  editor.key({ key, code: key, ctrlKey: false, shiftKey: false, altKey: false, metaKey: false, repeat: false, ...more });
const draw = (type: string, x0: number, y0: number, x = x0, y = y0): void => {
  editor.setMode("draw");
  editor.select(null);
  editor.setType(type);
  editor.down(p(x0, y0));
  editor.move(p(x, y));
  editor.up(p(x, y));
};

beforeEach(() => {
  setOffice({ panel: null, floor: 1 });
  startSession({ floors: {}, sim: { setFloor: () => {} } } as unknown as Session);
  useEditor.setState({
    floors: {
      1: { items: defaultItems(1), history: [], mode: "select", type: "white", selected: null },
      2: { items: defaultItems(2), history: [], mode: "select", type: "white", selected: null },
    },
  });
  setOffice({ panel: "admin" });
  made.length = 0;
});

describe("shape", () => {
  it("a thing stands where the press was, whatever the drag", () => {
    expect(shape("chair", 3, 4, 9, 9)).toEqual({ type: "chair", x: 3, y: 4, L: 0.38, D: 0.38 });
  });
  it("a strip goes the way it was drawn further, and is nothing under 0.3 m", () => {
    expect(shape("white", 1, 1, 1.2, 1.2)).toBeNull();
    expect(shape("white", 1, 1, 3, 1.5)).toEqual({ type: "white", x: 2, y: 1, L: 2, D: 0.4 });
    expect(shape("white", 1, 1, 1.5, 3)).toEqual({ type: "white", x: 1, y: 2, L: 0.4, D: 2 });
    expect(shape("white", 1, 1, 1.5, 1)).toMatchObject({ L: 0.5, D: 0.4 });
  });
  it("a box: a click is its standard size, a side drawn thin keeps it", () => {
    expect(shape("cowork", 5, 5, 5.1, 5)).toEqual({ type: "cowork", x: 5, y: 5, L: 0.9, D: 3.5, seats: 3 });
    expect(shape("table", 5, 5, 7, 5.1)).toEqual({ type: "table", x: 6, y: 5, L: 2, D: 1.3 });
    expect(shape("table", 5, 5, 4, 7)).toEqual({ type: "table", x: 4.5, y: 6, L: 1, D: 2 });
  });
});

describe("the pointer", () => {
  it("moves an item by 0.1 m steps, the floor made anew once, one step back", () => {
    const { id, x, y } = at().items[5]!;
    expect(editor.down(p(x + 0.04, y, id))).toBe(true);
    expect(at().selected).toBe(id);
    editor.move(p(x + 0.05, y));
    editor.move(p(x + 0.52, y - 0.31));
    editor.move(p(x + 1.04, y - 0.31));
    expect(made).toEqual([]);
    expect(live.apart).toMatchObject({ id, x0: x, y0: y });
    editor.up(p(x + 1.04, y - 0.31));
    expect(made).toEqual([at().items.length]);
    expect(live.apart).toBeNull();
    expect(Math.abs(item(id).x - x - 1)).toBeLessThanOrEqual(0.0501);
    editor.undo();
    expect(item(id)).toMatchObject({ x, y });
    expect(at().selected).toBe(id);
    expect(at().history).toEqual([]);
  });
  it("beside everything: lets the item go and leaves the press to the map", () => {
    editor.select(at().items[0]!.id);
    expect(editor.hasSelected()).toBe(true);
    expect(editor.down(p(0, 0))).toBe(false);
    expect(editor.hasSelected()).toBe(false);
    expect(made).toEqual([]);
  });
  it("draws, chooses what it drew and goes on drawing", () => {
    const before = at().items.length;
    draw("white", 1.02, 2, 3.01, 2.1);
    expect(at().items).toHaveLength(before + 1);
    expect(last()).toMatchObject({ type: "white", x: 2, y: 2, L: 2, D: 0.4 });
    expect(at()).toMatchObject({ mode: "draw", selected: last().id });
    draw("white", 1, 1, 1.1, 1);
    expect(at().items).toHaveLength(before + 1);
  });
  it("taken away: nothing is drawn, an item moved stays where it came to", () => {
    const { id, x, y } = at().items[3]!, n = at().items.length;
    editor.down(p(x, y, id));
    editor.move(p(x + 1, y));
    editor.cancel();
    expect(item(id).x).toBeCloseTo(x + 1, 1);
    editor.setMode("draw");
    editor.down(p(1, 1));
    editor.move(p(4, 1));
    editor.cancel();
    expect(live.ghost).toBeNull();
    expect(at().items).toHaveLength(n);
  });
  it("the next one goes with the mouse, a strip does not", () => {
    editor.setMode("draw");
    editor.setType("chair");
    editor.hover(p(2.04, 3));
    expect(live.ghost).toMatchObject({ type: "chair", x: 2, y: 3 });
    editor.hover(null);
    expect(live.ghost).toBeNull();
    editor.setType("glass");
    editor.hover(p(2, 3));
    expect(live.ghost).toBeNull();
    expect(editor.cursor()).toBe("crosshair");
  });
  it("shut: every press is the map's", () => {
    setOffice({ panel: null });
    expect(editor.down(p(1, 1, at().items[0]!.id))).toBe(false);
  });
});

describe("the panel", () => {
  it("takes right numbers only", () => {
    const { id } = at().items[0]!;
    editor.select(id);
    expect(editor.setField("x", "-1.234")).toBe(true);
    expect(item(id).x).toBe(-1.234);
    for (const [key, raw] of [["x", ""], ["L", "0"], ["D", "-1"], ["seats", ""], ["H", "0"], ["y", "abc"]] as const)
      expect(editor.setField(key, raw)).toBe(false);
    editor.setField("H", "30");
    expect(item(id).H).toBe(30);
    editor.setField("H", "");
    expect(item(id)).not.toHaveProperty("H");
    expect(editor.setField("lift", "-2")).toBe(true);
  });
  it("turns, copies, changes the type, takes away, brings back", () => {
    const it0 = at().items.find((i) => i.type === "sofa" || i.type === "desk")!;
    editor.select(it0.id);
    editor.rotate();
    expect(item(it0.id)).toMatchObject({ L: it0.D, D: it0.L, flip: !it0.flip });
    editor.duplicate();
    expect(last().x).toBeCloseTo(it0.x + 0.5, 2);
    expect(at().selected).toBe(last().id);
    editor.setType("chair");
    expect(last()).toMatchObject({ type: "chair", L: it0.D });
    editor.setType("constructor");
    expect(last().type).toBe("chair");
    editor.remove();
    expect(at().selected).toBeNull();
    for (let k = 0; k < 4; k++) editor.undo();
    expect(at().items).toEqual(defaultItems(1));
    editor.undo();
  });
  it("keeps sixty steps", () => {
    editor.select(at().items[0]!.id);
    for (let k = 1; k <= 70; k++) editor.setField("x", String(k));
    expect(at().history).toHaveLength(60);
    for (let k = 0; k < 70; k++) editor.undo();
    expect(at().items[0]!.x).toBe(10);
  });
  it("gives the list out and takes it back", () => {
    draw("chair", 1, 1);
    const text = editor.exportJson();
    editor.reset();
    expect(at().items).toEqual(defaultItems(1));
    expect(editor.importJson(text)).toBe(true);
    expect(editor.exportJson()).toBe(text);
    const good = at().items;
    for (const bad of ["", "{}", "[1]", '[{"type":"constructor","x":1,"y":1,"L":1,"D":1}]', '[{"type":"chair","x":1,"y":1,"L":0,"D":1}]'])
      expect(editor.importJson(bad)).toBe(false);
    expect(at().items).toBe(good);
    const one = '{"id":"a","type":"chair","x":1,"y":1,"L":1,"D":1}';
    expect(editor.importJson(`[${one},${one}]`)).toBe(true);
    expect(new Set(at().items.map((i) => i.id)).size).toBe(2);
  });
});

describe("the keys", () => {
  it("move the item, leave the rest to the map", () => {
    expect(press("ArrowLeft")).toBe(false);
    const { id, x, y } = at().items[2]!;
    editor.select(id);
    expect(press("ArrowLeft")).toBe(true);
    press("ArrowDown", { shiftKey: true });
    expect(item(id).x).toBeCloseTo(x - 0.1, 2);
    expect(item(id).y).toBeCloseTo(y + 0.5, 2);
    expect(press("ArrowLeft", { altKey: true })).toBe(false);
    expect(press("я", { code: "KeyZ", ctrlKey: true })).toBe(true);
    expect(item(id).y).toBe(y);
    expect(press("Escape")).toBe(true);
    expect(press("Escape")).toBe(false);
  });
  it("held: the floor is made anew once, when it is let go", () => {
    const { id, x } = at().items[2]!;
    editor.select(id);
    press("ArrowRight");
    made.length = 0;
    for (let k = 0; k < 5; k++) press("ArrowRight", { repeat: true });
    expect(made).toEqual([]);
    expect(live.apart?.x).toBeCloseTo(x + 0.6, 2);
    editor.released();
    expect(made).toHaveLength(1);
    expect(live.apart).toBeNull();
    expect(item(id).x).toBeCloseTo(x + 0.6, 2);
  });
});

describe("the other floor, the panel shut", () => {
  it("each floor has a list of its own; what was held is put down", () => {
    const { id, x, y } = at().items[4]!;
    editor.down(p(x, y, id));
    editor.move(p(x + 2, y));
    setOffice({ floor: 2 });
    expect(live.apart).toBeNull();
    expect(item(id).x).toBeCloseTo(x + 2, 1);
    expect(at(1).selected).toBeNull();
    expect(at(2).items).toEqual(defaultItems(2));
    expect(office().floorRev[1]).toBeGreaterThan(0);
    setOffice({ panel: null });
    expect(at(1).history).toHaveLength(1);
  });
});
