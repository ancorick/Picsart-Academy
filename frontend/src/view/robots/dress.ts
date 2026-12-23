// A white robot's picture with what they have on, put together of the robot's own picture and the things' sheets
// (robots/master3d/tools/things_to_site.py: public/piecesV2/wear). A thing is rendered once, not in every colour: a sheet
// has for each frame its shine (how it looks painted black, with what is never painted and its soft shadow on the robot),
// its paint (how much light a colour adds at each point) and its depth. So a colour is laid here as light falls on it:
// black keeps its lights, white its shadows, a chain is metal in any colour. What lies over what is by the list's turn and
// by the depth: a hood hides the chain that goes under it, from whichever side one looks.
// Numbers only, no DOM: the map's worker (composer.ts), the wardrobe (picture.ts) and the tests use the same; the map's
// shader does the same sum (tables.ts gives it these numbers).
import { linearOf, ON_HEAD, secondOf, shadeOf, type Thing, type Worn } from "../../config/wear";

/** helmets: what the depth's 0..255 spans */
export const DEPTH = 2.6;
/** helmets: over so much one thing goes over into another where they cross */
export const SOFT = 0.03;
const SOFT_255 = (SOFT / DEPTH) * 255,
  KEEP = 0.045,
  ALL = 9;

/** What is under a thing, by the list, shows when it is nearer than it by this (helmets), fully by SOFT more. */
export function keepOf(t: Thing, u: Thing, behind: boolean): number {
  // on the head by turn alone; but headphones over a hat are seen only where they stand out of it, their band goes in
  // under it; over hair as they are, the band sunk in it
  if (t.on === "ears") return u.on !== "head" ? 0.12 : u.hair ? 0 : -0.1;
  if (ON_HEAD.includes(t.on) && ON_HEAD.includes(u.on)) return ALL;
  // trousers, a tuxedo's too, lie on their own shoe, laces and all: only the other leg's comes before them
  if (u.on === "feet" && (t.on === "bottom" || t.also?.includes("bottom"))) return 0.12;
  // (overalls: the top's hem is in them)
  if (t.on === "bottom" && u.on === "top") return 0.16;
  // a chain goes in under a hood behind; before, and on any other top, it lies whole, as a rucksack's straps do (on a
  // hood these are partly under it); a scarf is over a hood, a tie's band under the shirt's collar
  if (t.on === "necklace" && u.hood) return behind ? -0.08 : KEEP;
  if (u.on === "top" && (t.on === "necklace" || (t.on === "back" && !u.hood))) return 0.08;
  if (t.id === "scarf" && u.hood) return 0.2;
  if (t.id === "tie" && u.id === "shirt") return 0;
  return KEEP;
}

/** a byte of a picture as light */
const LIN = Float32Array.from({ length: 256 }, (_, v) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});
/** a byte of a paint picture: how much light it stands for */
const PAINT = Float32Array.from({ length: 256 }, (_, v) => 2 * (v / 255) ** 2);
const FINE = 8191;
/** light as a byte of a picture */
const SCREEN = Uint8Array.from({ length: FINE + 1 }, (_, k) => {
  const l = k / FINE;
  return Math.round(255 * (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055));
});

/** A picture, its colours multiplied by their alpha. */
export interface Picture {
  readonly w: number;
  readonly h: number;
  readonly px: Uint8ClampedArray;
}
/** The pixels of a part of a sheet, as getImageData gives them: not multiplied by alpha. */
export type ReadPart = (x: number, y: number, w: number, h: number) => Uint8ClampedArray;
/**
 * Where a thing's frame lies: x, y, w, h on the robot's own picture of that size (x, y may be negative; w, h are even),
 * then the corners in the sheet of its shine, paint (-1: none), depth and second paint (not there: none).
 */
export type Box = readonly number[];
/** A thing's json: of the half-size sheet and of the full-size ones, by "<side>-<pose>". No such key: nothing is seen. */
export interface Places {
  readonly s: Readonly<Record<string, Box>>;
  readonly f: Readonly<Record<string, Box>>;
}
/** A thing in one frame. */
export interface ThingFrame {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly shine: Uint8ClampedArray;
  readonly paint: Uint8Array | null;
  readonly second: Uint8Array | null;
  /** w / 2 x h / 2 */
  readonly depth: Uint8Array;
}
/** A thing to be laid on the robot. */
export interface Laid {
  readonly worn: Worn;
  readonly f: ThingFrame;
}
export interface Dressed extends Picture {
  /** its corner on the robot's own picture: a thing may reach out of it */
  readonly x0: number;
  readonly y0: number;
}

/**
 * The robot alone, of its picture's pixels; `small`: at half the size, four of its pixels to one, as the things' small
 * sheets are made.
 */
export function bare(d: Uint8ClampedArray, W: number, H: number, small: boolean): Picture {
  const s = small ? 2 : 1,
    w = Math.ceil(W / s),
    h = Math.ceil(H / s),
    px = new Uint8ClampedArray(w * h * 4);
  if (!small) {
    for (let k = 0; k < d.length; k += 4) {
      const a = d[k + 3];
      if (!a) continue;
      const q = a / 255;
      px[k] = d[k] * q;
      px[k + 1] = d[k + 1] * q;
      px[k + 2] = d[k + 2] * q;
      px[k + 3] = a;
    }
    return { w, h, px };
  }
  for (let y = 0, o = 0; y < h; y++)
    for (let x = 0; x < w; x++, o += 4) {
      let r = 0,
        g = 0,
        b = 0,
        a = 0;
      for (let j = y * 2; j < Math.min(H, y * 2 + 2); j++)
        for (let i = x * 2; i < Math.min(W, x * 2 + 2); i++) {
          const k = (j * W + i) * 4,
            q = d[k + 3] / 255;
          r += d[k] * q;
          g += d[k + 1] * q;
          b += d[k + 2] * q;
          a += d[k + 3];
        }
      px[o] = r / 4;
      px[o + 1] = g / 4;
      px[o + 2] = b / 4;
      px[o + 3] = a / 4;
    }
  return { w, h, px };
}

/** A grey picture: one number for a pixel (a plain loop: Uint8Array.from is a hundred times slower). */
function grey(d: Uint8ClampedArray): Uint8Array {
  const o = new Uint8Array(d.length >> 2);
  for (let k = 0, j = 0; k < o.length; k++, j += 4) o[k] = d[j];
  return o;
}
/** A thing's frame cut out of its sheet. */
export function frameOf(read: ReadPart, at: Box): ThingFrame {
  const [x, y, w, h, sx, sy, px, py, zx, zy, qx = -1, qy = -1] = at;
  return {
    x,
    y,
    w,
    h,
    shine: read(sx, sy, w, h),
    paint: px < 0 ? null : grey(read(px, py, w, h)),
    second: qx < 0 ? null : grey(read(qx, qy, w, h)),
    depth: grey(read(zx, zy, w / 2, h / 2)),
  };
}

/**
 * The robot with the things on, as large as all of it reaches.
 * @param on in the list's order (config/wear.ts `over`)
 * @param behind the robot is seen from behind
 */
export function dressed(b: Picture, on: readonly Laid[], behind: boolean): Dressed {
  let x0 = 0,
    y0 = 0,
    x1 = b.w,
    y1 = b.h;
  for (const { f } of on) {
    x0 = Math.min(x0, f.x);
    y0 = Math.min(y0, f.y);
    x1 = Math.max(x1, f.x + f.w);
    y1 = Math.max(y1, f.y + f.h);
  }
  const W = x1 - x0,
    H = y1 - y0,
    o = new Uint8ClampedArray(W * H * 4),
    near = new Uint8Array(W * H), // how near what is seen now is; 0: the robot itself
    whose = new Uint8Array(W * H); // and of which thing it is: its place in `on`
  for (let y = 0; y < b.h; y++) o.set(b.px.subarray(y * b.w * 4, (y + 1) * b.w * 4), ((y - y0) * W - x0) * 4);
  on.forEach(({ worn, f }, n) => {
    const [cr, cg, cb] = linearOf(shadeOf(worn.t, worn.color)),
      [dr, dg, db] = f.second ? linearOf(secondOf(worn.t, worn.color)) : [0, 0, 0],
      { shine, paint, second, depth } = f,
      keep = on.map((u) => (keepOf(worn.t, u.worn.t, behind) / DEPTH) * 255 + SOFT_255);
    for (let y = 0, k = 0; y < f.h; y++) {
      let q = (f.y - y0 + y) * W + f.x - x0;
      for (let x = 0; x < f.w; x++, k++, q++) {
        let a = shine[k * 4 + 3];
        if (!a) continue;
        const z = depth[(y >> 1) * (f.w >> 1) + (x >> 1)],
          under = near[q];
        if (under) {
          const v = (z - under + keep[whose[q]]) / SOFT_255;
          if (v <= 0) continue;
          if (v < 1) a *= v;
        }
        let r = shine[k * 4],
          gr = shine[k * 4 + 1],
          bl = shine[k * 4 + 2];
        const e = paint ? PAINT[paint[k]] : 0,
          i = second ? PAINT[second[k]] : 0;
        if (e > 0 || i > 0) {
          r = SCREEN[Math.min(FINE, (LIN[r] + e * cr + i * dr) * FINE) | 0];
          gr = SCREEN[Math.min(FINE, (LIN[gr] + e * cg + i * dg) * FINE) | 0];
          bl = SCREEN[Math.min(FINE, (LIN[bl] + e * cb + i * db) * FINE) | 0];
        }
        const t = q * 4,
          al = a / 255,
          no = 1 - al;
        o[t] = r * al + o[t] * no;
        o[t + 1] = gr * al + o[t + 1] * no;
        o[t + 2] = bl * al + o[t + 2] * no;
        o[t + 3] = a + o[t + 3] * no;
        if (a > 127) {
          whose[q] = n;
          if (z > under) near[q] = z;
        }
      }
    }
  });
  return { w: W, h: H, px: o, x0, y0 };
}

/** Colours multiplied by alpha made plain again, in place, as a canvas takes them. */
export function plain(px: Uint8ClampedArray): void {
  for (let k = 0; k < px.length; k += 4) {
    const a = px[k + 3];
    if (!a || a === 255) continue;
    const q = 255 / a;
    px[k] *= q;
    px[k + 1] *= q;
    px[k + 2] *= q;
  }
}
