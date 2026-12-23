// The rooms' own floors: tiles of 60 cm with seams, dark ones mottled (02-ground.md 2.4). The models lay them as the old
// site did, rectangle by rectangle, seams too (FloorModel.flats). A seam is 12 mm: as geometry it crawls when seen from
// afar, so here the seams go back into a rule of the quad they lie on, and the shader draws them.
import { M } from "../../config/types";
import type { Rect, Rgb, Vec2 } from "../../config/types";
import type { Flat } from "../types";
import { minus } from "./cut";
import { Y } from "./types";
import type { GroundQuad } from "./types";

export const SEAM_STEP = 0.6 * M;
export const SEAM_W = 0.012 * M;

export interface Covering {
  rect: Rect;
  c: Rgb;
  seam: Rgb | null;
  /** seams lie at seamAt + k * SEAM_STEP, k >= 1 */
  seamAt: Vec2;
  /** lighter and darker tiles */
  mottles: readonly { rect: Rect; c: Rgb }[];
  /** on top of all, seams too: mats, a recess in its own shade. None over another. */
  mats: readonly { rect: Rect; c: Rgb }[];
}

const E = 1e-6;
const within = (a: Rect, b: Rect): boolean => a[0] > b[0] - E && a[1] > b[1] - E && a[2] < b[2] + E && a[3] < b[3] + E;
const thin = (v: number): boolean => Math.abs(v - SEAM_W) < E;

/**
 * The coverings out of a floor's flats, in their order. A flat lying in a covering before it is a seam of it when 12 mm
 * wide, a mottle when it comes before the seams, a mat after them. Not rugs, and not what is see-through: Study Place's
 * platform and its strip of light have rules of their own (surfaces.ts, contact.ts).
 */
export function coveringsOf(flats: readonly Flat[]): Covering[] {
  type Draft = { rect: Rect; c: Rgb; seam: Rgb | null; seamAt: [number, number]; found: [boolean, boolean]; mottles: { rect: Rect; c: Rgb }[]; mats: { rect: Rect; c: Rgb }[] };
  const out: Draft[] = [];
  for (const f of flats) {
    if (f.rug || f.a < 1) continue;
    const r = f.rect, on = out.findLast(c => within(r, c.rect));
    if (!on) {
      out.push({ rect: r, c: f.c, seam: null, seamAt: [r[0], r[1]], found: [false, false], mottles: [], mats: [] });
      continue;
    }
    const alongY = thin(r[2] - r[0]);
    if (alongY || thin(r[3] - r[1])) {
      const k = alongY ? 0 : 1;
      // (the first seam of each way says where the tiles are counted from)
      if (!on.found[k]) on.seamAt[k] = r[k] - SEAM_STEP;
      on.found[k] = true;
      on.seam = f.c;
    } else if (on.seam) on.mats = [...on.mats.flatMap(m => minus(m.rect, r).map(rect => ({ rect, c: m.c }))), { rect: r, c: f.c }];
    else on.mottles.push({ rect: r, c: f.c });
  }
  return out;
}

const NONE = [false, false, false, false] as const, ZERO = [0, 0, 0, 0] as const;
/** A few mottles begin past the covering's edge they are cut at: inside out, a hair of colour under the wall. */
const upright = ([x0, z0, x1, z1]: Rect): Rect => [Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)];
/** No shade of the walls and no light of the windows on them: they were painted over both. */
export function coveringQuads(c: Covering): GroundQuad[] {
  const quad = (rect: Rect, base: Rgb, y: number, seam: Rgb | null): GroundQuad => ({ rect, y, oak: false, base, tint: null, over: null, seam, seamAt: c.seamAt, shade: NONE, shadeMid: ZERO, room: c.rect, sun: false });
  return [quad(c.rect, c.c, Y.covering, c.seam), ...c.mottles.map(m => quad(upright(m.rect), m.c, Y.mottle, c.seam)), ...c.mats.map(m => quad(m.rect, m.c, Y.mat, null))];
}
