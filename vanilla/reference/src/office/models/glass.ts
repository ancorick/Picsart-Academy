// @ts-nocheck
// Glass for v2: every pane of both floors (the rooms' glass sides, the partitions, the plan's and the admin panel's
// glass, the railing along the void) is one kind of solid, drawn in app.js (paneShape) the same from both of its sides:
// the clear glass, the frosted bands and films in it (half see-through), its black frame, a door's handle on both faces,
// and the lettering on the face the camera sees, laid out to read from left to right whichever side it is seen from.
// Sizes here in metres; pane() and mark() give the solid (tiles) app.js draws.

// pixel letters 5 wide, 7 high
export const FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

export const FROST = [234, 240, 240];
const tile = (M, v) => v * M;

// a pane on a line. ax 1: along x at y = c; ax 0: along y at x = c; from lo to hi; from z0 (0: the floor) up. n: rises and sinks with the walls
// (their outward normal), else z1 high. tint: the clear glass's colour. bands: [{ z0, z1, u0?, u1?, c (rgb), a?, grain? }]
// the frosted bands and films. bottom / topRail: the black rails (m high); rails: [[z0, z1]] more of them across;
// posts: [[u0, u1, rgb?]]; ends: posts this wide at both ends; handles: [{ u, z0, z1 }];
// texts: [{ text, u0, u1, align ("left" | "center"), top, q, qz?, c, dots: [[column, z, size]] }]
export function pane(M, s) {
  const T = v => tile(M, v);
  return {
    kind: "pane",
    ax: s.ax,
    c: T(s.c),
    lo: T(s.lo),
    hi: T(s.hi),
    t: T(s.t || 0.05),
    z0: T(s.z0 || 0),
    z1: T(s.z1 || 1),
    zMax: s.zMax ? T(s.zMax) : 0,
    n: s.n || null,
    wall: !!s.n,
    tint: s.tint || "#bfe6f3",
    alpha: s.alpha || 0.38,
    bands: (s.bands || []).map(b => ({
      ...b,
      z0: T(b.z0),
      z1: T(b.z1),
      u0: b.u0 === undefined ? null : T(b.u0),
      u1: b.u1 === undefined ? null : T(b.u1),
    })),
    bottom: T(s.bottom === undefined ? 0.05 : s.bottom),
    topRail: s.topRail ? T(s.topRail) : 0,
    topFrom: T(s.topFrom || 1.8),
    topW: T(s.topW || 0),
    rails: (s.rails || []).map(([a, b]) => [T(a), T(b)]),
    posts: (s.posts || []).map(([a, b, c]) => [T(a), T(b), c || null]),
    ends: s.ends ? T(s.ends) : 0,
    handles: (s.handles || []).map(h => ({ u: T(h.u), z0: T(h.z0), z1: T(h.z1) })),
    texts: (s.texts || []).map(x => text(M, x)),
  };
}
const text = (M, x) => ({
  ...x,
  u0: tile(M, x.u0),
  u1: tile(M, x.u1),
  top: tile(M, x.top),
  q: tile(M, x.q),
  qz: tile(M, x.qz || x.q),
  dots: (x.dots || []).map(([k, z, s]) => [k, tile(M, z), tile(M, s)]),
});

// what a room puts on the plan's glass (its door's handle, its name): found by app.js on the pane on that line at u
export function mark(M, { ax, c, u, handles = [], texts = [] }) {
  return {
    ax,
    c: tile(M, c),
    u: tile(M, u),
    handles: handles.map(h => ({ u: tile(M, h.u), z0: tile(M, h.z0), z1: tile(M, h.z1) })),
    texts: texts.map(x => text(M, x)),
  };
}
