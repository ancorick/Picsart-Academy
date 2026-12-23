// The editor's items as objects of the floor, and which of them the pointer is on. DraftObject is an object while
// buildFloor works on it: with what only the drawing asks.
import type { FurnitureItem, ItemLaptop } from "../config/plan/items";
import { ITEM_TYPES } from "../config/plan/items";
import { m } from "../config/plan/units";
import { M, rgbOf } from "../config/types";
import type { Normal, Rect, Rgb } from "../config/types";
import { roomNear } from "./geometry";
import type { ChairSpec } from "./models/kit";
import { simpleHeight } from "./models/simple";
import { HEIGHT_SCALE } from "./storeys";
import type { PlanObject, Room, Side } from "./types";

/** A laptop on a plan's table: where, and the side its user sits at. */
export interface TableLaptop {
  i: number;
  j: number;
  user: Side;
}
export interface DraftObject extends PlanObject {
  /** a box standing on legs: a table or, a low one, a bench */
  legs: boolean;
  top: Rgb;
  legColour: Rgb;
  grain: boolean;
  /** its own colour: a wall painted green, a room's column */
  tint: Rgb | null;
  /** it rises with the outer wall of that normal */
  n: Normal | null;
  /** the low screen down the middle of a long table */
  divider: Rect | null;
  laptops: TableLaptop[];
  /** a chair of a room's model */
  chair: ChairSpec | null;
  /** the wooden partition's type */
  wood: boolean;
  /** hangs on a wall: never drawn */
  decor: boolean;
  /** put there, moved or changed by whoever edits the plan: no room's model takes it away */
  placed: boolean;
}

/** units of the plan's heights, metres */
export const UNIT = 0.03;
/** a box on legs lower than this is a bench */
const BENCH_H = 18;
const LEGS = rgbOf("#8d95a3"), WHITE = rgbOf("#ffffff"), GREEN = rgbOf("#2f9e5a");

/** An object of the plan or of a model, for the work. */
export const draftOf = (o: PlanObject, more: Partial<DraftObject> = {}): DraftObject => ({ ...o, legs: false, top: WHITE, legColour: LEGS, grain: false, tint: null, n: null, divider: null, laptops: [], chair: null, wood: false, decor: false, placed: false, ...more });

export const isBench = (o: DraftObject): boolean => o.piece === "box" && o.legs && o.H < BENCH_H;
/** somebody can sit on it */
export const isSeat = (o: DraftObject): boolean => o.piece === "chair" || isBench(o);
/** any table one can sit at, a drawn one or a picture's stand-in */
export const isTable = (o: DraftObject): boolean => (o.piece === "box" && o.legs && !isBench(o)) || /desk|table/.test(o.piece);
/** the wooden partition along the Work Space's hall side */
export const isFence = (o: DraftObject): boolean => o.piece === "box" && o.wood && o.L > o.D * 4;

/** The house's own look of the tables and benches by the room they are in. */
function houseTop(group: string, type: FurnitureItem["type"], own: Rgb): Rgb {
  if (type === "table") return group === "reception" ? rgbOf("#2b2b33") : group === "lecture" || group === "meeting" ? own : WHITE;
  if (type === "bench") return group === "reception" ? rgbOf("#e6c692") : WHITE;
  return own;
}
/** The laptops of a long table with a divider: `seats` a side, evenly; those it brings itself instead. */
function coworkLaptops(o: DraftObject, seats: number, own: readonly ItemLaptop[] | undefined): TableLaptop[] {
  if (own) return own.map(([x, y, user]) => ({ i: o.ci + m(x), j: o.cj + m(y), user }));
  const alongY = o.D >= o.L, len = alongY ? o.D : o.L, n = Math.max(1, Math.round(seats)), off = Math.max(0.1, (alongY ? o.L : o.D) / 2 - 0.25);
  return Array.from({ length: n }, (_, k) => -len / 2 + ((k + 0.5) * len) / n).flatMap(u =>
    ([-1, 1] as const).map((s): TableLaptop => (alongY ? { i: o.ci + s * off, j: o.cj + u, user: s < 0 ? "w" : "e" } : { i: o.ci + u, j: o.cj + s * off, user: s < 0 ? "n" : "s" })),
  );
}

/** An item as an object of the floor. Its room is the one its middle is in, or the nearest. */
export function customObject(item: FurnitureItem, plan: { readonly rooms: readonly Room[] }): DraftObject {
  const type = ITEM_TYPES[item.type], ci = m(item.x), cj = m(item.y), room = roomNear(plan.rooms, ci, cj), green = item.color === "green";
  const glass = type.alpha !== undefined, flat = !!type.flat, box = type.mode !== "sprite", chair = type.piece === "chair";
  const own = type.top ? rgbOf(type.top) : WHITE;
  const o = draftOf(
    {
      piece: type.piece,
      id: item.id,
      custom: true,
      ci,
      cj,
      L: m(item.L),
      D: m(item.D),
      room: room.id,
      H: box ? item.H || type.H || 20 : simpleHeight(type.piece) / UNIT,
      z: 0,
      flip: !!item.flip,
      flat,
      wallLike: !!type.wallLike,
      glass,
      passable: !!type.passable,
      seat: chair,
      drawn: true,
      solid: !flat && !chair && !type.passable,
    },
    { legs: !!type.legs, wood: item.type === "wood", decor: !!type.wall, top: green || !box ? own : houseTop(room.group, item.type, own), tint: green ? GREEN : null },
  );
  if (type.cowork) {
    const alongY = o.D >= o.L, half = 0.05;
    o.laptops = coworkLaptops(o, item.seats ?? type.seats ?? 3, item.laptops);
    o.divider = alongY ? [ci - half, cj - o.D / 2, ci + half, cj + o.D / 2] : [ci - o.L / 2, cj - half, ci + o.L / 2, cj + half];
  }
  return o;
}

/** How tall it stands, tiles: for the pointer and the outline round it. */
export const itemHeight = (o: Pick<PlanObject, "flat" | "H">): number => (o.flat ? 0.03 : (o.H || 20) * UNIT * M);

/** A ray in the floor's own plan: x and z tiles of it (i and j), y as the world has it (heights go by HEIGHT_SCALE). */
export interface FlatRay {
  ox: number;
  oy: number;
  oz: number;
  dx: number;
  dy: number;
  dz: number;
}
/** how much bigger the boxes are for the pointer, tiles */
const GROW = 0.05;
/** How far along the ray it enters lo..hi on one axis and leaves it. */
function slab(o: number, d: number, lo: number, hi: number): readonly [number, number] {
  if (Math.abs(d) < 1e-12) return o >= lo && o <= hi ? [-Infinity, Infinity] : [Infinity, -Infinity];
  const a = (lo - o) / d, b = (hi - o) / d;
  return a < b ? [a, b] : [b, a];
}
/** The item the ray enters first; those lying flat only when nothing standing is met. */
export function pickItem(ray: FlatRay, objects: readonly PlanObject[]): string | null {
  let best: string | null = null, near = Infinity, standing = false;
  for (const o of objects) {
    if (!o.custom || !o.id || (o.flat && standing)) continue;
    const x = slab(ray.ox, ray.dx, o.ci - o.L / 2 - GROW, o.ci + o.L / 2 + GROW);
    const y = slab(ray.oy, ray.dy, 0, (itemHeight(o) + GROW) * HEIGHT_SCALE);
    const z = slab(ray.oz, ray.dz, o.cj - o.D / 2 - GROW, o.cj + o.D / 2 + GROW);
    const from = Math.max(x[0], y[0], z[0], 0), to = Math.min(x[1], y[1], z[1]);
    if (from > to || (from >= near && (o.flat || standing))) continue;
    [best, near, standing] = [o.id, from, !o.flat];
  }
  return best;
}

// ---------------------------------------------------------------- the editor's list against the plan's
/** a chair this near to where the plan has it was not moved, tiles */
const MOVED = 0.05;
export interface PlacedItems {
  objects: DraftObject[];
  /** the plan's own chairs and benches where the plan has them */
  stood: readonly DraftObject[];
  /** the ids of those that stand elsewhere now */
  moved: ReadonlySet<string>;
}
/** The items as objects; those the plan does not have so are marked `placed`. rooms: the plan's own (buildRooms). */
export function placeItems(items: readonly FurnitureItem[], standard: readonly FurnitureItem[], rooms: readonly Room[]): PlacedItems {
  const plan = { rooms }, had = new Map(standard.map(i => [i.id, i])), stood = standard.map(i => customObject(i, plan)).filter(isSeat), moved = new Set<string>();
  const objects = items.map(i => {
    const o = customObject(i, plan), was = had.get(i.id), far = was ? m(Math.sqrt((was.x - i.x) ** 2 + (was.y - i.y) ** 2)) > MOVED : true;
    o.placed = !was || far || was.type !== i.type || was.L !== i.L || was.D !== i.D;
    if (was && far && isSeat(o) && stood.some(q => q.id === i.id)) moved.add(i.id);
    return o;
  });
  return { objects, stood, moved };
}
