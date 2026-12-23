// @ts-nocheck
// The floor's walls, cut from its rooms (each bit of wall once, told inside or outside), and the furniture that has no
// picture, drawn as simple shapes.

// ---------- the floor: rooms, walls, furniture, people ----------
// (the admin panel's changes are temporary, kept for this page only: every load starts from the standard items)
export function savedItems(f) {
  return f.defaults();
}

export const NORMAL = { j0: [0, -1], j1: [0, 1], i0: [-1, 0], i1: [1, 0] };
const inside = (L, x, y) => L.rooms.some(r => x > r.i0 && x < r.i0 + r.w && y > r.j0 && y < r.j0 + r.d);
export function wallPieces(L) {
  // every side of a walled room, minus its doors and open edges. Two rooms sharing a wall line give it twice, cut a
  // little differently: the stretches on one line are joined, so each bit of wall is there once (twice-drawn walls on
  // one plane had no order between them, and that tangled the order round them). A stretch with no room on one side
  // is outside: it stands tall while it is at the back of the view.
  const lines = new Map();
  for (const r of L.rooms) {
    if (r.walls === false) continue;
    const i1 = r.i0 + r.w,
      j1 = r.j0 + r.d;
    // h: a line of constant j (along i), v: of constant i (along j); [where, from, to]
    const sides = {
      j0: ["h", r.j0, r.i0, i1],
      j1: ["h", j1, r.i0, i1],
      i0: ["v", r.i0, r.j0, j1],
      i1: ["v", i1, r.j0, j1],
    };
    for (const [side, [o, at, from, to]] of Object.entries(sides)) {
      let parts = [[from, to]];
      for (const d of r.doors) {
        if (d.side !== side) continue;
        const s = from + d.at - (d.w || 1),
          e = from + d.at + (d.w || 1);
        parts = parts.flatMap(([p, q]) =>
          e <= p || s >= q ? [[p, q]] : [...(s > p ? [[p, s]] : []), ...(e < q ? [[e, q]] : [])],
        );
      }
      const key = `${o}${Math.round(at * 50)}`;
      if (!lines.has(key)) lines.set(key, { o, at, segs: [] });
      for (const [p, q] of parts) if (q - p >= 0.05) lines.get(key).segs.push([p, q]);
    }
  }
  const out = [];
  for (const { o, at, segs } of lines.values()) {
    // the joined stretches, cut where any piece ended, each bit told inside or outside
    const cuts = [...new Set(segs.flatMap(([p, q]) => [p, q]))].sort((a, b) => a - b);
    const bits = [];
    for (let k = 0; k + 1 < cuts.length; k++) {
      const p = cuts[k],
        q = cuts[k + 1],
        m = (p + q) / 2;
      if (q - p < 0.01 || !segs.some(([a, b]) => a <= m && m <= b)) continue;
      const P = o === "h" ? [m, at] : [at, m],
        N = o === "h" ? [0, 1] : [1, 0];
      const plus = inside(L, P[0] + N[0] * 0.3, P[1] + N[1] * 0.3),
        minus = inside(L, P[0] - N[0] * 0.3, P[1] - N[1] * 0.3);
      const n = plus && !minus ? [-N[0], -N[1]] : minus && !plus ? N : null;
      const last = bits[bits.length - 1];
      if (last && Math.abs(last.q - p) < 0.01 && String(last.n) === String(n)) last.q = q;
      else bits.push({ p, q, n });
    }
    for (const { p, q, n } of bits) {
      const A = o === "h" ? [p, at] : [at, p],
        B = o === "h" ? [q, at] : [at, q];
      out.push({ A, B, n: n || [0, 0], outside: !!n });
    }
  }
  return out;
}

// Furniture without a picture is drawn as simple shapes.
export const PIECE = {
  chair: { h: 0.45, c: "#3d4350", back: 0.95 },
  armchair: { h: 0.45, c: "#d9c6a5", back: 0.8 },
  sofa: { h: 0.42, c: "#e8833a", back: 0.8 },
  bookshelf: { h: 1.9, c: "#b9773d" },
  sideboard: { h: 0.8, c: "#c58a4a" },
  kitchen: { h: 0.9, c: "#f4f4f4" },
  fridge: { h: 1.8, c: "#f4f6f8" },
  "water-cooler": { h: 1.15, c: "#7cc4ef", round: true },
  whiteboard: { h: 1.6, c: "#ffffff", panel: true },
  "photo-backdrop": { h: 2.0, c: "#f4a6c6", panel: true },
  "ring-light": { h: 1.5, c: "#cfd3da", round: true, thin: true },
  "coffee-table": { h: 0.4, c: "#c99a5b", round: true },
  "meeting-table": { h: 0.74, c: "#d8b682", round: true },
  "work-desk": { h: 0.74, c: "#f1f2f5", desk: true },
  "work-desk-front": { h: 0.74, c: "#f1f2f5", desk: true },
  "ceo-desk": { h: 0.76, c: "#8a5a34", desk: true },
  "platform-pod": { h: 0.74, c: "#f1f2f5", desk: true },
  "plant-small": { h: 0.5, c: "#3fa65a", plant: true },
  "plant-medium": { h: 0.8, c: "#3fa65a", plant: true },
  "plant-tall": { h: 1.3, c: "#2f9450", plant: true },
};
export const SKIP_ON_WALL = new Set(["window", "pictures", "noticeboard", "photo-wall", "wall-screen", "qa-cards"]);
