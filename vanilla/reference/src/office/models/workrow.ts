// @ts-nocheck
// The rows of work tables of the second floor's Work Space and what stands on them, for v2: the pieces both parts of
// the room are laid out with (workspace2e.js: the two east rows, workspace2w.js: the two west ones). Sizes in metres.
// A row runs north-south (y 2.1..6.0), two tables long, people on both sides: white tops on black steel loop frames,
// a screen down its middle. Each half of a row (a table with all that stands on it and under it) is one whole object,
// its boxes never cutting into one another; a plant in a pot on a table is part of it too (plants.js foliage).
import { boxMesh } from "./stairs";
import { macbook, MACBOOK } from "./laptop";
import { foliage } from "./plants";

export const TOP = 0.75,
  ROW_Y = [2.1, 6.0],
  MID = 4.05,
  SEAT_Y = [2.5875, 3.5625, 4.5375, 5.5125];
export const WHITE = [244, 244, 241],
  STEEL = [26, 26, 29],
  BLACK = [24, 24, 27],
  PANEL = [30, 31, 35],
  OFF = [14, 15, 19],
  LOGO = [150, 152, 158];
export const ALU = [196, 200, 207],
  FELT = [122, 126, 131],
  FELT_D = [40, 41, 45],
  CAB = [240, 240, 237];
export function seeded(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// the pieces, for a part of the room: they add to its `solids` (whole objects) and `blockers` (what nobody walks through)
export function rowKit(M) {
  const T = v => v * M;
  let boxes = [];
  const B = (x0, x1, y0, y1, z0, z1, rgb, extra = {}) =>
    boxes.push({
      b: [
        T(Math.min(x0, x1)),
        T(Math.min(y0, y1)),
        T(Math.max(x0, x1)),
        T(Math.max(y0, y1)),
        T(Math.min(z0, z1)),
        T(Math.max(z0, z1)),
      ],
      rgb,
      ...extra,
    });
  const whole = (extra = {}) => {
    const p = Object.assign(boxMesh(boxes), extra);
    boxes = [];
    return p;
  };
  const solids = [],
    blockers = [];
  const block = (x0, x1, y0, y1) =>
    blockers.push({ ci: T((x0 + x1) / 2), cj: T((y0 + y1) / 2), L: T(x1 - x0), D: T(y1 - y0) });

  // what stands on a row: everything is placed from the row's middle line out to the side `s` (-1 west, 1 east), d the
  // distance from the line, y along the row
  const X = (cx, s, d0, d1) => (s > 0 ? [cx + d0, cx + d1] : [cx - d1, cx - d0]);
  const put = (cx, s, d0, d1, y0, y1, z0, z1, rgb, extra) => {
    const [a, b] = X(cx, s, d0, d1);
    B(a, b, y0, y1, z0, z1, rgb, extra);
  };
  // a monitor on its stand by the middle line, its screen to the side s: lying (landscape) or, v, standing on end
  // (o.w its width, o.h its height, o.screen the lit screen's colour, o.art [[y0, y1, z0, z1, rgb]] in parts of the
  // screen, o.lift a riser under its foot, o.rise a tall stand: so much higher, o.stand the stand's colour, o.curve a
  // wide curved one: its outer thirds so much nearer the person)
  const monitor = (cx, s, y, o = {}) => {
    const v = !!o.v,
      w = o.w || (v ? 0.31 : 0.54),
      h = o.h || (v ? 0.54 : w * 0.6),
      z0 = TOP + (o.lift || 0),
      zb = z0 + (v ? 0.07 : 0.1) + (o.rise || 0),
      st = o.stand || BLACK;
    if (o.lift) put(cx, s, 0.04, 0.26, y - 0.16, y + 0.16, TOP, z0, [238, 238, 235]); // the riser
    put(cx, s, 0.05, 0.23, y - 0.11, y + 0.11, z0, z0 + 0.012, st); // the foot
    put(cx, s, 0.085, 0.115, y - 0.025, y + 0.025, z0 + 0.012, zb + h * 0.6, st); // the neck
    const a = y - w / 2 + 0.012,
      b = y + w / 2 - 0.012,
      c = zb + 0.022,
      d = zb + h - 0.012;
    if (o.curve) {
      const q = o.curve,
        t = w / 6;
      put(cx, s, 0.115, 0.137, y - t, y + t, zb, zb + h, PANEL); // the panel: its middle,
      put(cx, s, 0.115 + q, 0.137 + q, y - w / 2, y - t, zb, zb + h, PANEL);
      put(cx, s, 0.115 + q, 0.137 + q, y + t, y + w / 2, zb, zb + h, PANEL); // its wings
      put(cx, s, 0.137, 0.139, y - t, y + t, c, d, o.screen || OFF); // the screen on each
      put(cx, s, 0.137 + q, 0.139 + q, a, y - t, c, d, o.screen || OFF);
      put(cx, s, 0.137 + q, 0.139 + q, y + t, b, c, d, o.screen || OFF);
    } else {
      put(cx, s, 0.115, 0.137, y - w / 2, y + w / 2, zb, zb + h, PANEL); // the panel
      put(cx, s, 0.137, 0.139, a, b, c, d, o.screen || OFF); // the screen
      for (const [u0, u1, v0, v1, rgb] of o.art || [])
        put(cx, s, 0.139, 0.1396, a + (b - a) * u0, a + (b - a) * u1, c + (d - c) * v0, c + (d - c) * v1, rgb);
    }
    put(cx, s, 0.113, 0.115, y - 0.022, y + 0.022, zb + h * 0.72, zb + h * 0.72 + 0.03, LOGO); // the maker's badge on its back
  };
  const mat = (cx, s, y, half, rgb = [28, 28, 31]) => put(cx, s, 0.27, 0.53, y - half, y + half, TOP, TOP + 0.003, rgb);
  // a keyboard (on: on a mat) and the mouse beside it
  const keys = (cx, s, y, o = {}) => {
    const z = TOP + (o.on ? 0.003 : 0),
      base = o.white ? [228, 230, 232] : [30, 30, 33],
      cap = o.white ? [248, 248, 248] : [56, 58, 62];
    put(cx, s, 0.36, 0.49, y - 0.2, y + 0.2, z, z + 0.012, base);
    put(cx, s, 0.368, 0.482, y - 0.192, y + 0.192, z + 0.012, z + 0.014, cap);
    if (o.mouse !== false)
      put(
        cx,
        s,
        0.39,
        0.45,
        y + (o.mouse || 0.26),
        y + (o.mouse || 0.26) + 0.04,
        z,
        z + 0.02,
        o.white ? [236, 236, 236] : [34, 34, 38],
      );
  };
  // a MacBook shut (its logo on the lid) and one open, the lid on the far side from the person (lift: on a stand)
  const shut = (cx, s, y, on) => {
    const z = TOP + (on ? 0.003 : 0);
    put(cx, s, 0.28, 0.28 + MACBOOK.D, y - MACBOOK.W / 2, y + MACBOOK.W / 2, z, z + 0.016, ALU);
    put(cx, s, 0.375, 0.401, y - 0.013, y + 0.013, z + 0.016, z + 0.0165, [238, 239, 242]);
  };
  const open = (cx, s, y, lift = 0) => {
    if (lift) put(cx, s, 0.3, 0.46, y - 0.11, y + 0.11, TOP, TOP + lift, [172, 176, 182]);
    macbook(B, cx + s * 0.38, y, TOP + lift, s > 0 ? "w" : "e");
  };
  // a MacBook that is there only while someone sits at the place (a place with no computer of its own: whoever sits
  // down opens theirs); z: on something so high
  let laps = [];
  const lap = (cx, s, y, z = 0) => {
    const l = { at: [T(cx + s * 0.38), T(y)], user: [T(cx + s * 0.38) + s * 0.6, T(y)], on: false };
    macbook(B, cx + s * 0.38, y, TOP + z, s > 0 ? "w" : "e", { lap: l });
    laps.push(l);
  };
  const phones = (cx, s, y, d, rgb = [34, 34, 38], z = TOP) => {
    put(cx, s, d, d + 0.07, y - 0.075, y - 0.03, z, z + 0.035, rgb);
    put(cx, s, d, d + 0.07, y + 0.03, y + 0.075, z, z + 0.035, rgb);
    put(cx, s, d + 0.025, d + 0.045, y - 0.03, y + 0.03, z + 0.02, z + 0.035, rgb);
  };
  const thing = (cx, s, d0, d1, y0, y1, h, rgb, z = TOP) => put(cx, s, d0, d1, y0, y1, z, z + h, rgb);
  // a pot on the top (square: d0..d1 from the middle line, y0..y1; h high; o.z: on something so high) and the plant
  // growing in it ({ kind, seed, size }, plants.js), part of the table's whole object; o.tag: the shop's white tag
  // still on its side
  const pot = (cx, s, d0, d1, y0, y1, h, rgb, plant, o = {}) => {
    const z = TOP + (o.z || 0),
      ym = (y0 + y1) / 2;
    put(cx, s, d0, d1, y0, y1, z, z + h, rgb);
    put(cx, s, d0 + 0.012, d1 - 0.012, y0 + 0.012, y1 - 0.012, z + h, z + h + 0.003, [52, 40, 30]); // the soil
    if (o.tag) put(cx, s, d1, d1 + 0.002, ym - 0.022, ym + 0.022, z + h * 0.3, z + h * 0.8, [244, 244, 240]);
    if (plant) {
      const [a, b] = X(cx, s, d0, d1);
      boxes.push(foliage({ x: (a + b) / 2, y: ym, z: z + h + 0.003, r: (d1 - d0) / 2 - 0.012, ...plant }, M));
    }
  };
  // under the top: a computer tower (glow: its lit strip, trooper: the white helmet on its side) and a bin
  const tower = (cx, s, y, o = {}) => {
    put(cx, s, 0.08, 0.3, y - 0.22, y + 0.22, 0, 0.44, [22, 22, 25]);
    if (o.glow) put(cx, s, 0.3, 0.302, y - 0.16, y + 0.16, 0.08, 0.1, [214, 40, 48]);
    if (o.trooper) {
      put(cx, s, 0.3, 0.302, y - 0.08, y + 0.08, 0.12, 0.3, [240, 240, 238]);
      put(cx, s, 0.302, 0.3035, y - 0.06, y - 0.015, 0.2, 0.24, [20, 20, 22]);
      put(cx, s, 0.302, 0.3035, y + 0.015, y + 0.06, 0.2, 0.24, [20, 20, 22]);
      put(cx, s, 0.302, 0.3035, y - 0.03, y + 0.03, 0.13, 0.16, [20, 20, 22]);
    }
  };
  const bin = (cx, s, y) => put(cx, s, 0.1, 0.34, y - 0.12, y + 0.12, 0, 0.3, [44, 45, 49]);

  // one half of a row (y a..b): the steel loops at its ends and the rails under the top, the two tops, the screen
  // between them. screen: { h, rgb, cap? } - one from the row's end to the join with the other half (cap: a black
  // frame round the felt); or { h, rgb, panels: [[y0, y1], …] } - felt panels each in its own black frame (posts at
  // its ends, a rail along its top), one after another along the row (a panel over the join goes on in the other half)
  const table = (cx, a, b, screen, north) => {
    for (const ly of [a + 0.02, b - 0.06]) {
      B(cx - 0.5, cx + 0.5, ly, ly + 0.04, 0, 0.04, STEEL);
      B(cx - 0.5, cx + 0.5, ly, ly + 0.04, 0.68, 0.72, STEEL);
      B(cx - 0.5, cx - 0.46, ly, ly + 0.04, 0.04, 0.68, STEEL);
      B(cx + 0.46, cx + 0.5, ly, ly + 0.04, 0.04, 0.68, STEEL);
    }
    B(cx - 0.5, cx - 0.46, a + 0.06, b - 0.06, 0.68, 0.72, STEEL);
    B(cx + 0.46, cx + 0.5, a + 0.06, b - 0.06, 0.68, 0.72, STEEL);
    const edge = { edge: "rgba(168,170,174,.9)" };
    B(cx - 0.55, cx - 0.015, a, b, 0.72, TOP, WHITE, edge);
    B(cx + 0.015, cx + 0.55, a, b, 0.72, TOP, WHITE, edge);
    const zt = TOP + screen.h;
    if (screen.panels) {
      for (const [p0, p1] of screen.panels) {
        const c0 = Math.max(p0, a),
          c1 = Math.min(p1, b);
        if (c1 - c0 < 0.05) continue;
        const f0 = p0 >= a ? c0 + 0.02 : c0,
          f1 = p1 <= b ? c1 - 0.02 : c1; // the felt between its posts
        if (p0 >= a) B(cx - 0.015, cx + 0.015, c0, f0, 0.72, zt, STEEL);
        if (p1 <= b) B(cx - 0.015, cx + 0.015, f1, c1, 0.72, zt, STEEL);
        B(cx - 0.012, cx + 0.012, f0, f1, 0.72, zt - 0.015, screen.rgb);
        B(cx - 0.015, cx + 0.015, f0, f1, zt - 0.015, zt, STEEL);
      }
      return;
    }
    // the screen: from just inside the row's end to the join with the other half
    const s0 = north ? a + 0.05 : a,
      s1 = north ? b : b - 0.05;
    if (screen.cap) {
      B(cx - 0.015, cx + 0.015, north ? s0 : s1 - 0.02, north ? s0 + 0.02 : s1, 0.72, zt, STEEL); // the post at the row's end
      B(cx - 0.012, cx + 0.012, north ? s0 + 0.02 : s0, north ? s1 : s1 - 0.02, 0.72, zt - 0.015, screen.rgb);
      B(cx - 0.015, cx + 0.015, north ? s0 + 0.02 : s0, north ? s1 : s1 - 0.02, zt - 0.015, zt, STEEL); // the rail along its top
    } else B(cx - 0.015, cx + 0.015, s0, s1, 0.72, zt, screen.rgb);
  };

  // a row: its two halves, each a whole object (`laps`: its laptops that come and go). places: [{ k, s, y?, put(cx, s, y) }] - k 0..3 from the north (0 and
  // 1 are on the north half, 2 and 3 on the south), what stands at that place; extras(cx, north): more on a half
  const rowOf = (cx, screen, places, extras) => {
    for (const north of [true, false]) {
      const [a, b] = north ? [ROW_Y[0], MID] : [MID, ROW_Y[1]];
      table(cx, a, b, screen, north);
      for (const p of places) if (p.k < 2 === north) p.put(cx, p.s, p.y ?? SEAT_Y[p.k]);
      if (extras) extras(cx, north);
      const mine = laps;
      laps = [];
      solids.push(whole(mine.length ? { laps: mine } : {}));
    }
    block(cx - 0.55, cx + 0.55, ROW_Y[0], ROW_Y[1]);
  };

  // a white pedestal of three drawers (their lines and knobs on the face to the side s)
  const pedestal = (x0, x1, y0, y1, s) => {
    B(x0 + 0.02, x1 - 0.02, y0 + 0.02, y1 - 0.02, 0, 0.03, [60, 60, 64]);
    B(x0, x1, y0, y1, 0.03, 0.6, CAB, { edge: "rgba(170,170,166,.9)" });
    const f = s > 0 ? x1 : x0;
    for (const z of [0.22, 0.41]) B(f, f + s * 0.003, y0 + 0.01, y1 - 0.01, z - 0.004, z + 0.004, [198, 198, 194]);
    for (const z of [0.13, 0.32, 0.51])
      B(f + s * 0.003, f + s * 0.02, (y0 + y1) / 2 - 0.02, (y0 + y1) / 2 + 0.02, z - 0.02, z + 0.02, [36, 36, 40]);
  };

  return {
    T,
    B,
    whole,
    solids,
    blockers,
    block,
    put,
    monitor,
    mat,
    keys,
    shut,
    open,
    lap,
    phones,
    thing,
    pot,
    tower,
    bin,
    table,
    rowOf,
    pedestal,
  };
}
