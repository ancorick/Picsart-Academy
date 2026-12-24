// What is drawn on a floor: the models of its rooms and halls, and each piece of the plan and of the editor that is left,
// as whole things (10-floor-plan.md 2.11). Laptops, leaves and steam know the number of the thing they are on.
import { M, NORMAL, rgbOf } from "../config/types";
import type { Rect, Rgb } from "../config/types";
import { footprint, roomAt } from "./geometry";
import { UNIT, isFence } from "./items";
import type { DraftObject } from "./items";
import { modelOf } from "./models";
import { cupboardWall } from "./models/cupboardWall";
import { greenWall } from "./models/greenWall";
import { chairPrims, turnPrims } from "./models/chair";
import { fence } from "./models/fence";
import type { GlassHandle, GlassMark } from "./models/glass";
import { ModelBuilder } from "./models/kit";
import type { RoomModel } from "./models/kit";
import { STUDY_PLACE } from "./models/reception";
import { simple } from "./models/simple";
import { WALL_T } from "./storeys";
import type { FloorModel, Flat, Laptop, Leaf, Room, Side, SignPlate, Steam, Thing } from "./types";
import type { PaneLine } from "./walls";

const ACROSS: Readonly<Record<Side, Side>> = { n: "s", s: "n", e: "w", w: "e" };
const DIVIDER: Rgb = rgbOf("#b4bac4"), RUG = { "rug-round": rgbOf("#c9b8e8"), mat: rgbOf("#d7dde8") } as const;

/** Everything put on a floor so far, in one numbering. */
export class Assembly {
  readonly things: Thing[] = [];
  readonly flats: Flat[] = [];
  readonly laptops: Laptop[] = [];
  readonly leaves: Leaf[] = [];
  readonly steam: Steam[] = [];
  readonly signs: SignPlate[] = [];
  constructor(private readonly rooms: readonly Room[]) {}

  /** A model whole. Its things belong to the room they stand in, or to the one given (an item's). */
  add(model: RoomModel, itemId: string | null = null, room: string | null = null): void {
    const first = this.things.length, on = (k: number): number => (k < 0 ? -1 : first + k), at = (x: number, y: number): string | null => room ?? roomAt(this.rooms, x, y)?.id ?? null;
    for (const t of model.things) this.things.push({ ...t, room: at(t.at[0], t.at[1]), itemId });
    for (const f of model.flats) this.flats.push({ ...f, room: at((f.rect[0] + f.rect[2]) / 2, (f.rect[1] + f.rect[3]) / 2), itemId });
    for (const l of model.laptops) this.laptops.push({ ...l, thing: on(l.thing) });
    for (const l of model.leaves) this.leaves.push({ ...l, thing: on(l.thing) });
    this.steam.push(...model.steam);
    this.signs.push(...model.signs);
  }
}

/** A piece of the plan or the editor. panes: where its glass stands, if it is glass; marks: what the rooms put on the plan's glass. */
export function addObject(to: Assembly, o: DraftObject, n: FloorModel["n"], panes: readonly PaneLine[], marks: readonly GlassMark[]): void {
  if (!o.drawn || o.wallLike || o.decor) return;
  if (o.flat) {
    const round = o.piece === "rug-round";
    to.flats.push({ rect: footprint(o), c: RUG[round ? "rug-round" : "mat"], a: 1, room: o.room, rug: round ? "round" : "square", itemId: o.id });
    return;
  }
  const m = new ModelBuilder(), [x0, y0, x1, y1] = footprint(o).map(v => v / M) as unknown as Rect, h = o.H * UNIT;
  if (o.piece === "chair" && o.chair) m.put(turnPrims(chairPrims(o.chair), o.ci, o.cj, o.z, o.chair.dir ?? NORMAL.s)).end();
  else if (o.glass) for (const p of panes) glass(m, p, o, marks);
  else if (n === 1 && isFence(o)) fence(m, x0, y0, x1, y1);
  else if (o.legs) table(m, o, [x0, y0, x1, y1], h);
  else if (o.piece === "box") m.box(x0, x1, y0, y1, 0, h, o.top, { shade: "plain", grain: o.grain }).end();
  else simple(m, { piece: o.piece, x: o.ci / M, y: o.cj / M, L: o.L / M, D: o.D / M, flip: o.flip, green: !!o.tint, seed: 1 + Math.round(o.ci * 97 + o.cj * 31) });
  m.end();
  to.add(m.model, o.id, o.room);
}
/** The hall's cooler with its bin and cups, all of it the plan's one item. */
export const addCooler = (to: Assembly, o: DraftObject): void => to.add(modelOf("cooler"), o.id, o.room);

/** The mural on Green Space's wall: it goes with the item. */
export function addGreenWall(to: Assembly, o: DraftObject): void {
  const m = new ModelBuilder(), [x0, y0, , y1] = footprint(o);
  greenWall(m, x0 / M, y0 / M, y1 / M);
  to.add(m.model, o.id, o.room);
}
/** The cupboard in Study Place's north wall: as far as the face of the east wall, where the item's end is hidden. */
export function addCupboardWall(to: Assembly, o: DraftObject): void {
  const m = new ModelBuilder(), [x0, y0, x1] = footprint(o), east = STUDY_PLACE.i0 + STUDY_PLACE.w - WALL_T / 2;
  cupboardWall(m, y0 / M, x0 / M, Math.min(x1, east) / M);
  to.add(m.model, o.id, o.room);
}

const TOP = 0.08, LEG = 0.06, SCREEN = 0.35;
/** One whole object: its legs, its top, the low screen and the laptops on it. */
function table(m: ModelBuilder, o: DraftObject, [x0, y0, x1, y1]: Rect, h: number): void {
  for (const y of [y0, y1 - LEG]) for (const x of [x0, x1 - LEG]) m.box(x, x + LEG, y, y + LEG, 0, h - TOP, o.legColour, { shade: "plain" });
  m.box(x0, x1, y0, y1, h - TOP, h, o.top, { shade: "plain", grain: o.grain });
  if (o.divider) {
    const [a, b, c, d] = o.divider;
    m.box(a / M, c / M, b / M, d / M, h, h + SCREEN, DIVIDER, { shade: "plain" });
  }
  for (const l of o.laptops) m.laptop(l.i / M, l.j / M, h, ACROSS[l.user]);
}

/** A pane of the plan with what the rooms put on it; a door nobody gave a handle gets one. */
function glass(m: ModelBuilder, p: PaneLine, o: DraftObject, marks: readonly GlassMark[]): void {
  const c = p.c / M, lo = p.lo / M, hi = p.hi / M, z1 = p.z1 / M, e = 1e-6;
  const mine = marks.filter(k => k.ax === p.ax && Math.abs(k.c - c) < 0.15 && k.u >= lo - e && k.u <= hi + e), handles: GlassHandle[] = mine.flatMap(k => k.handles ?? []);
  if (o.passable && !handles.length) handles.push({ u: lo + 0.12, z0: 0.75, z1: Math.min(1.45, z1 - 0.06) });
  m.pane({ ax: p.ax, c, lo, hi, z1, ends: 0.03, handles, texts: mine.flatMap(k => k.texts ?? []) });
}
