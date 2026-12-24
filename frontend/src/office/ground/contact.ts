// What lies on the floor beside the quads: dark spots under a few things where no shadow map is (Low; elsewhere they
// would be there twice), and the warm strip of light along Study Place (02-ground.md 2.9, 2.12). The old map had no
// shade under tables, chairs and cabinets: none here either.
import { M } from "../../config/types";
import type { Vec2 } from "../../config/types";
import type { FloorModel, PlanObject, SheetPrim, Thing } from "../types";
import { SOFA_PAST, sofaTip, sofaWidth } from "../models/sofa";
import { WALL_T } from "../storeys";
import { PART, PLATFORM_ROOM } from "./surfaces";
import { Y } from "./types";
import type { Contact, LedStrip, MarksMesh } from "./types";

type Floor = Pick<FloorModel, "n" | "rooms" | "objects" | "things">;

/**
 * A stroke w px wide on the screen is this much wider than w / 30 tiles on the floor when it runs along one of the
 * plan's axes (seen at a slant), at each quarter of the turn.
 */
export const SLANT = Math.sqrt(5) / 2;
/** half the hall sofa's depth, metres (the old sofa.js), and how much wider its spot is; it lies `off` tiles to the south-east */
const SOFA_HALF = 0.72, SOFA_SPOT = 1.06, SOFA_OFF = 0.06;

/** The sofa's outline from what keeps people off it: squares along its spine every 35 cm, then one past each end. */
function sofaSpot(blocks: readonly PlanObject[]): Contact | null {
  const spine = blocks.slice(0, -2).map((o): Vec2 => [o.ci, o.cj]);
  if (spine.length < 3) return null;
  const first = blocks[blocks.length - 2]!, last = blocks[blocks.length - 1]!, half = SOFA_HALF * M;
  const unit = (x: number, y: number): Vec2 => {
    const d = Math.sqrt(x * x + y * y) || 1;
    return [x / d, y / d];
  };
  // (the squares stop short of the spine's own end; the one past it says where that is)
  const tail = spine[spine.length - 1]!, on = unit(last.ci - tail[0], last.cj - tail[1]);
  spine.push([last.ci - on[0] * SOFA_PAST * half, last.cj - on[1] * SOFA_PAST * half]);
  const way = (k: number): Vec2 => {
    if (k === 0) return unit(spine[0]![0] - first.ci, spine[0]![1] - first.cj);
    if (k === spine.length - 1) return unit(last.ci - spine[k]![0], last.cj - spine[k]![1]);
    return unit(spine[k + 1]![0] - spine[k - 1]![0], spine[k + 1]![1] - spine[k - 1]![1]);
  };
  // the ends are rounded points: rows across the spine, narrower and narrower (w: the left side's and the right one's)
  const rows: { p: Vec2; t: Vec2; w: readonly [number, number] }[] = [];
  const cap = (k: number, sign: -1 | 1): void => {
    for (let c = 1; c <= 9; c++) {
      const turn = (sign < 0 ? 10 - c : c) / 9, f = sign < 0 ? 0 : 1, l = sofaTip(f, -1, turn), r = sofaTip(f, 1, turn), t = way(k), d = sign * half * r.past;
      rows.push({ p: [spine[k]![0] + t[0] * d, spine[k]![1] + t[1] * d], t, w: [l.wide, r.wide] });
    }
  };
  cap(0, -1);
  spine.forEach((p, k) => {
    const f = k / (spine.length - 1);
    rows.push({ p, t: way(k), w: [sofaWidth(f, -1), sofaWidth(f, 1)] });
  });
  cap(spine.length - 1, 1);
  const side = (sign: -1 | 1): Vec2[] => rows.map(({ p, t, w: both }) => {
    const w = both[sign < 0 ? 0 : 1];
    return [p[0] - t[1] * sign * half * SOFA_SPOT * w + SOFA_OFF, p[1] + t[0] * sign * half * SOFA_SPOT * w + SOFA_OFF];
  });
  return { kind: "sofa", outline: [...side(1), ...side(-1).reverse()], c: [12, 8, 4], alpha: 0.32, soft: 0.03 };
}
const isBag = (t: Thing): SheetPrim | undefined => t.prims.find((p): p is SheetPrim => p.k === "sheet" && p.shade === "bag");
/** the middle of a bean bag's foot: of the ring it stands on (its box leans away from there) */
export function bagFoot(p: SheetPrim): Vec2 {
  let x = 0, y = 0, n = 0, low = Infinity;
  for (let k = 2; k < p.pos.length; k += 3) low = Math.min(low, p.pos[k]!);
  // (a closed ring has its first column twice)
  for (let k = 0; k < p.pos.length; k += 3)
    if (p.pos[k + 2]! < low + 1e-4 && (k / 3) % (p.cols + 1) !== p.cols) {
      x += p.pos[k]!;
      y += p.pos[k + 1]!;
      n++;
    }
  return [x / n, y / n];
}
export const bagsOf = (floor: Pick<FloorModel, "things">): { at: Vec2; prim: SheetPrim }[] => floor.things.flatMap(t => {
  const prim = isBag(t);
  return prim ? [{ at: bagFoot(prim), prim }] : [];
});

/** An editor's thing that was a picture stood on a round spot: full in its middle only. */
const isPicture = (o: PlanObject): boolean => o.custom && o.drawn && !o.flat && !o.wallLike && !o.glass && o.piece !== "box" && o.piece !== "chair";
function roundSpot(o: PlanObject): Contact {
  const r = (o.L + o.D) * 0.2546, n = 24;
  const outline = Array.from({ length: n }, (_, k): Vec2 => {
    const a = ((k + 0.5) / n) * 2 * Math.PI;
    return [o.ci + 0.3 * r * Math.cos(a), o.cj + 0.3 * r * Math.sin(a)];
  });
  return { kind: "thing", outline, c: [30, 40, 70], alpha: 0.16, soft: 0.7 * r };
}

/** The squares that keep people off the hall's sofa: its model draws it, it is none of the editor's. */
const isHallSofa = (o: PlanObject): boolean => o.piece === "hall-sofa" && !o.drawn && !o.custom;

/** The spots under the hall's sofa, the bean bags and the editor's things. */
export function contacts(floor: Floor): Contact[] {
  const sofa = sofaSpot(floor.objects.filter(isHallSofa));
  const bags = bagsOf(floor).map(({ at: [x, y] }): Contact => ({
    kind: "bag",
    outline: [[x - 0.44 * M, y], [x, y - 0.42 * M], [x + 0.44 * M, y], [x, y + 0.42 * M]],
    c: [0, 0, 0],
    alpha: 0.22,
    soft: 0.03,
  }));
  return [...(sofa ? [sofa] : []), ...bags, ...floor.objects.filter(isPicture).map(roundSpot)];
}

/** Study Place's strip along its edge to the hall; null: no such room. */
export function ledStrip(floor: Pick<FloorModel, "rooms">): LedStrip | null {
  const r = floor.rooms.find(q => q.id === PLATFORM_ROOM);
  if (!r) return null;
  return {
    x: r.i0 - 0.05,
    y0: r.j0 + 0.05,
    y1: r.j0 + r.d - WALL_T / 2 - 0.07,
    layers: [
      { w: 0.32 * SLANT, c: [255, 226, 170], a: 0.16 },
      { w: 0.12 * SLANT, c: [255, 236, 196], a: 0.35 },
      { w: 0.03 * SLANT, c: [255, 250, 236], a: 0.95 },
    ],
  };
}

/** Outwards at every corner of a closed outline; corners that fall together get the same way. */
function outwards(outline: readonly Vec2[]): Vec2[] {
  const n = outline.length;
  let area = 0;
  const edges = outline.map((p, k): Vec2 => {
    const q = outline[(k + 1) % n]!;
    area += p[0] * q[1] - q[0] * p[1];
    return [q[1] - p[1], p[0] - q[0]];
  });
  const some = (k: number, step: 1 | -1): Vec2 => {
    for (let m = 0; m < n; m++) {
      const e = edges[(((k + m * step) % n) + n) % n]!, d = Math.sqrt(e[0] * e[0] + e[1] * e[1]);
      if (d > 1e-9) return [e[0] / d, e[1] / d];
    }
    return [0, 0];
  };
  return outline.map((_, k) => {
    const a = some(k - 1, -1), b = some(k, 1), x = a[0] + b[0], y = a[1] + b[1], d = (Math.sqrt(x * x + y * y) || 1) * (area > 0 ? 1 : -1);
    return [x / d, y / d];
  });
}

/** One mesh of all that. spots: with the contacts (Low), else the strip alone. Drawn in the order of its index. */
export function marksMesh(floor: Floor, spots: boolean): MarksMesh {
  const at: number[] = [], rgba: number[] = [], spot: number[] = [], across: number[] = [], outside: number[] = [], inPart: number[] = [];
  const point = (x: number, z: number, c: readonly number[], a: number, isSpot: 0 | 1, off = 0): number => {
    at.push(x, Y.mark, z);
    rgba.push(c[0]!, c[1]!, c[2]!, Math.round(a * 255));
    spot.push(isSpot);
    across.push(off);
    return at.length / 3 - 1;
  };
  const listOf = (x: number, z: number): number[] => (floor.n === 1 && x > PART[0] && x < PART[2] && z > PART[1] && z < PART[3] ? inPart : outside);
  if (spots)
    for (const s of contacts(floor)) {
      const n = s.outline.length, to = listOf(...s.outline[0]!), out = outwards(s.outline);
      const inner = s.outline.map(([x, z]) => point(x, z, s.c, s.alpha, 1));
      const outer = s.outline.map(([x, z], k) => point(x + out[k]![0] * s.soft, z + out[k]![1] * s.soft, s.c, 0, 1));
      // point k looks at point n - 1 - k across the outline: a strip between them
      for (let k = 0; k + 1 < n / 2; k++) to.push(inner[k]!, inner[n - 1 - k]!, inner[k + 1]!, inner[k + 1]!, inner[n - 1 - k]!, inner[n - 2 - k]!);
      for (let k = 0; k < n; k++) {
        const l = (k + 1) % n;
        to.push(inner[k]!, inner[l]!, outer[k]!, outer[k]!, inner[l]!, outer[l]!);
      }
    }
  const led = ledStrip(floor);
  for (const { w, c, a } of led ? led.layers : []) {
    const { x, y0, y1 } = led!, to = listOf(x, y0 + 0.1), half = w / 2, s = Math.min(half, 0.02);
    // (its sides fade over a hair, so that a stroke thinner than a pixel does not crawl)
    const rows = ([[-half - s, 0], [-half + s, a], [half - s, a], [half + s, 0]] as const).map(([d, e]) => [point(x + d, y0, c, e, 0, d), point(x + d, y1, c, e, 0, d)] as const);
    for (let k = 0; k < 3; k++) to.push(rows[k]![0], rows[k]![1], rows[k + 1]![0], rows[k + 1]![0], rows[k]![1], rows[k + 1]![1]);
  }
  return { position: new Float32Array(at), color: new Uint8Array(rgba), spot: new Uint8Array(spot), across: new Float32Array(across), index: new Uint16Array([...outside, ...inPart]), a: outside.length, b: inPart.length };
}
