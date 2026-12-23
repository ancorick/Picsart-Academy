// The furniture panel ("Админ") without its looks: the items of each floor, which one is chosen, what the hand is doing.
// No DOM, no scene. Three parts read it: ui/editor draws the panel from the store, scene/input gives the pointer to
// `editor`, scene/editor draws `live` over the map. Nothing is kept between visits: a reload is the standard furniture.
import { create } from "zustand";
import { ITEM_TYPES, defaultItems, isFurnitureItem, type FurnitureItem, type ItemTypeId } from "../config/plan/items";
import type { FloorNo } from "../config/types";
import { remakeFloor, sessionNow } from "./session";
import { adminOpen, office, useOffice } from "./store";

export type EditorMode = "select" | "draw";
export type EditorField = "x" | "y" | "L" | "D" | "H" | "lift" | "seats";
export interface FloorEditor {
  /** never changed in place: every change is a new list */
  readonly items: readonly FurnitureItem[];
  /** the lists before, the last one last */
  readonly history: readonly (readonly FurnitureItem[])[];
  readonly mode: EditorMode;
  /** what is drawn next; follows the item chosen */
  readonly type: ItemTypeId;
  readonly selected: string | null;
}
/** An item not placed yet: what a drag would make. */
export type Draft = Omit<FurnitureItem, "id">;
/** Where the pointer is, METRES of the shown floor's plan, and the item under it (office/items.ts pickItem). */
export interface EditorPoint {
  x: number;
  y: number;
  hit: string | null;
}
/** What of a key press is asked: a KeyboardEvent is one. */
export type EditorKey = Pick<KeyboardEvent, "key" | "code" | "ctrlKey" | "shiftKey" | "altKey" | "metaKey" | "repeat">;

const KEPT = 60;
const STEP = 0.1; // metres
const snap = (v: number): number => Math.round(v / STEP) * STEP;
const r2 = (v: number): number => Math.round(v * 100) / 100;

const fresh = (n: FloorNo): FloorEditor => ({ items: defaultItems(n), history: [], mode: "select", type: "white", selected: null });
export const useEditor = create<{ readonly floors: Readonly<Record<FloorNo, FloorEditor>> }>()(() => ({
  floors: { 1: fresh(1), 2: fresh(2) },
}));

/**
 * What goes with the pointer: plain, read by scene/editor every frame, never by React. rev grows with every change.
 * apart: an item on its way, the floor not made anew yet: it stood at (x0, y0) when the floor was made, is at (x, y) now.
 */
export const live: {
  ghost: Draft | null;
  apart: { n: FloorNo; id: string; x0: number; y0: number; x: number; y: number } | null;
  rev: number;
} = { ghost: null, apart: null, rev: 0 };

let drag: { kind: "draw"; x0: number; y0: number } | { kind: "move"; id: string; dx: number; dy: number } | null = null;
const seq: Record<FloorNo, number> = { 1: 0, 2: 0 };

const now = (): FloorNo => office().floor;
const at = (n: FloorNo): FloorEditor => useEditor.getState().floors[n];
const put = (n: FloorNo, part: Partial<FloorEditor>): void =>
  useEditor.setState(({ floors }) => ({ floors: { ...floors, [n]: { ...floors[n], ...part } } }));
const chosen = (f: FloorEditor): FurnitureItem | undefined =>
  f.selected === null ? undefined : f.items.find((i) => i.id === f.selected);
const swapped = (items: readonly FurnitureItem[], it: FurnitureItem): FurnitureItem[] => items.map((i) => (i.id === it.id ? it : i));
const isType = (t: string): t is ItemTypeId => Object.hasOwn(ITEM_TYPES, t);

/** `taken`: ids that are about to be there, besides the list's own. */
function newId(n: FloorNo, taken?: ReadonlySet<string>): string {
  let id: string;
  do id = `i${Date.now().toString(36)}${++seq[n]}`;
  while (taken?.has(id) || at(n).items.some((i) => i.id === id));
  return id;
}
const before = (f: FloorEditor): FloorEditor["history"] => [...f.history, f.items].slice(-KEPT);

function setGhost(g: Draft | null): void {
  const was = live.ghost;
  if (was === g || (was && g && was.type === g.type && was.x === g.x && was.y === g.y && was.L === g.L && was.D === g.D)) return;
  live.ghost = g;
  live.rev++;
}
function setApart(a: typeof live.apart): void {
  live.apart = a;
  live.rev++;
}
/** The floor made of the list. Before the store is changed: a list no floor can be made of (an import) changes nothing. */
function remake(n: FloorNo, items: readonly FurnitureItem[]): void {
  if (sessionNow()) remakeFloor(n, items);
  if (live.apart?.n === n) setApart(null);
}
/** One step that can be undone. */
function change(n: FloorNo, items: readonly FurnitureItem[], part: Partial<FloorEditor> = {}): void {
  const f = at(n);
  remake(n, items);
  put(n, { items, history: before(f), ...part });
}
/** An item on its way stays where it is: the floor is made with it there. */
function settle(n: FloorNo): void {
  const a = live.apart,
    was = drag;
  drag = null;
  if (a?.n !== n) return;
  const f = at(n),
    it = f.items.find((i) => i.id === a.id);
  if (!it) setApart(null);
  // (dragged: the list has it at its old place still; an arrow key held: the list goes with every step)
  else if (was?.kind === "move") change(n, swapped(f.items, { ...it, x: a.x, y: a.y }));
  else remake(n, f.items);
}
function select(n: FloorNo, id: string | null): void {
  settle(n);
  const it = id === null ? undefined : at(n).items.find((i) => i.id === id);
  put(n, it ? { selected: it.id, type: it.type } : { selected: null });
}

/** The item a drag from (x0, y0) to (x, y) makes, metres; null while it is too small. */
export function shape(type: ItemTypeId, x0: number, y0: number, x: number, y: number): Draft | null {
  const t = ITEM_TYPES[type],
    dx = Math.abs(x - x0),
    dy = Math.abs(y - y0);
  if (t.mode === "line") {
    const T = t.t ?? STEP;
    if (Math.max(dx, dy) < 0.3) return null;
    return dx >= dy ? { type, x: (x0 + x) / 2, y: y0, L: dx, D: T } : { type, x: x0, y: (y0 + y) / 2, L: T, D: dy };
  }
  const L = t.L ?? t.size ?? 1,
    D = t.D ?? t.size ?? 1;
  if (t.mode === "sprite") return { type, x: x0, y: y0, L, D };
  const seats = t.seats ? { seats: t.seats } : {};
  if (dx < 0.3 && dy < 0.3) return { type, x: x0, y: y0, L, D, ...seats };
  // (a side drawn shorter than 0.2 m keeps the standard size, its middle where the drag began: a drag along one
  // direction made nothing at all)
  const slim = dx < 0.2,
    flat = dy < 0.2;
  return { type, x: slim ? x0 : (x0 + x) / 2, y: flat ? y0 : (y0 + y) / 2, L: slim ? L : dx, D: flat ? D : dy, ...seats };
}

const ARROWS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** All of it is about the floor shown. */
export const editor = {
  // ---------------------------------------------------------------- the pointer (scene/input)
  /** true: the press is the editor's; false: the map's. Ask with the left button, no Shift, no other pointer down. */
  down(p: EditorPoint): boolean {
    if (!adminOpen(office())) return false;
    if (drag) return true; // (a second finger: the first one's drag goes on alone)
    const n = now(),
      f = at(n);
    if (f.mode === "draw") {
      settle(n);
      const x0 = snap(p.x),
        y0 = snap(p.y);
      drag = { kind: "draw", x0, y0 };
      setGhost(shape(f.type, x0, y0, x0, y0));
      return true;
    }
    const hit = p.hit;
    select(n, hit);
    const it = chosen(at(n));
    if (!it) return false;
    drag = { kind: "move", id: it.id, dx: p.x - it.x, dy: p.y - it.y };
    return true;
  },
  move(p: EditorPoint): void {
    if (!drag) return;
    const n = now(),
      f = at(n);
    if (drag.kind === "draw") return setGhost(shape(f.type, drag.x0, drag.y0, snap(p.x), snap(p.y)));
    const it = chosen(f);
    if (!it) return;
    const x = r2(snap(p.x - drag.dx)),
      y = r2(snap(p.y - drag.dy)),
      a = live.apart ?? { x: it.x, y: it.y };
    if (x !== a.x || y !== a.y) setApart({ n, id: it.id, x0: it.x, y0: it.y, x, y });
  },
  up(p: EditorPoint): void {
    const d = drag,
      n = now(),
      f = at(n);
    if (d?.kind !== "draw") return settle(n);
    drag = null;
    setGhost(null);
    const s = shape(f.type, d.x0, d.y0, snap(p.x), snap(p.y));
    if (!s) return;
    const it: FurnitureItem = { id: newId(n), ...s, x: r2(s.x), y: r2(s.y), L: r2(s.L), D: r2(s.D) };
    change(n, [...f.items, it], { selected: it.id });
  },
  /** The press was taken away (pointercancel): nothing is drawn, an item moved stays where it came to. */
  cancel(): void {
    setGhost(null);
    settle(now());
  },
  /** A mouse over the map, nothing pressed: what is about to be placed goes with it. null: it left the map. */
  hover(p: EditorPoint | null): void {
    if (drag) return;
    const f = at(now());
    if (f.mode !== "draw" || !p || ITEM_TYPES[f.type].mode === "line") return setGhost(null);
    const x = snap(p.x),
      y = snap(p.y);
    setGhost(shape(f.type, x, y, x, y));
  },
  cursor: (): "crosshair" | "default" => (at(now()).mode === "draw" ? "crosshair" : "default"),
  /** Something is chosen: asked as the map is pressed (a phone's tap beside it lets it go and shuts nothing). */
  hasSelected: (): boolean => adminOpen(office()) && at(now()).selected !== null,

  // ---------------------------------------------------------------- the panel (ui/editor)
  select: (id: string | null): void => select(now(), id),
  setMode(mode: EditorMode): void {
    settle(now());
    setGhost(null);
    put(now(), { mode });
  },
  /** What is drawn next, and what the item chosen is. */
  setType(type: string): void {
    if (!isType(type)) return;
    const n = now(),
      f = at(n),
      it = chosen(f);
    if (it) change(n, swapped(f.items, { ...it, type }), { type });
    else put(n, { type });
  },
  /** false: not a value for it, nothing changed. "" takes a height or a lift of its own away. */
  setField(key: EditorField, raw: string): boolean {
    const n = now(),
      f = at(n),
      it = chosen(f);
    if (!it) return false;
    const v = raw === "" ? undefined : Number(raw),
      next: FurnitureItem = { ...it };
    if (v === undefined) {
      if (key === "H") delete next.H;
      else if (key === "lift") delete next.lift;
      else return false;
    } else {
      const any = key === "x" || key === "y" || key === "lift";
      if (!Number.isFinite(v) || !(any || v > 0)) return false;
      next[key] = v;
    }
    change(n, swapped(f.items, next));
    return true;
  },
  rotate(): void {
    const n = now(),
      f = at(n),
      it = chosen(f);
    if (!it) return;
    const turned: FurnitureItem = { ...it, L: it.D, D: it.L };
    if (ITEM_TYPES[it.type].mode === "sprite") turned.flip = !it.flip;
    change(n, swapped(f.items, turned));
  },
  duplicate(): void {
    const n = now(),
      f = at(n),
      it = chosen(f);
    if (!it) return;
    const copy: FurnitureItem = { ...it, id: newId(n), x: r2(it.x + 0.5), y: r2(it.y + 0.5) };
    change(n, [...f.items, copy], { selected: copy.id, type: copy.type });
  },
  remove(): void {
    const n = now(),
      f = at(n);
    if (f.selected !== null) change(n, f.items.filter((i) => i.id !== f.selected), { selected: null });
  },
  undo(): void {
    const n = now(),
      f = at(n),
      items = f.history.at(-1);
    if (!items) return;
    remake(n, items);
    const it = items.find((i) => i.id === f.selected);
    put(n, { items, history: f.history.slice(0, -1), selected: it?.id ?? null, type: it?.type ?? f.type });
  },
  /** The standard furniture back. The panel asks first. */
  reset(): void {
    const n = now();
    change(n, defaultItems(n), { selected: null });
  },
  exportJson: (): string => JSON.stringify(at(now()).items, null, 1),
  /** false: not a list of items, nothing changed. */
  importJson(text: string): boolean {
    const n = now(),
      ids = new Set<string>();
    try {
      const data: unknown = JSON.parse(text);
      if (!Array.isArray(data) || !data.every(isFurnitureItem)) return false;
      const items = data.map((it): FurnitureItem => {
        // (one with no id, or with another's: the panel and the map know the items by it)
        const id = it.id && !ids.has(String(it.id)) ? String(it.id) : newId(n, ids);
        ids.add(id);
        return { ...it, id };
      });
      change(n, items, { selected: null });
      return true;
    } catch {
      return false;
    }
  },

  // ---------------------------------------------------------------- the keys (ui/editor/useEditorKeys)
  /**
   * true: the key was the editor's (the map is not to have it). A held arrow takes the item along by itself, the floor
   * is made anew when it is let go: released().
   */
  key(e: EditorKey): boolean {
    if (e.altKey || e.metaKey) return false;
    const n = now(),
      f = at(n),
      it = chosen(f),
      busy = drag !== null;
    if (e.ctrlKey) {
      // (by the key too: with a Russian layout it types "я")
      if (e.key.toLowerCase() !== "z" && e.code !== "KeyZ") return false;
      if (!busy) editor.undo();
      return true;
    }
    const way = ARROWS[e.key];
    if (it && way) {
      if (busy) return true;
      const step = (e.shiftKey ? 5 : 1) * STEP,
        next = { ...it, x: r2(it.x + way[0] * step), y: r2(it.y + way[1] * step) },
        items = swapped(f.items, next);
      if (!e.repeat) change(n, items);
      else {
        const { x0, y0 } = live.apart ?? { x0: it.x, y0: it.y };
        put(n, { items, history: before(f) });
        setApart({ n, id: it.id, x0, y0, x: next.x, y: next.y });
      }
      return true;
    }
    if (it && (e.key === "Delete" || e.key === "Backspace")) {
      if (!busy) editor.remove();
      return true;
    }
    if (it && e.key === "Escape") {
      if (!busy) select(n, null);
      return true;
    }
    return false;
  },
  /** A key let go, or the window left. */
  released(): void {
    if (!drag && live.apart) settle(live.apart.n);
  },
};

/** The panel shut, or gone over to the other floor: nothing of the one left is chosen or held. */
function leave(n: FloorNo): void {
  setGhost(null);
  settle(n);
  if (at(n).selected !== null) put(n, { selected: null });
}
let open: FloorNo | null = null;
useOffice.subscribe((s) => {
  const next = adminOpen(s) ? s.floor : null,
    was = open;
  if (next === was) return;
  open = next;
  if (was) leave(was);
});
