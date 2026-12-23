// The panes against the old site's: letters by hash, a pane by its picture. The new glass is another set of faces than
// the old one (cells of one blended colour, drawn on the far side of the pane), so what must hold is what is seen:
// LOOKS are the OLD panes' colours at points of the screen, printed by node tools/golden/models-plants.mjs --golden
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { M } from "../../config/types";
import { rise } from "../heights";
import type { FacePrim, Prim, Rgb, Vec3 } from "../types";
import { bay } from "./bay";
import { darthvader } from "./darthvader";
import { FONT, markPrims, panePrims } from "./glass";
import type { PaneSpec } from "./glass";
import { hopper } from "./hopper";
import { knuth } from "./knuth";
import { ModelBuilder } from "./kit";
import { shannon } from "./shannon";
import { sirius } from "./sirius";

// ---------------------------------------------------------------- what is seen of a pane at a point of the screen
const FLOOR: Rgb = [206, 170, 128];
interface Seen { pts: [x: number, y: number, near: number][]; c: Rgb; a: number }
/** The side faces and the top of a box, as faces. */
function facesOf(p: Prim): { pts: readonly Vec3[]; n: Vec3 }[] {
  if (p.k === "face") return [p];
  if (p.k !== "box") return [];
  const [x0, y0, x1, y1, z0, z1] = p.b, wall = (ax: number, ay: number, bx: number, by: number, n: Vec3): { pts: Vec3[]; n: Vec3 } => ({ pts: [[ax, ay, z0], [bx, by, z0], [bx, by, z1], [ax, ay, z1]], n });
  return [wall(x0, y1, x1, y1, [0, 1, 0]), wall(x0, y0, x1, y0, [0, -1, 0]), wall(x1, y0, x1, y1, [1, 0, 0]), wall(x0, y0, x0, y1, [-1, 0, 0]), { pts: [[x0, y1, z1], [x1, y1, z1], [x1, y0, z1], [x0, y0, z1]], n: [0, 0, 1] }];
}
/** The heights its foot and top are at now, null: not there (scene/solids/rule.ts). */
function heightsNow(p: Prim, foot: number, top: number, vc: number, vs: number): [number, number] | null {
  if (p.rule?.m !== "pane") return [foot, top];
  const { n, part, zMax, topRail, topFrom } = p.rule, now = Math.min(rise(n!, vc, vs), zMax), under = topRail > 0 && now >= topFrom ? now - topRail : now;
  if (part === "text") return now >= top - 1e-4 ? [foot, top] : null;
  const lo = part === "topRail" ? under : foot, hi = part === "topRail" ? now : Math.min(top, part === "post" ? under : now);
  return hi > lo + 1e-4 ? [lo, hi] : null;
}
function seen(prims: readonly Prim[], vc: number, vs: number): Seen[] {
  return prims.flatMap(p =>
    facesOf(p).flatMap(({ pts, n }): Seen[] => {
      const nu = n[0] * vc - n[1] * vs, nv = n[0] * vs + n[1] * vc;
      if (nu + nv + 1.25 * n[2] <= 1e-9) return [];
      const b = p.k === "box" ? [p.b[4], p.b[5]] : [Math.min(...pts.map(q => q[2])), Math.max(...pts.map(q => q[2]))], flat = b[1]! - b[0]! < 1e-9;
      const now = heightsNow(p, p.k === "face" && flat ? 0 : b[0]!, b[1]!, vc, vs);
      if (!now) return [];
      const k = p.shade === "asis" ? 1 : n[2] ? 1.04 : 0.78 + (0.14 * (0.55 * nu - 0.8 * nv)) / Math.hypot(nu, nv);
      const at = ([x, y, h]: Vec3): [number, number, number] => {
        const u = x * vc - y * vs, v = x * vs + y * vc, z = n[2] || h > b[0]! + 1e-9 ? now[1] : now[0];
        return [(u - v) * 30, (u + v) * 15 - z * 24, u + v + 0.8 * z];
      };
      return [{ pts: pts.map(at), c: [p.c[0] * k, p.c[1] * k, p.c[2] * k], a: p.a ?? 1 }];
    }),
  );
}
/** How near the camera a face is at a point of the screen, null: not there. */
function nearAt({ pts }: Seen, x: number, y: number): number | null {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[i]!, [bx, by] = pts[j]!;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  if (!inside) return null;
  const [[x0, y0, d0], [x1, y1, d1], [x2, y2, d2]] = pts as [Seen["pts"][0], Seen["pts"][0], Seen["pts"][0]], det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
  return d0 + (((d1 - d0) * (y2 - y0) - (d2 - d0) * (y1 - y0)) * (x - x0) + ((x1 - x0) * (d2 - d0) - (x2 - x0) * (d1 - d0)) * (y - y0)) / det;
}
function colourAt(faces: readonly Seen[], x: number, y: number): Rgb {
  const here = faces.flatMap(f => { const d = nearAt(f, x, y); return d === null || !f.a ? [] : [{ f, d }]; }).sort((a, b) => a.d - b.d);
  const wall = here.findLastIndex(({ f }) => f.a === 1);
  let c: Rgb = wall < 0 ? FLOOR : here[wall]!.f.c;
  for (const { f } of here.slice(wall + 1)) c = [c[0] + (f.c[0] - c[0]) * f.a, c[1] + (f.c[1] - c[1]) * f.a, c[2] + (f.c[2] - c[2]) * f.a];
  return c;
}

// ---------------------------------------------------------------- the old panes' looks
const ALONG = [1, 3.2, 5.5, 8, 11], HIGH = [0.03, 0.2, 0.5, 0.8, 0.97, 1.2, 1.45, 1.6, 2, 2.3];
/** a letter a channel: 35 + a third of it; the points along the pane (twelfths) by those up it (metres); four turns */
const LOOKS: Readonly<Record<string, readonly string[]>> = {
  bay: ["))*_\\Y_\\Y_\\Y))*h\\Nh\\Nh\\Nh\\Nh\\N))*_\\Y_\\Y_\\Y))*h\\Nh\\Nh\\Nh\\Nh\\N))*_\\Y_\\Y_\\Y))*h\\Nh\\Nh\\Nh\\Nh\\N))*_\\Y_\\Y_\\Y))*h\\Nh\\Nh\\Nh\\Nh\\N))*_\\Y_\\Y_\\Y))*h\\Nh\\Nh\\Nh\\Nh\\N", "++,a]Za]Za]Z++,h\\Nh\\Nh\\Nh\\Nh\\N++,a]Za]Za]Z++,h\\Nh\\Nh\\Nh\\Nh\\N++,a]Za]Za]Z++,h\\Nh\\Nh\\Nh\\Nh\\N++,a]Za]Za]Z++,h\\Nh\\Nh\\Nh\\Nh\\N++,a]Za]Za]Z++,h\\Nh\\Nh\\Nh\\Nh\\N", "))*_\\Y_\\Y_\\Y))*h\\Nh\\Nh\\Nh\\Nh\\N))*_\\Y_\\Y_\\Y))*h\\Nh\\Nh\\Nh\\Nh\\N))*_\\Y_\\Y_\\Y))*h\\Nh\\Nh\\Nh\\Nh\\N))*_\\Y_\\Y_\\Y))*h\\Nh\\Nh\\Nh\\Nh\\N))*_\\Y_\\Y_\\Y))*h\\Nh\\Nh\\Nh\\Nh\\N", "++,a]Za]Za]Z++,h\\Nh\\Nh\\Nh\\Nh\\N++,a]Za]Za]Z++,h\\Nh\\Nh\\Nh\\Nh\\N++,a]Za]Za]Z++,h\\Nh\\Nh\\Nh\\Nh\\N++,a]Za]Za]Z++,h\\Nh\\Nh\\Nh\\Nh\\N++,a]Za]Za]Z++,h\\Nh\\Nh\\Nh\\Nh\\N"],
  darthvader: [",,-ehdehdehdie[h\\Nh\\Nh\\Nh\\Nh\\N,,-ehdehdehdie[h\\Nh\\Nh\\Nh\\Nh\\N,,-ehdehdehdie[h\\Nh\\Nh\\Nh\\Nh\\N,,-ehdehdehdie[h\\Nh\\Nh\\Nh\\Nh\\N,,-ehdehdehdie[h\\Nh\\Nh\\Nh\\Nh\\N", ",,-fiefiefiefiefied_Vd_Vd_Vd_V,,-fiefiefiefiefied_Vd_Vd_Vd_V,,-fiefiefiefiefied_Vd_Vd_Vd_V,,-fiefiefiefiefied_Vd_Vd_Vd_V,,-fiefiefiefiefied_Vd_Vd_Vd_V", ",,-ehdehdehdehdehd_ZP_ZP_ZP_ZP,,-ehdehdehdehdehd_ZP_ZP_ZP_ZP,,-ehdehdehdehdehd_ZP_ZP_ZP_ZP,,-ehdehdehdehdehd_ZP_ZP_ZP_ZP,,-ehdehdehdehdehd_ZP_ZP_ZP_ZP", ",,-fiefiefieie[h\\Nh\\Nh\\Nh\\Nh\\N,,-fiefiefieie[h\\Nh\\Nh\\Nh\\Nh\\N,,-fiefiefieie[h\\Nh\\Nh\\Nh\\Nh\\N,,-fiefiefieie[h\\Nh\\Nh\\Nh\\Nh\\N,,-fiefiefieie[h\\Nh\\Nh\\Nh\\Nh\\N"],
  hopper: [",,-^ZR^ZRjjggd^h\\Nh\\Nh\\Nh\\Nh\\N,,-++,++,++,++,h\\Nh\\Nh\\Nh\\Nh\\N,,-^ZR^ZRjjggd^h\\Nh\\Nh\\Nh\\Nh\\N,,-^ZR^ZRjjggd^h\\Nh\\Nh\\Nh\\Nh\\N,,-^ZR^ZRjjggd^h\\Nh\\Nh\\Nh\\Nh\\N", ",,-b_Xb_Xkkikkikkikkikkikki,,-,,-))*))*))*))*))*))*))*))*))*,,-b_Xb_Xkkikkikkikkikkikki,,-,,-b_Xb_Xkkikkikkikkikkikki,,-,,-b_Xb_Xkkikkikkikkikkikki,,-", ",,-^ZR^ZRjjgjjgjjgjjgjjgjjg,,-))*))*))*))*))*))*))*))*))*))*,,-^ZR^ZRjjgjjgjjgjjgjjgjjg,,-,,-^ZR^ZRjjgjjgjjgjjgjjgjjg,,-,,-^ZR^ZRjjgjjgjjgjjgjjgjjg,,-", ",,-b_Xb_Xkkigd^h\\Nh\\Nh\\Nh\\Nh\\N++,++,++,++,gd^h\\Nh\\Nh\\Nh\\Nh\\N,,-b_Xb_Xkkigd^h\\Nh\\Nh\\Nh\\Nh\\N,,-b_Xb_Xkkigd^h\\Nh\\Nh\\Nh\\Nh\\N,,-b_Xb_Xkkigd^h\\Nh\\Nh\\Nh\\Nh\\N"],
  knuth: [",,-^ZRkkikkigd^h\\Nh\\Nh\\Nh\\Nh\\N,,-^ZRkkikkigd^h\\Nh\\Nh\\Nh\\Nh\\N,,-^ZRkkikkigd^h\\Nh\\Nh\\Nh\\Nh\\N,,-^ZRkkikkigd^h\\Nh\\Nh\\Nh\\Nh\\N,,-^ZRkkikkigd^h\\Nh\\Nh\\Nh\\Nh\\N", ",,-b_Xllkllkllkllkllkb_Xb_X++,,,-b_Xllkllkllkllkllkb_Xb_X++,,,-b_Xllkllkllkllkllkb_Xb_X++,,,-b_Xllkllkllkllkllkb_Xb_X++,,,-b_Xllkllkllkllkllkb_Xb_X++,", ",,-^ZRkkikkikkikkikki^ZR^ZR))*,,-^ZRkkikkikkikkikki^ZR^ZR))*,,-^ZRkkikkikkikkikki^ZR^ZR))*,,-^ZRkkikkikkikkikki^ZR^ZR))*,,-^ZRkkikkikkikkikki^ZR^ZR))*", ",,-b_Xllkllkgd^h\\Nh\\Nh\\Nh\\Nh\\N,,-b_Xllkllkgd^h\\Nh\\Nh\\Nh\\Nh\\N,,-b_Xllkllkgd^h\\Nh\\Nh\\Nh\\Nh\\N,,-b_Xllkllkgd^h\\Nh\\Nh\\Nh\\Nh\\N,,-b_Xllkllkgd^h\\Nh\\Nh\\Nh\\Nh\\N"],
  shannon: [",,-b_Xllkllkllkllkllkllkb_X++,,,-b_Xllkllkllkllkllkllkb_X++,,,-b_Xb_Xb_Xb_Xb_Xb_Xb_Xb_X++,,,-llkllkllkllkllkllkllkllk++,,,-llkllkllkllkllkllkllkllk++,", ",,-^ZRkkikkikkikkikkikki^ZR))*,,-^ZRkkikkikkikkikkikki^ZR))*,,-^ZR^ZR^ZR^ZR^ZR^ZR^ZR^ZR))*,,-kkikkikkikkikkikkikkikki))*,,-kkikkikkikkikkikkikkikki))*", ",,-b_Xllkllkgd^h\\Nh\\Nh\\Nh\\Nh\\N,,-b_Xllkllkgd^h\\Nh\\Nh\\Nh\\Nh\\N,,-b_Xb_Xb_Xgd^h\\Nh\\Nh\\Nh\\Nh\\N,,-llkllkllkgd^h\\Nh\\Nh\\Nh\\Nh\\N,,-llkllkllkgd^h\\Nh\\Nh\\Nh\\Nh\\N", ",,-^ZRkkikkigd^h\\Nh\\Nh\\Nh\\Nh\\N,,-^ZRkkikkigd^h\\Nh\\Nh\\Nh\\Nh\\N,,-^ZR^ZR^ZRgd^h\\Nh\\Nh\\Nh\\Nh\\N,,-kkikkikkigd^h\\Nh\\Nh\\Nh\\Nh\\N,,-kkikkikkigd^h\\Nh\\Nh\\Nh\\Nh\\N"],
  sirius: [",,-ac`ac`ac`icZh\\Nh\\Nh\\Nh\\Nh\\N,,-ac`ac`ac`icZh\\Nh\\Nh\\Nh\\Nh\\N,,-ac`ac`ac`icZh\\Nh\\Nh\\Nh\\Nh\\NEIHEIHEIHEIHMQPh\\Nh\\Nh\\Nh\\Nh\\N,,-ac`ac`ac`icZh\\Nh\\Nh\\Nh\\Nh\\N", ",,-bdabdabdabdabdabdad^Ud^Ud^U,,-bdabdabdabdabdabdad^Ud^Ud^U,,-bdabdabdabdabdabdad^Ud^Ud^U>@@>@@>@@>@@>@@>@@>@@>@@>@@>@@,,-bdabdabdabdabdabdad^Ud^Ud^U", ",,-ac`ac`ac`ac`ac`ac`_YP_YP_YP,,-ac`ac`ac`ac`ac`ac`_YP_YP_YP,,-ac`ac`ac`ac`ac`ac`_YP_YP_YP,,-EIHEIHEIHEIHEIHEIHEIHEIHEIH,,-ac`ac`ac`ac`ac`ac`_YP_YP_YP", ",,-bdabdabdaicZh\\Nh\\Nh\\Nh\\Nh\\N,,-bdabdabdaicZh\\Nh\\Nh\\Nh\\Nh\\N,,-bdabdabdaicZh\\Nh\\Nh\\Nh\\Nh\\N,,->@@>@@>@@>@@h\\Nh\\Nh\\Nh\\Nh\\N,,-bdabdabdaicZh\\Nh\\Nh\\Nh\\Nh\\N"],
};
class Panes extends ModelBuilder {
  readonly panes: PaneSpec[] = [];
  override pane(s: PaneSpec): this {
    this.panes.push(s);
    return this;
  }
}
const paneOf = (build: (m: ModelBuilder) => void): PaneSpec => {
  const m = new Panes();
  build(m);
  return m.panes[0]!;
};
const ROOMS = { bay, darthvader, hopper, knuth, shannon, sirius };

describe("a pane looks as the old one at every quarter turn", () => {
  it.each(Object.entries(ROOMS))("%s", (name, build) => {
    const s = paneOf(build), prims = panePrims(s);
    LOOKS[name]!.forEach((row, turn) => {
      const vc = Math.round(Math.cos((turn * Math.PI) / 2)), vs = Math.round(Math.sin((turn * Math.PI) / 2)), faces = seen(prims, vc, vs), off: string[] = [];
      ALONG.forEach((k, a) =>
        HIGH.forEach((z, h) => {
          const u = (s.lo + ((s.hi - s.lo) * k) / 12) * M, [i, j] = s.ax ? [u, s.c * M] : [s.c * M, u], [p, q] = [i * vc - j * vs, i * vs + j * vc];
          const c = colourAt(faces, (p - q) * 30, (p + q) * 15 - z * M * 24);
          const far = Math.max(...c.map((v, n) => Math.abs(v - 3 * (row.charCodeAt((a * HIGH.length + h) * 3 + n) - 35))));
          if (far > 9) off.push(`${k}/12 ${z} m: ${c.map(Math.round)}`);
        }),
      );
      // (a point on a border may fall to either side of it: the old films and frame lay on one plane)
      expect(off.length, `turn ${turn}: ${off.join("; ")}`).toBeLessThanOrEqual(2);
    });
  });
});

describe("the letters", () => {
  it("are the old ones", () => {
    expect(createHash("sha1").update(Object.entries(FONT).map(([k, r]) => `${k} ${r.join(" ")}`).join("\n")).digest("hex").slice(0, 16)).toBe("e7e586464733eb9f");
  });
  const PANE = { c: 4, z1: 2.2 }, TEXT = { u0: 1, u1: 3, align: "left", top: 1.5, q: 0.02 } as const;
  const facesTo = (prims: readonly Prim[], n: Vec3): FacePrim[] => prims.filter((p): p is FacePrim => p.k === "face" && p.n.every((v, k) => v === n[k]));
  it.each([[1, [0, 1, 0], [0, -1, 0]], [0, [1, 0, 0], [-1, 0, 0]]] as const)("read left to right on both faces, axis %d", (ax, one, other) => {
    const prims = markPrims({ ax, texts: [{ ...TEXT, text: "L" }] }, PANE);
    for (const n of [one, other] as Vec3[]) {
      const cells = facesTo(prims, n), along = ax ? 0 : 1, right = ax ? n[1] : -n[0]; // to the right for who looks at it: +x from the south, -y from the east
      expect(cells).toHaveLength(7);
      const start = Math.min(...cells.flatMap(f => f.pts.map(p => p[along] * right))), foot = cells.find(f => Math.max(...f.pts.map(p => p[along] * right)) > start + 0.02 * M * 1.5)!;
      expect(start).toBeCloseTo((right > 0 ? TEXT.u0 : -TEXT.u1) * M, 9);
      // the L's bar is its lowest row, going right from its stem
      expect(Math.min(...foot.pts.map(p => p[2]))).toBeCloseTo((TEXT.top - 7 * TEXT.q) * M, 9);
      expect(cells.every(f => Math.abs(f.pts[0]![1 - along] - PANE.c * M) > 0.025 * M)).toBe(true);
    }
  });
  it("an unknown letter is an empty place, and nothing is written over the pane's top", () => {
    expect(markPrims({ ax: 1, texts: [{ ...TEXT, text: "?" }] }, PANE)).toEqual([]);
    expect(markPrims({ ax: 1, texts: [{ ...TEXT, text: "A", top: 2.3 }] }, PANE)).toEqual([]);
  });
});

it("no two cells of glass lie over one another: one colour laid over another is not the blended one", () => {
  for (const build of Object.values(ROOMS)) {
    const s = paneOf(build), near = panePrims(s).filter((p): p is FacePrim => p.k === "face" && !!p.a && !p.n[2] && (s.ax ? p.n[1] : p.n[0]) === 1);
    const boxes = near.map(({ pts }) => [0, 1].flatMap(k => { const v = pts.map(p => (k ? p[2] : p[s.ax ? 0 : 1])); return [Math.min(...v), Math.max(...v)]; }));
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach(b => expect(Math.min(a[1]!, b[1]!) - Math.max(a[0]!, b[0]!) > 1e-6 && Math.min(a[3]!, b[3]!) - Math.max(a[2]!, b[2]!) > 1e-6).toBe(false)));
  }
});
