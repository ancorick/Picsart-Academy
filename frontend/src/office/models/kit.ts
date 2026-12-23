// The builder every model is written with. A model says its numbers in METRES of its floor's plan, in the order the old
// files had them (x0, x1, y0, y1, z0, z1); what comes out is data in TILES (office/types.ts).
//
//   export const bay: RoomDef = { ..., build(m) { m.box(...); m.end(); m.chair(...); } };
//   const model = makeRoom(bay.build);
//
// What is put since the last end() is one whole thing: it grows, hops and is drawn as one.
import { M, NORMAL, rgbOf } from "../../config/types";
import type { Edge, Flat, Box6, FloorNo, Laptop, Leaf, Prim, Rect, Rgb, Rule, Shade, Side, SignPlate, Steam, Surface, Thing, Vec2, Vec3 } from "../types";
import { beanBagPrims } from "./bag";
import { cooler, cupBin, cupHolder } from "./cooler";
import type { BinOpts, CoolerOpts, HolderOpts } from "./cooler";
import { HEIGHT_SCALE } from "../storeys";
import { panePrims } from "./glass";
import type { GlassMark, PaneSpec } from "./glass";
import { plantOn } from "./plants";
import type { PlantSpec } from "./plants";

export type Colour = Rgb | string | readonly number[];

export interface Look {
  /** a thin line round it: a css colour */
  edge?: string;
  grain?: boolean;
  surface?: Surface;
  shade?: Shade;
  /** folds down when its front faces the camera; the front is `facing` */
  fold?: "tall" | "roof";
  facing?: readonly [number, number];
  /** belongs to that wall: ends where the wall ends now; two of them: a corner */
  wall?: Side;
  wall2?: Side;
  a?: number;
  glow?: number;
}
export type ChairStyle = "office" | "gaming" | "nest" | "cantilever" | "shell" | "aframe";
/** A chair a model puts (tiles). Which way it looks is worked out by the floor from what stands by it, unless dir. */
export interface ChairSpec {
  i: number;
  j: number;
  z: number;
  size: number;
  style: ChairStyle | null;
  tint: Colour | null;
  shell: Colour | null;
  high: boolean;
  black: boolean;
  dir: readonly [number, number] | null;
}
/** A place a model gives (tiles), before the floor numbers it. */
export interface PlaceSpec {
  /** spot: somebody at ease there (a sofa, a bean bag) */
  kind: "desk" | "stand" | "coffee" | "spot";
  i: number;
  j: number;
  flip: boolean;
  back: boolean;
  teacher: boolean;
  /** on a sofa; on a bean bag */
  sofa: boolean;
  bag: boolean;
}
export interface RoomModel {
  things: Thing[];
  flats: Flat[];
  chairs: ChairSpec[];
  laptops: Laptop[];
  leaves: Leaf[];
  steam: Steam[];
  signs: SignPlate[];
  /** names and handles put on the plan's own glass (metres, glass.ts) */
  marks: GlassMark[];
  /** what keeps people out and is not drawn */
  blocks: Rect[];
  places: PlaceSpec[];
}
/** A room's model. extra: the lines and points other parts of the floor need of it (tiles). */
export interface RoomDef<X extends object = object> {
  id: string;
  floor: FloorNo;
  build(m: ModelBuilder): void;
  extra: X;
}
/** The wall's own frame: u along it (x for n and s, y for e and w), z up, d out of its face into the room. Metres. */
export interface WallFrame {
  at(u0: number, u1: number, z0: number, z1: number, d0: number, d1: number, c: Colour, look?: Look): WallFrame;
  /** a cladding from the floor to the wall's top */
  lining(u0: number, u1: number, c: Colour, thick?: number): WallFrame;
  /** a picture of cells, `cell` metres each, u, z its lower left corner; null: the wall shows. flip: u runs the other way */
  art(u: number, z: number, cell: number, cols: number, rows: number, colour: (col: number, row: number) => Colour | null, o?: { flip?: boolean; out?: number; cellH?: number }): WallFrame;
}

const css = (s: string): Edge => {
  if (s.startsWith("#")) return { c: rgbOf(s), a: 1 };
  const n = s.slice(s.indexOf("(") + 1, s.indexOf(")")).split(",").map(Number);
  return { c: [n[0] ?? 0, n[1] ?? 0, n[2] ?? 0], a: n[3] ?? 1 };
};
export const colourOf = (c: Colour): Rgb => (typeof c === "string" ? rgbOf(c) : [c[0] ?? 0, c[1] ?? 0, c[2] ?? 0]);
/** 09's "the way they look" -> flip, back */
export const facingOf = (face: Side): { flip: boolean; back: boolean } => ({ flip: face === "e" || face === "w", back: face === "n" || face === "w" });

export class ModelBuilder {
  readonly model: RoomModel = { things: [], flats: [], chairs: [], laptops: [], leaves: [], steam: [], signs: [], marks: [], blocks: [], places: [] };
  private prims: Prim[] = [];
  private waiting = 0; // laptops and leaves of the thing being put
  private pivot: Vec2 | null = null;
  private hop = true;

  // ---------------------------------------------------------------- shapes
  /** Each pair is sorted. */
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: Colour, look: Look = {}): this {
    const b: Box6 = [Math.min(x0, x1) * M, Math.min(y0, y1) * M, Math.max(x0, x1) * M, Math.max(y0, y1) * M, Math.min(z0, z1) * M, Math.max(z0, z1) * M];
    this.prims.push({ k: "box", b, c: colourOf(c), ...this.look(look) });
    return this;
  }
  /** Four corners counter-clockwise as seen from its front; the normal is worked out. */
  quad(pts: readonly (readonly [number, number, number])[], c: Colour, look: Look = {}): this {
    const [a, b, d] = [pts[0]!, pts[1]!, pts[2]!];
    // (world axes: x = i, y = height, z = j: there the turn of the corners and the normal agree)
    const u = [b[0] - a[0], b[2] - a[2], b[1] - a[1]] as const, v = [d[0] - a[0], d[2] - a[2], d[1] - a[1]] as const;
    const n: Vec3 = [u[1] * v[2] - u[2] * v[1], u[0] * v[1] - u[1] * v[0], u[2] * v[0] - u[0] * v[2]];
    return this.face(pts, n, c, look);
  }
  /** A convex polygon with its outward normal (i, j, height); the order of the corners does not matter. */
  face(pts: readonly (readonly [number, number, number])[], n: readonly [number, number, number], c: Colour, look: Look & { ln?: Vec3; both?: boolean; alphas?: readonly number[] } = {}): this {
    const len = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) || 1;
    this.prims.push({
      k: "face",
      pts: pts.map(p => [p[0] * M, p[1] * M, p[2] * M]),
      n: [n[0] / len, n[1] / len, n[2] / len],
      c: colourOf(c),
      ...(look.ln ? { ln: look.ln } : {}),
      ...(look.both ? { both: true } : {}),
      ...(look.alphas ? { alphas: look.alphas } : {}),
      ...this.look(look),
    });
    return this;
  }
  /** A polygon (any simple one) in a plane pushed along the third axis: its sides and both ends. */
  extrude(plane: "xy" | "yz" | "xz", poly: readonly (readonly [number, number])[], from: number, to: number, c: Colour, look: Look = {}): this {
    const put = (p: readonly [number, number], t: number): Vec3 => (plane === "xy" ? [p[0], p[1], t] : plane === "yz" ? [t, p[0], p[1]] : [p[0], t, p[1]]);
    const axis = (s: number): Vec3 => (plane === "xy" ? [0, 0, s] : plane === "yz" ? [s, 0, 0] : [0, s, 0]);
    let area = 0;
    for (let k = 0; k < poly.length; k++) {
      const a = poly[k]!, b = poly[(k + 1) % poly.length]!;
      area += a[0] * b[1] - b[0] * a[1];
    }
    const s = area > 0 ? 1 : -1;
    for (let k = 0; k < poly.length; k++) {
      const a = poly[k]!, b = poly[(k + 1) % poly.length]!;
      const n2: [number, number] = [(b[1] - a[1]) * s, (a[0] - b[0]) * s];
      const n = plane === "xy" ? ([n2[0], n2[1], 0] as const) : plane === "yz" ? ([0, n2[0], n2[1]] as const) : ([n2[0], 0, n2[1]] as const);
      if (n2[0] * n2[0] + n2[1] * n2[1] > 1e-12) this.face([put(a, from), put(b, from), put(b, to), put(a, to)], n, c, look);
    }
    for (const tri of ears(poly)) {
      if (plane !== "xy" || to < from) this.face(tri.map(p => put(p, from)), axis(from < to ? -1 : 1), c, look);
      this.face(tri.map(p => put(p, Math.max(from, to))), axis(1), c, look);
    }
    return this;
  }
  lathe(o: { at: Vec3; axis?: Vec3; profile: readonly (readonly [number, number])[]; rgb: Colour; cap?: Colour; seg?: number; alpha?: number; look?: Look }): this {
    this.prims.push({
      k: "lathe",
      at: [o.at[0] * M, o.at[1] * M, o.at[2] * M],
      ...(o.axis ? { axis: o.axis } : {}),
      profile: o.profile.map(([h, r]) => [h * M, r * M] as const),
      c: colourOf(o.rgb),
      ...(o.cap ? { cap: colourOf(o.cap) } : {}),
      ...(o.seg ? { seg: o.seg } : {}),
      ...this.look({ shade: "round", ...o.look, ...(o.alpha === undefined ? {} : { a: o.alpha }) }),
    });
    return this;
  }
  /** r0 at z0, r1 (the same unless said) at z1, a flat top. */
  cylinder(x: number, y: number, z0: number, z1: number, r0: number, c: Colour, o: { r1?: number; seg?: number; cap?: Colour; look?: Look } = {}): this {
    const h = z1 - z0;
    return this.lathe({ at: [x, y, z0], profile: [[0, r0], [h, o.r1 ?? r0]], rgb: c, cap: o.cap ?? c, ...(o.seg ? { seg: o.seg } : {}), ...(o.look ? { look: o.look } : {}) });
  }
  sphere(x: number, y: number, z: number, r: number, c: Colour, look: Look = {}): this {
    const profile = Array.from({ length: 9 }, (_, k): [number, number] => [-r * Math.cos((Math.PI * k) / 8), r * Math.sin((Math.PI * k) / 8)]);
    return this.lathe({ at: [x, y, z], profile, rgb: c, seg: 16, look });
  }
  /** Rounded in plan, flat on top. */
  roundedBox(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, r: number, c: Colour, look: Look = {}): this {
    const poly: [number, number][] = [];
    for (const [cx, cy, from] of [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 1], [x0 + r, y0 + r, 2], [x1 - r, y0 + r, 3]] as const)
      for (let k = 0; k <= 4; k++) {
        const a = ((from + k / 4) * Math.PI) / 2;
        poly.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
      }
    return this.extrude("xy", poly, z0, z1, c, look);
  }
  /**
   * A sheet of cols x rows cells: at(col, row) its points, rgb(col, row) a cell's colour (null: left out), puff its own
   * brightness 0..1. closed: the last column of points is the first one.
   */
  sheet(o: { cols: number; rows: number; at: (col: number, row: number) => readonly [number, number, number]; rgb: (col: number, row: number) => Colour | null; puff?: (col: number, row: number) => number; closed?: boolean; look?: Look }): this {
    const pos = new Float32Array((o.cols + 1) * (o.rows + 1) * 3), cells = new Uint8Array(o.cols * o.rows * 4);
    for (let r = 0, k = 0; r <= o.rows; r++)
      for (let c = 0; c <= o.cols; c++) {
        const p = o.at(o.closed && c === o.cols ? 0 : c, r);
        pos[k++] = p[0] * M;
        pos[k++] = p[1] * M;
        pos[k++] = p[2] * M;
      }
    for (let r = 0; r < o.rows; r++)
      for (let c = 0; c < o.cols; c++) {
        const rgb = o.rgb(c, r);
        if (rgb) cells.set([...colourOf(rgb), Math.max(1, Math.min(255, Math.round(255 * (o.puff?.(c, r) ?? 1))))], (r * o.cols + c) * 4);
      }
    this.prims.push({ k: "sheet", cols: o.cols, rows: o.rows, pos, cells, c: [255, 255, 255], ...this.look(o.look ?? {}) });
    return this;
  }
  /** Shapes already made (tiles): the shared pieces of other files. */
  put(prims: readonly Prim[]): this {
    this.prims.push(...prims);
    return this;
  }

  // ---------------------------------------------------------------- whole things
  /**
   * What was put since the last end() is one thing. wall: all of it hangs on the wall of that outward normal and ends
   * where the wall ends now. hop false: stays when a lesson's wave goes by (walls and what hangs on them never hop).
   */
  end(o: { wall?: Side; seat?: boolean; hop?: boolean; grow?: Thing["grow"]; layer?: Thing["layer"]; casts?: boolean } = {}): this {
    const prims = this.prims;
    if (!prims.length) {
      this.waiting = 0;
      return this;
    }
    if (o.wall) for (const p of prims) p.rule ??= { m: "cut", n: NORMAL[o.wall] };
    const box = boxOf(prims), free = prims.some(p => !p.rule && p.a === undefined);
    this.model.things.push({
      prims,
      at: [this.pivot ? this.pivot[0] * M : (box[0] + box[2]) / 2, this.pivot ? this.pivot[1] * M : (box[1] + box[3]) / 2, box[4]],
      box,
      grow: o.grow ?? (prims.every(p => p.rule?.m === "wall") ? "wall" : "thing"),
      hops: (o.hop ?? this.hop) && free,
      layer: o.layer ?? "both",
      room: null,
      itemId: null,
      casts: o.casts ?? free,
    });
    this.prims = [];
    this.waiting = 0;
    this.pivot = null;
    this.hop = true;
    return this;
  }
  /** Closes the thing before and begins a new one, with its own pivot (metres) when its middle is not the right one. */
  object(o: { hop?: boolean; pivot?: Vec2 } = {}): this {
    this.end();
    this.pivot = o.pivot ?? null;
    this.hop = o.hop ?? true;
    return this;
  }
  /** The number of the thing being put. */
  get thing(): number {
    return this.model.things.length;
  }

  // ---------------------------------------------------------------- on the floor, on walls
  /** A cladding of a wall, from the floor to the wall's top: a thing of its own. The thing being put stays open. */
  lining(x0: number, x1: number, y0: number, y1: number, c: Colour, side: Side, look: Look = {}): this {
    const kept = this.prims, pivot = this.pivot, hop = this.hop;
    this.prims = [];
    this.box(x0, x1, y0, y1, 0, 1, c, { shade: "plain", ...look });
    this.prims[0]!.rule = { m: "wall", n: NORMAL[side] };
    if (this.waitingOn(kept)) throw new Error("lining() between a laptop and its end(): put it before or after");
    this.end({ grow: "wall" });
    this.prims = kept;
    this.pivot = pivot;
    this.hop = hop;
    return this;
  }
  /** NOTE the order: x0, y0, x1, y1. */
  flat(x0: number, y0: number, x1: number, y1: number, c: Colour, a = 1): this {
    this.model.flats.push({ rect: [x0 * M, y0 * M, x1 * M, y1 * M], c: colourOf(c), a, room: null, rug: null, itemId: null });
    return this;
  }
  /** side: the wall's outward normal; face: where its face to the room is (x for e and w, y for n and s). */
  wall(side: Side, face: number): WallFrame {
    const along = side === "n" || side === "s", into = side === "n" || side === "w" ? 1 : -1;
    const frame: WallFrame = {
      at: (u0, u1, z0, z1, d0, d1, c, look) => {
        const a = face + into * d0, b = face + into * d1;
        if (along) this.box(u0, u1, a, b, z0, z1, c, { wall: side, ...look });
        else this.box(a, b, u0, u1, z0, z1, c, { wall: side, ...look });
        return frame;
      },
      lining: (u0, u1, c, thick = 0.02) => {
        if (along) this.lining(u0, u1, face, face + into * thick, c, side);
        else this.lining(face, face + into * thick, u0, u1, c, side);
        return frame;
      },
      art: (u, z, cell, cols, rows, colour, o = {}) => {
        const d = face + into * (o.out ?? 0.002), h = o.cellH ?? cell, n = NORMAL[side];
        // (a row's neighbours of one colour are one piece)
        for (let row = 0; row < rows; row++)
          for (let col = 0; col < cols; ) {
            const c = colour(col, row);
            let to = col + 1;
            if (!c) {
              col = to;
              continue;
            }
            const rgb = colourOf(c), key = rgb.join();
            while (to < cols) {
              const next = colour(to, row);
              if (!next || colourOf(next).join() !== key) break;
              to++;
            }
            const u0 = o.flip ? u - col * cell : u + col * cell, u1 = o.flip ? u - to * cell : u + to * cell;
            const z0 = z + (rows - 1 - row) * h, z1 = z0 + h;
            const p = (uu: number, zz: number): Vec3 => (along ? [uu, d, zz] : [d, uu, zz]);
            this.face([p(u0, z0), p(u1, z0), p(u1, z1), p(u0, z1)], [-n[0], -n[1], 0], rgb, { wall: side });
            col = to;
          }
        return frame;
      },
    };
    return frame;
  }

  // ---------------------------------------------------------------- shared pieces
  /** A pane of glass with its frame, a thing of its own: it rises with the walls. */
  pane(s: PaneSpec): this {
    return this.apart(() => this.put(panePrims(s)).end({ hop: false, grow: "wall", casts: false }));
  }
  /** Letters and a handle on the plan's own glass. */
  mark(s: GlassMark): this {
    this.model.marks.push(s);
    return this;
  }
  plant(o: PlantSpec): this {
    plantOn(this, o);
    return this;
  }
  /** Leaves only, in a pot the thing being put has already: z the soil, r the pot's half side. */
  foliage(o: Omit<PlantSpec, "onTable">): this {
    return this.plant({ ...o, onTable: true });
  }
  beanBag(x: number, y: number, print: (a: number, h: number) => Colour, rot = 0): this {
    return this.put(beanBagPrims(x, y, print, rot));
  }
  cooler(x0: number, y0: number, o?: CoolerOpts): this {
    cooler(this, x0, y0, o);
    return this;
  }
  cupHolder(x0: number, y: number, o?: HolderOpts): this {
    cupHolder(this, x0, y, o);
    return this;
  }
  cupBin(x: number, y: number, o?: BinOpts): this {
    cupBin(this, x, y, o);
    return this;
  }
  /** A leaf of the plant being put (metres). */
  leaf(o: { shape: Leaf["shape"]; base: Vec3; mid?: Vec3; tip: Vec3; w: number; c: Colour; line?: Colour; gloss?: boolean; seed: number; rim: number }): this {
    const t = (p: Vec3): Vec3 => [p[0] * M, p[1] * M, p[2] * M];
    this.waiting++;
    this.model.leaves.push({ shape: o.shape, base: t(o.base), mid: o.mid ? t(o.mid) : null, tip: t(o.tip), w: o.w * M, c: colourOf(o.c), line: o.line ? colourOf(o.line) : null, gloss: !!o.gloss, seed: o.seed, rim: o.rim * M, thing: this.thing, layer: "both" });
    return this;
  }
  /** On the thing being put. Its user sits 0.6 tile from it, away from the lid. */
  laptop(x: number, y: number, z: number, lid: Side, o: { always?: boolean; user?: Vec2 } = {}): this {
    const n = NORMAL[lid];
    this.waiting++;
    this.model.laptops.push({ i: x * M, j: y * M, z: z * M, lid, user: o.user ? [o.user[0] * M, o.user[1] * M] : [x * M - n[0] * 0.6, y * M - n[1] * 0.6], thing: this.thing, always: !!o.always });
    return this;
  }
  steam(at: { x: number; y: number; z: number }, seed: number, h = 0.42): this {
    this.model.steam.push({ at: [at.x * M, at.y * M, at.z * M], h: h * M, seed });
    return this;
  }
  sign(s: SignPlate): this {
    this.model.signs.push({ ...s, at: [s.at[0] * M, s.at[1] * M, s.at[2] * M], w: s.w * M, h: s.h * M });
    return this;
  }

  // ---------------------------------------------------------------- people
  /** Keeps people out, is not drawn. */
  block(x0: number, x1: number, y0: number, y1: number): this {
    this.model.blocks.push([Math.min(x0, x1) * M, Math.min(y0, y1) * M, Math.max(x0, x1) * M, Math.max(y0, y1) * M]);
    return this;
  }
  /** flip: looks along x, else along y; back: to the minus side. face says the same by the side they look to. */
  place(kind: PlaceSpec["kind"], x: number, y: number, o: { flip?: boolean; back?: boolean; face?: Side; teacher?: boolean; sofa?: boolean; bag?: boolean } = {}): this {
    const way = o.face ? facingOf(o.face) : { flip: !!o.flip, back: !!o.back };
    this.model.places.push({ kind, i: x * M, j: y * M, ...way, teacher: !!o.teacher, sofa: !!o.sofa, bag: !!o.bag });
    return this;
  }
  /** flip, back as a sitter's; without them and without face the floor turns it to the table by it. */
  chair(x: number, y: number, o: { z?: number; size?: number; style?: ChairStyle; tint?: Colour; shell?: Colour; high?: boolean; black?: boolean; face?: Side; dir?: readonly [number, number] } = {}): this {
    this.model.chairs.push({ i: x * M, j: y * M, z: (o.z ?? 0) * M, size: (o.size ?? 0.42) * M, style: o.style ?? null, tint: o.tint ?? null, shell: o.shell ?? null, high: !!o.high, black: !!o.black, dir: o.dir ?? (o.face ? NORMAL[o.face] : null) });
    return this;
  }

  // ----------------------------------------------------------------
  private look(l: Look): { shade: Shade; surface?: Surface; edge?: Edge; rule?: Rule; a?: number; glow?: number } {
    let rule: Rule | undefined;
    if (l.fold) rule = { m: l.fold === "roof" ? "roof" : "fold", facing: l.facing ?? [0, 1] };
    else if (l.wall) rule = { m: "cut", n: NORMAL[l.wall], ...(l.wall2 ? { n2: NORMAL[l.wall2] } : {}) };
    return {
      shade: l.shade ?? "thing",
      ...(l.grain || l.surface ? { surface: l.surface ?? "grain" } : {}),
      ...(l.edge ? { edge: css(l.edge) } : {}),
      ...(rule ? { rule } : {}),
      ...(l.a === undefined ? {} : { a: l.a }),
      ...(l.glow === undefined ? {} : { glow: l.glow }),
    };
  }
  /** Something of its own in the middle of a thing being put. */
  private apart(fn: () => void): this {
    const kept = this.prims, pivot = this.pivot, hop = this.hop;
    if (this.waitingOn(kept)) throw new Error("a pane between a laptop and its end(): put it before or after");
    this.prims = [];
    fn();
    this.prims = kept;
    this.pivot = pivot;
    this.hop = hop;
    return this;
  }
  private waitingOn(prims: readonly Prim[]): boolean {
    return prims.length > 0 && this.waiting > 0;
  }
}

/** Runs a model once. The result is data and is kept for the page's life. */
export function makeRoom(build: (m: ModelBuilder) => void): RoomModel {
  const m = new ModelBuilder();
  build(m);
  m.end();
  return m.model;
}

/** What stands d metres nearer to its wall and d times this lower looks the same, at every quarter turn. */
export const LOWER = Math.SQRT1_2 / (Math.cos(Math.PI / 6) * HEIGHT_SCALE);
/** A duct along a wall whose pilasters stand before it: its face at `front` and not at d1; its top past that lies on the wall. */
export function ductBehind(at: WallFrame["at"], u0: number, u1: number, z0: number, z1: number, d0: number, d1: number, front: number, c: Colour): void {
  const low = (d1 - front) * LOWER;
  at(u0, u1, z0 - low, z1 - low, 0, front, c).at(u0, u1, z1 - low, z1 - d0 * LOWER, 0.001, 0.005, c, { shade: "asis" });
}

/** The box round shapes (tiles). */
export function boxOf(prims: readonly Prim[]): Box6 {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  const add = (x: number, y: number, z: number): void => {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
    z0 = Math.min(z0, z);
    z1 = Math.max(z1, z);
  };
  for (const p of prims) {
    if (p.k === "box") {
      add(p.b[0], p.b[1], p.b[4]);
      add(p.b[2], p.b[3], p.b[5]);
    } else if (p.k === "face") for (const q of p.pts) add(q[0], q[1], q[2]);
    else if (p.k === "sheet") for (let k = 0; k < p.pos.length; k += 3) add(p.pos[k]!, p.pos[k + 1]!, p.pos[k + 2]!);
    else {
      const ax = p.axis ?? [0, 0, 1];
      for (const [h, r] of p.profile)
        for (const s of [-1, 1]) {
          const w = (k: 0 | 1 | 2): number => p.at[k] + ax[k] * h + s * r * Math.sqrt(Math.max(0, 1 - ax[k] * ax[k]));
          add(w(0), w(1), w(2));
        }
    }
  }
  return [x0, y0, x1, y1, z0, z1];
}

/** A simple polygon cut into triangles. */
export function ears(poly: readonly (readonly [number, number])[]): [number, number][][] {
  type P = readonly [number, number];
  const cross = (a: P, b: P, c: P): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let area = 0;
  for (let k = 0; k < poly.length; k++) area += poly[k]![0] * poly[(k + 1) % poly.length]![1] - poly[(k + 1) % poly.length]![0] * poly[k]![1];
  const left = area > 0 ? [...poly] : [...poly].reverse(), out: [number, number][][] = [];
  for (let guard = 0; left.length > 3 && guard < 10_000; guard++) {
    let cut = false;
    for (let k = 0; k < left.length; k++) {
      const a = left[(k + left.length - 1) % left.length]!, b = left[k]!, c = left[(k + 1) % left.length]!;
      const turn = cross(a, b, c);
      if (turn < -1e-12) continue;
      if (turn > 1e-12) {
        if (left.some(p => p !== a && p !== b && p !== c && cross(a, b, p) > 1e-12 && cross(b, c, p) > 1e-12 && cross(c, a, p) > 1e-12)) continue;
        out.push([[...a], [...b], [...c]]);
      }
      left.splice(k, 1);
      cut = true;
      break;
    }
    if (!cut) break;
  }
  if (left.length === 3) out.push(left.map((p): [number, number] => [p[0], p[1]]));
  return out;
}
