// A floor's data to the arrays its meshes are made of. Pure: the same model gives the same numbers, no three.js, no page.
//
// Twice over everything: first each shape at rest and each flat face into one table (faces that fight over a plane can be
// told only when all are known), then the vertices. Walls go before things: what is put on a wall lies over it.
import type { BoxPrim, FacePrim, FloorModel, Layer, Prim, Rgb, Shade, WallBox } from "../types";
import { M } from "../../config/types";
import { BACK_H, LOWER_PART } from "../storeys";
import { DIR, FaceTable, STEP, coplanar, hiddenFaces } from "./boxes";
import type { Solid } from "./boxes";
import { outline, wallLines } from "./lines";
import type { Wall } from "./lines";
import { glassOf } from "./order";
import type { Sheet } from "./order";
import { laptopPlaces, leavesOf } from "./places";
import { PaneRows, heights, restOf, wallRest, withHeights } from "./rules";
import type { Moves } from "./rules";
import { NEVER_SEEN, writeFace, writeLathe, writeSheet } from "./shapes";
import { LineSink, Mark, MeshSink } from "./sink";
import type { Block, Pen } from "./sink";
import { GROW, MODE, ROLE, SHADE, SURFACE } from "./types";
import type { FloorBuffers, ItemRange, Span, ThingRecord } from "./types";

/** A thinner thing on a wall (.01 m) is a picture of it: one face. */
const FLAT = 0.01 * M;
/** How far outside the part's outline a thing's middle may lie and still be of it (tiles). */
const PART_TOL = 0.24;
/** Colour of a top by what it is on: the light does not reach it differently at any turn. */
const TOP = { wall: 0.92, plain: 1.04, thing: 0.9785 } as const;
const SHADE_OF: Record<Shade, number> = { plain: SHADE.plain, thing: SHADE.thing, asis: SHADE.asis, bag: SHADE.bag, velvet: SHADE.velvet, round: SHADE.plain };

/** Is that point of floor 1 in the part seen from floor 2. */
export const inPart = (i: number, j: number): boolean =>
  LOWER_PART.some(([x0, y0, x1, y1]) => i > x0 * M - PART_TOL && i < x1 * M + PART_TOL && j > y0 * M - PART_TOL && j < y1 * M + PART_TOL);

/** A shape on its way from the model to a sink. */
interface Put {
  prim: Prim;
  /** a box's place at rest */
  box: BoxPrim["b"] | null;
  moves: Moves;
  foot: number;
  top: number;
  clear: boolean;
  /** first of its faces in the table (a box has five, some left out), -1: not there */
  face: number;
  /** bits by DIR: the box's faces to draw */
  sides: number;
  wall: boolean;
}
interface Whole {
  puts: Put[];
  thing: number;
  block: Block;
  casts: boolean;
  itemId: string | null;
}

export function compile(model: FloorModel): FloorBuffers {
  return new Compiler(model).run();
}

class Compiler {
  private readonly still = new MeshSink("still", false, 1 << 17);
  private readonly rising = new MeshSink("rising", true, 1 << 16);
  private readonly glass = new MeshSink("glass", true);
  private readonly lines = new LineSink("lines");
  private readonly glassLines = new LineSink("glassLines");
  private readonly sheets: Sheet[] = [];
  private readonly panes = new PaneRows();
  private readonly faces = new FaceTable();
  private readonly wholes: Whole[] = [];
  private readonly walls: Wall[] = [];
  private readonly records: ThingRecord[] = [NOBODY];
  private readonly items = new Map<string, { things: number[]; spans: (() => Span)[] }>();
  private hidden = 0;
  constructor(private readonly model: FloorModel) {}

  run(): FloorBuffers {
    const { model } = this, thingAt = 1, wallAt = thingAt + model.things.length;
    for (const t of model.things) this.addRecord(t.at, t.box, t.grow === "never" ? GROW.never : t.grow === "wall" ? GROW.wall : GROW.thing, t.hops, t.layer, t.room, t.itemId);
    for (const w of model.walls) this.addRecord([(w.b[0] + w.b[2]) / 2, (w.b[1] + w.b[3]) / 2, w.b[4]], w.b, GROW.wall, false, "both", null, w.itemId);
    model.walls.forEach((w, k) => this.takeWall(w, wallAt + k));
    model.things.forEach((t, k) => this.takeThing(t.prims, thingAt + k, this.blockOf(thingAt + k, t.layer), t.casts, t.itemId));
    const fight = coplanar(this.faces);
    for (const w of this.wholes) this.write(w);
    wallLines(this.lines, this.walls, (w, span) => {
      const { itemId } = this.records[w.thing]!;
      if (itemId !== null) this.items.get(itemId)!.spans.push(span);
    });
    const still = this.still.mesh(), rising = this.rising.rising(), glass = glassOf(this.glass, this.sheets), lines = this.lines.buffers(), glassLines = this.glassLines.buffers();
    const items = new Map<string, ItemRange>([...this.items].map(([id, r]) => [id, { things: r.things, spans: r.spans.map(s => s()) }]));
    const triangles = (m: MeshSink): number => (m.counts.a + m.counts.b + m.counts.c) / 3;
    return {
      still, rising, glass, lines, glassLines, items, thingAt, wallAt,
      leaves: leavesOf(model.leaves, this.records, thingAt),
      laptops: laptopPlaces(model.laptops, this.records, thingAt),
      things: this.records,
      panes: this.panes.table(),
      counts: {
        things: this.records.length - 1,
        vertices: still.vertices + rising.vertices + glass.vertices + lines.vertices + glassLines.vertices,
        triangles: { still: triangles(this.still), rising: triangles(this.rising), glass: triangles(this.glass), lines: triangles(this.lines.mesh), glassLines: triangles(this.glassLines.mesh) },
        hidden: this.hidden + fight.gone,
        moved: fight.moved,
      },
    };
  }

  // ---------------------------------------------------------------- first pass
  private addRecord(at: readonly [number, number, number], b: BoxPrim["b"], grow: ThingRecord["grow"], hops: boolean, layer: Layer, room: string | null, itemId: string | null): void {
    const inside = this.model.n === 1 && (layer === "lower" || inPart((b[0] + b[2]) / 2, (b[1] + b[3]) / 2));
    this.records.push({ x: at[0], y: at[2], z: at[1], grow, inPart: inside, hops, hx: (b[2] - b[0]) / 2, hz: (b[3] - b[1]) / 2, h: b[5] - b[4], room, itemId });
    if (itemId === null) return;
    const had = this.items.get(itemId);
    if (had) had.things.push(this.records.length - 1);
    else this.items.set(itemId, { things: [this.records.length - 1], spans: [] });
  }
  private blockOf(thing: number, layer: Layer): Block {
    if (this.model.n !== 1 || layer === "own") return 0;
    return layer === "lower" ? 2 : this.records[thing]!.inPart ? 1 : 0;
  }

  private takeWall(w: WallBox, thing: number): void {
    const { foot, top, moves } = wallRest(w), block = this.blockOf(thing, "both");
    const box = withHeights(w.b, { foot, top, moves }), prim: BoxPrim = { k: "box", b: box, c: w.c, shade: "plain", ...(w.grain ? { surface: "grain" } : {}) };
    const put: Put = { prim, box, moves, foot, top, clear: false, face: -1, sides: 31, wall: true };
    this.enter(put, thing);
    this.wholes.push({ puts: [put], thing, block, casts: false, itemId: w.itemId });
    this.walls.push({ x0: box[0], y0: box[1], x1: box[2], y1: box[3], foot, top, moves, c: w.c, cut: w.cut, block, thing });
  }

  private takeThing(prims: readonly Prim[], thing: number, block: Block, casts: boolean, itemId: string | null): void {
    const puts: Put[] = [], boxes: Put[] = [];
    for (const prim of prims) {
      const [lo, hi] = heights(prim), rest = restOf(prim.rule, lo, hi, this.panes);
      if (!rest) continue;
      const clear = prim.a !== undefined || (prim.k === "face" && !!prim.alphas) || rest.moves.mode === MODE.roof;
      const put: Put = { prim, box: prim.k === "box" ? withHeights(prim.b, rest) : null, moves: rest.moves, foot: rest.foot, top: rest.top, clear, face: -1, sides: 31, wall: rest.moves.mode === MODE.wall };
      puts.push(put);
      if (put.box) boxes.push(put);
      if (put.box && put.wall && !clear) this.walls.push({ x0: put.box[0], y0: put.box[1], x1: put.box[2], y1: put.box[3], foot: put.foot, top: put.top, moves: put.moves, c: prim.c, cut: 0, block, thing });
    }
    const hid = hiddenFaces(boxes.map((p): Solid => ({ b: p.box!, moves: p.moves, clear: p.clear })));
    boxes.forEach((p, k) => {
      for (let s = 0; s < 5; s++) if (hid[5 * k + s]) p.sides &= ~(1 << s);
      if (p.moves.mode === MODE.cut) p.sides &= hungSides(p.box!, p.moves);
    });
    for (const p of puts) this.enter(p, thing);
    this.wholes.push({ puts, thing, block, casts, itemId });
  }

  /** The shape's flat faces into the table. */
  private enter(p: Put, thing: number): void {
    const { prim, moves } = p;
    if (p.box) {
      this.hidden += 5 - bits(p.sides);
      if (p.clear) return;
      // (a wall's side is as high as it will be: what stands before it higher up must not lie in its plane either)
      const [x0, y0, x1, y1, z0, top1] = p.box, z1 = moves.mode === MODE.wall ? BACK_H : top1, side = paintOf(prim, false), top = paintOf(prim, true), F = this.faces;
      p.face = F.n;
      if (p.sides & 1) F.put(DIR.n, -y0, x0, x1, z0, z1, true, side, thing, moves);
      if (p.sides & 2) F.put(DIR.e, x1, y0, y1, z0, z1, true, side, thing, moves);
      if (p.sides & 4) F.put(DIR.s, y1, x0, x1, z0, z1, true, side, thing, moves);
      if (p.sides & 8) F.put(DIR.w, -x0, y0, y1, z0, z1, true, side, thing, moves);
      if (p.sides & 16) this.asHighAsWalls(F.put(DIR.up, top1, x0, x1, y0, y1, true, top, thing, moves), top1, moves, p.wall);
      return;
    }
    if (prim.k !== "face") return;
    if (!prim.both && prim.n[2] < NEVER_SEEN) {
      p.sides = 0;
      this.hidden++;
      return;
    }
    if (!p.clear) p.face = this.enterFace(prim, thing, moves);
  }
  private enterFace(p: FacePrim, thing: number, moves: Moves): number {
    const axis = p.n[0] * p.n[0] > 0.999999 ? 0 : p.n[1] * p.n[1] > 0.999999 ? 1 : p.n[2] * p.n[2] > 0.999999 ? 2 : -1;
    if (axis < 0) return -1;
    const along = p.n[axis as 0 | 1 | 2], s = along > 0 ? 1 : -1, u = axis === 0 ? 1 : 0, v = axis === 2 ? 1 : 2;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const q of p.pts) {
      u0 = Math.min(u0, q[u]);
      u1 = Math.max(u1, q[u]);
      v0 = Math.min(v0, q[v]);
      v1 = Math.max(v1, q[v]);
    }
    const full = p.pts.length === 4 && p.pts.every(q => (near(q[u], u0) || near(q[u], u1)) && (near(q[v], v0) || near(q[v], v1)));
    const dir = axis === 2 ? (s > 0 ? DIR.up : DIR.down) : axis === 0 ? (s > 0 ? DIR.e : DIR.w) : s > 0 ? DIR.s : DIR.n;
    const plane = s * p.pts[0]![axis as 0 | 1 | 2], k = this.faces.put(dir, plane, u0, u1, v0, v1, full, paintOf(p, false), thing, moves);
    if (dir === DIR.up) this.asHighAsWalls(k, plane, moves, false);
    return k;
  }
  /** A top that walls come up to: it goes over theirs, and over a lining's, which may have come out of its wall's already. */
  private asHighAsWalls(face: number, height: number, moves: Moves, wall: boolean): void {
    if (!wall && moves.mode === MODE.none && near(height, BACK_H)) this.faces.out[face] = 1.5 * STEP;
  }

  // ---------------------------------------------------------------- second pass
  private write(w: Whole): void {
    const marks = w.itemId === null ? null : [this.still, this.rising, this.glass, this.lines.mesh, this.glassLines.mesh].map(s => new Mark(s, w.block));
    for (const p of w.puts) {
      const { prim } = p, sink = p.clear ? this.glass : p.moves.mode === MODE.none && w.casts ? this.still : this.rising;
      const pen: Pen = { shade: SHADE_OF[prim.shade ?? "thing"], extra: extraOf(prim), surface: SURFACE[prim.surface ?? "none"], thing: w.thing, moves: p.moves };
      if (p.box) this.writeBox(sink, w.block, pen, p, p.box);
      else if (prim.k === "face") {
        if (!p.sides || (p.face >= 0 && this.faces.gone[p.face])) continue;
        this.sheet(sink, w.block, () => writeFace(sink, w.block, pen, prim, p.face < 0 ? 0 : this.faces.out[p.face]!, p.foot, p.top));
        if (prim.edge) outline(p.clear ? this.glassLines : this.lines, w.block, pen, prim.pts, prim.both ? null : prim.n, prim.edge.c, prim.edge.a, (p.foot + p.top) / 2);
      } else if (prim.k === "lathe") this.sheet(sink, w.block, () => writeLathe(sink, w.block, pen, prim));
      else if (prim.k === "sheet") this.sheet(sink, w.block, () => writeSheet(sink, w.block, pen, prim));
    }
    if (!marks || w.itemId === null) return;
    const spans = this.items.get(w.itemId)!.spans;
    for (const m of marks) {
      const span = m.end();
      if (span) spans.push(span);
    }
  }
  /** What is put into the glass is remembered, to be sorted. */
  private sheet(sink: MeshSink, block: Block, put: () => void): void {
    const start = sink.blocks[block].n;
    put();
    const count = sink.blocks[block].n - start;
    if (sink === this.glass && count) this.sheets.push({ block, start, count });
  }

  private writeBox(sink: MeshSink, block: Block, pen: Pen, p: Put, b: BoxPrim["b"]): void {
    const { prim } = p, a = prim.a ?? 1, F = this.faces, edge = prim.edge, L = p.clear ? this.glassLines : this.lines;
    // the top: its own colour, the same at every turn (what hangs on a wall keeps the light, as its other faces)
    const lit = p.moves.mode === MODE.cut || pen.shade > SHADE.asis, k = lit || pen.shade === SHADE.asis ? 1 : p.wall ? TOP.wall : pen.shade === SHADE.plain ? TOP.plain : TOP.thing;
    const topPen: Pen = lit ? pen : { ...pen, shade: SHADE.asis }, topC: Rgb = [prim.c[0] * k, prim.c[1] * k, prim.c[2] * k];
    for (let s = 0, face = p.face; s < 5; s++) {
      if (!(p.sides & (1 << s))) continue;
      const f = p.face < 0 ? -1 : face++;
      if (f >= 0 && F.gone[f]) continue;
      const out = f < 0 ? 0 : F.out[f]!, C = CORNERS[s]!, n = LOOKS[s]!, up = s === 4;
      sink.room(4);
      const first = sink.n, start = sink.blocks[block].n;
      for (let k = 0; k < 4; k++) {
        const c = C[k]!;
        sink.vertex(up ? topPen : pen, b[c[0]] + n[0] * out, b[c[1]] + n[1] * out, b[c[2]] + n[2] * out, n[0], n[1], n[2], up ? topC : prim.c, a, c[2] === 5 ? ROLE.top : ROLE.foot);
      }
      sink.fan(block, first, 4);
      if (sink === this.glass) this.sheets.push({ block, start, count: 6 });
      if (edge) outline(L, block, pen, C.map(([cx, cy, cz]) => [b[cx], b[cy], b[cz]] as const), n, edge.c, edge.a, (b[4] + b[5]) / 2);
    }
  }
}

type Corner = readonly [0 | 2, 1 | 3, 4 | 5];
/** A box's faces n, e, s, w, up: the corners (indices into Box6) counter-clockwise as seen in the world. */
const CORNERS: readonly (readonly Corner[])[] = [
  [[2, 1, 4], [0, 1, 4], [0, 1, 5], [2, 1, 5]],
  [[2, 3, 4], [2, 1, 4], [2, 1, 5], [2, 3, 5]],
  [[0, 3, 4], [2, 3, 4], [2, 3, 5], [0, 3, 5]],
  [[0, 1, 4], [0, 3, 4], [0, 3, 5], [0, 1, 5]],
  [[0, 3, 5], [2, 3, 5], [2, 1, 5], [0, 1, 5]],
];
const LOOKS: readonly (readonly [number, number, number])[] = [[0, -1, 0], [1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, 0, 1]];
const NOBODY: ThingRecord = { x: 0, y: 0, z: 0, grow: GROW.never, inPart: false, hops: false, hx: 0, hz: 0, h: 0, room: null, itemId: null };

const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-5;
const bits = (n: number): number => (n & 1) + ((n >> 1) & 1) + ((n >> 2) & 1) + ((n >> 3) & 1) + ((n >> 4) & 1);
/** What hangs on a wall: never its back; a flat thing only its face to the room. A corner's thing keeps all. */
function hungSides(b: BoxPrim["b"], m: Moves): number {
  if (m.n[2] || m.n[3]) return 31;
  const back = m.n[1] < 0 ? DIR.n : m.n[0] > 0 ? DIR.e : m.n[1] > 0 ? DIR.s : DIR.w;
  const thick = m.n[0] ? b[2] - b[0] : b[3] - b[1];
  return thick < FLAT - 1e-9 ? 1 << (back + 2) % 4 : 31 & ~(1 << back);
}
function extraOf(p: Prim): number {
  if (p.shade === "bag") return 255;
  if (p.shade === "velvet") return 0;
  return p.glow && p.glow > 1 ? Math.min(255, Math.round((p.glow - 1) * 64)) : 0;
}
/** One number for a face's looks. */
function paintOf(p: Prim, top: boolean): number {
  const c = (Math.round(p.c[0]) << 16) | (Math.round(p.c[1]) << 8) | Math.round(p.c[2]);
  return (((c * 8 + SHADE_OF[p.shade ?? "thing"]) * 4 + SURFACE[p.surface ?? "none"]) * 256 + extraOf(p)) * 2 + (top ? 1 : 0);
}
