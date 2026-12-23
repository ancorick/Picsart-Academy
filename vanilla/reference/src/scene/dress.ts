// @ts-nocheck
// A white robot's picture with what they have on (wear.js), put together of the robot's own picture and the things' sheets
// (robots/master3d/tools/things_to_site.py: piecesV2/wear). A thing is rendered once, not in every colour: a sheet has for
// each frame its shine (how it looks painted black, with what is never painted and its soft shadow on the robot), its
// paint (how much light a colour adds at each point) and its depth. So a colour is laid here as light falls on it: black
// keeps its lights, white its shadows, a chain is metal in any colour. What lies over what is by the list's turn and by the
// depth: a hood hides the chain that goes under it, from whichever side one looks.
// Numbers only: the pictures are loaded and the results kept by pictures.js.
import { partsOf, shadeOf, secondOf, ON_HEAD } from "../config/wear";

const DEPTH = 2.6, // (h: what the depth's 0..255 spans)
  SOFT = (0.03 / DEPTH) * 255,
  KEEP = 0.045,
  ALL = 9;
/**
 * What is under a thing, by the list, shows when it is nearer than it by this (h), fully by SOFT more.
 * @param {import("./wear.js").Thing} t the thing @param {import("./wear.js").Thing} u what is under it there
 * @param {boolean} behind seen from behind
 */
export function keepOf(t, u, behind) {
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
const LIN = Float32Array.from({ length: 256 }, (_, v) =>
    v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
  ),
  PAINT = Float32Array.from({ length: 256 }, (_, v) => 2 * (v / 255) ** 2),
  FINE = 8191,
  SCREEN = Uint8Array.from({ length: FINE + 1 }, (_, k) => {
    const l = k / FINE;
    return Math.round(255 * (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055));
  });
// (a shade "#rrggbb", or "#rrggbb*1.7": so much lighter still, for white metal, which would be only silver)
const linear = shade => {
  const [hex, more = "1"] = shade.split("*");
  return [1, 3, 5].map(k => LIN[parseInt(hex.slice(k, k + 2), 16)] * Number(more));
};

/** @type {CanvasRenderingContext2D | null} */
let desk = null;
/** The pixels of a part of a picture. */
function read(im, x, y, w, h) {
  if (!desk) desk = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const g = /** @type {CanvasRenderingContext2D} */ (desk);
  if (g.canvas.width < w) g.canvas.width = w;
  if (g.canvas.height < h) g.canvas.height = h;
  g.clearRect(0, 0, w, h);
  g.drawImage(im, x, y, w, h, 0, 0, w, h);
  return g.getImageData(0, 0, w, h).data;
}

// The sheets being read, unpacked. Unpacking one takes a phone some 50 ms: it is done off the page's own thread, of the
// file as it came (a picture would be unpacked on it). One not read for two seconds is let go: it is some 6 MB.
const REST = 2000,
  open = new Map();
let sweeping = 0;
function sweep() {
  const now = performance.now();
  for (const [file, s] of open)
    if (s.g && now - s.at > REST) {
      s.g.canvas.width = 0; // (Safari keeps a canvas's memory till it comes to clear up after the page)
      open.delete(file);
    }
  sweeping = open.size ? window.setTimeout(sweep, REST) : 0;
}
/** A sheet to cut frames out of; null: being unpacked. @param {Blob} file */
export function sheetOf(file) {
  let s = open.get(file);
  if (!s) {
    s = { g: null, at: 0 };
    open.set(file, s);
    const put = (b, w, h) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      s.g = c.getContext("2d", { willReadFrequently: true });
      if (b) s.g.drawImage(b, 0, 0);
      if (b) b.close();
    };
    // (a broken file: an empty sheet, the robot without the thing)
    createImageBitmap(file).then(
      b => put(b, b.width, b.height),
      () => put(null, 1, 1),
    );
    if (!sweeping) sweeping = window.setTimeout(sweep, REST);
  }
  s.at = performance.now();
  return s.g;
}

/**
 * The robot alone, its colours multiplied by their alpha; `small`: at half the size, four of its pixels to one, as the
 * things' small sheets are made.
 * @param {HTMLImageElement} im @param {boolean} small
 */
export function bare(im, small) {
  const W = im.naturalWidth,
    H = im.naturalHeight,
    d = read(im, 0, 0, W, H),
    s = small ? 2 : 1,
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
      for (let j = y * s; j < Math.min(H, y * s + s); j++)
        for (let i = x * s; i < Math.min(W, x * s + s); i++) {
          const k = (j * W + i) * 4,
            q = d[k + 3] / 255;
          r += d[k] * q;
          g += d[k + 1] * q;
          b += d[k + 2] * q;
          a += d[k + 3];
        }
      const n = s * s;
      px[o] = r / n;
      px[o + 1] = g / n;
      px[o + 2] = b / n;
      px[o + 3] = a / n;
    }
  return { w, h, px };
}
// (a grey picture: one number for a pixel; a plain loop, Uint8Array.from is a hundred times slower)
function grey(d) {
  const o = new Uint8Array(d.length >> 2);
  for (let k = 0, j = 0; k < o.length; k++, j += 4) o[k] = d[j];
  return o;
}
/** A thing's frame out of its sheet: at = [x, y, w, h, shine x, y, paint x, y, depth x, y, second paint x, y]
 * (things_to_site.py). */
export function frameOf(g, at) {
  const [x, y, w, h, sx, sy, px, py, zx, zy, qx = -1, qy] = at,
    part = (a, b, c, d) => g.getImageData(a, b, c, d).data;
  return {
    x,
    y,
    w,
    h,
    shine: part(sx, sy, w, h),
    paint: px < 0 ? null : grey(part(px, py, w, h)),
    second: qx < 0 ? null : grey(part(qx, qy, w, h)),
    depth: grey(part(zx, zy, w / 2, h / 2)),
  };
}

/**
 * The robot with the things on, as a canvas; x0, y0: its corner on the robot's own picture (a thing may reach out of it).
 * @param {ReturnType<typeof bare>} b @param {{ w: string, f: ReturnType<typeof frameOf> }[]} on in the list's order
 * @param {boolean} [behind] the robot is seen from behind
 */
export function dressed(b, on, behind = false) {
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
    c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d")),
    out = g.createImageData(W, H),
    o = out.data, // (multiplied by alpha till the end)
    near = new Uint8Array(W * H), // how near what is seen now is; 0: the robot itself
    whose = new Uint8Array(W * H); // and of which thing it is: its place in `on`
  for (let y = 0; y < b.h; y++) o.set(b.px.subarray(y * b.w * 4, (y + 1) * b.w * 4), ((y - y0) * W - x0) * 4);
  on.forEach(({ w, f }, n) => {
    const p = partsOf(w);
    if (!p) return;
    const [cr, cg, cb] = linear(shadeOf(p.t, p.color)),
      [dr, dg, db] = f.second ? linear(secondOf(p.t, p.color)) : [0, 0, 0],
      { shine, paint, second, depth } = f,
      keep = on.map(({ w: u }) => (keepOf(p.t, partsOf(u)?.t || p.t, behind) / DEPTH) * 255 + SOFT);
    for (let y = 0, k = 0; y < f.h; y++) {
      let q = (f.y - y0 + y) * W + f.x - x0;
      for (let x = 0; x < f.w; x++, k++, q++) {
        let a = shine[k * 4 + 3];
        if (!a) continue;
        const z = depth[(y >> 1) * (f.w >> 1) + (x >> 1)],
          under = near[q];
        if (under) {
          const v = (z - under + keep[whose[q]]) / SOFT;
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
  for (let k = 0; k < o.length; k += 4) {
    const a = o[k + 3];
    if (!a || a === 255) continue;
    const q = 255 / a;
    o[k] *= q;
    o[k + 1] *= q;
    o[k + 2] *= q;
  }
  g.putImageData(out, 0, 0);
  return { c, x0, y0 };
}
