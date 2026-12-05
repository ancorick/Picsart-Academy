// @ts-nocheck  (not typed yet)
// The tables: a table's pieces (the top, the legs, a divider, the laptops on it) as boxes painted in their order, and
// a piece of furniture of the plan as the solids it is drawn with. app.js gives the scale, the kinds of furniture and
// how a box is shaped (createTables).
import { VC, VS, depth } from "./projection.js";
import { fpOf } from "./order.js";
import { macbook } from "./laptop.js";
import { shade } from "./colour.js";

export function createTables({ M, PIECE, boxShape }) {
  // The laptop of the tables with a divider: the MacBook as everywhere else (laptop.js), its lid on the far side from the
  // person (lp.face is the side they sit on). Its boxes in the order they are painted (the table draws them one after
  // another): the base, the keys and the pad on it, the lid; then the bezel and the screen on the lid's face while it
  // looks at the camera, the logo on its back while that does (tableShape).
  function laptop(lp, z) {
    const parts = [],
      lid = { w: "e", e: "w", n: "s", s: "n" }[lp.face] || "s";
    const B = (x0, x1, y0, y1, z0, z1, rgb, o = {}) =>
      parts.push({
        b: [x0 * M, y0 * M, x1 * M, y1 * M, z0 * M, z1 * M],
        c: "#" + rgb.map(v => v.toString(16).padStart(2, "0")).join(""),
        cut: 0,
        role: o.role || null,
      });
    macbook(B, lp.x / M, lp.y / M, z / M, lid);
    const n = { w: [-1, 0], e: [1, 0], n: [0, -1], s: [0, 1] }[lp.face] || [0, -1];
    for (const p of parts) if (p.role) p.facing = p.role === "front" ? n : [-n[0], -n[1]];
    parts.sort((p, q) => (p.role ? 1 : 0) - (q.role ? 1 : 0));
    let foot = [Infinity, Infinity, -Infinity, -Infinity];
    for (const p of parts)
      foot = [
        Math.min(foot[0], p.b[0]),
        Math.min(foot[1], p.b[1]),
        Math.max(foot[2], p.b[2]),
        Math.max(foot[3], p.b[3]),
      ];
    return {
      at: [lp.x, lp.y],
      foot,
      on: false,
      user: [
        lp.x + (lp.face === "w" ? -0.6 : lp.face === "e" ? 0.6 : 0),
        lp.y + (lp.face === "n" ? -0.6 : lp.face === "s" ? 0.6 : 0),
      ],
      parts,
    };
  }
  // A table top with what stands on it, cut along its length into pieces of at most 1.2 tiles (so people sort right
  // beside a long table) only in the gaps between laptops: a piece is one object holding its part of the top, of the
  // divider and its whole laptops. Inside a piece the order is fixed per view: the top, the laptops on the far side of
  // the divider, the divider, the laptops on the near side (each laptop: base, keyboard, lid).
  function tablePieces(o, x0, y0, x1, y1, z0, z1, top, legs = []) {
    const alongX = x1 - x0 >= y1 - y0,
      lo = alongX ? x0 : y0,
      hi = alongX ? x1 : y1;
    const laps = (o.laptops || []).map(lp => laptop(lp, z1));
    const busy = laps.map(l => (alongX ? [l.foot[0] - 0.03, l.foot[2] + 0.03] : [l.foot[1] - 0.03, l.foot[3] + 0.03]));
    // one piece: a table is a whole object (its order against people and chairs is worked out by rel, not by cutting it)
    const cuts = [lo, hi];
    const out = [];
    for (let k = 0; k + 1 < cuts.length; k++) {
      const a = cuts[k],
        b = cuts[k + 1],
        span = r =>
          alongX
            ? [Math.max(r[0], a), r[1], Math.min(r[2], b), r[3]]
            : [r[0], Math.max(r[1], a), r[2], Math.min(r[3], b)];
      let cut = 0;
      if (k > 0) cut |= alongX ? 8 : 1;
      if (k + 2 < cuts.length) cut |= alongX ? 2 : 4;
      const piece = span([x0, y0, x1, y1]);
      const divs = (o.divider ? o.divider.rects : [])
        .map(span)
        .filter(r => r[2] - r[0] > 0.01 && r[3] - r[1] > 0.01)
        .map(r => ({
          b: [...r, z1, z1 + 0.35 * M],
          c: "#b4bac4",
          cut:
            (r[alongX ? 0 : 1] <= a + 1e-6 ? cut & (alongX ? 8 : 1) : 0) |
            (r[alongX ? 2 : 3] >= b - 1e-6 ? cut & (alongX ? 2 : 4) : 0),
        }));
      const mid =
        o.divider && o.divider.rects.length
          ? alongX
            ? (o.divider.rects[0][1] + o.divider.rects[0][3]) / 2
            : (o.divider.rects[0][0] + o.divider.rects[0][2]) / 2
          : null;
      const mine = laps
        .filter(l => {
          const c = alongX ? (l.foot[0] + l.foot[2]) / 2 : (l.foot[1] + l.foot[3]) / 2;
          return c >= a && c < b;
        })
        .map(l => ({
          l,
          side: mid === null ? null : alongX ? [0, Math.sign(l.at[1] - mid) || 1] : [Math.sign(l.at[0] - mid) || 1, 0],
        }));
      out.push({
        kind: "table",
        at: [(piece[0] + piece[2]) / 2, (piece[1] + piece[3]) / 2],
        top: { b: [...piece, z0, z1], c: top, cut, grain: o.grain },
        divs,
        laps: mine,
        legs,
      });
    }
    return out;
  }
  function tableShape(s) {
    const parts = [],
      bb = [Infinity, Infinity, -Infinity, -Infinity];
    const add = (b, lap) => {
      const sh = boxShape(b);
      if (lap) for (const p of sh.parts) p.lap = lap;
      parts.push(...sh.parts);
      bb[0] = Math.min(bb[0], sh.bb[0]);
      bb[1] = Math.min(bb[1], sh.bb[1]);
      bb[2] = Math.max(bb[2], sh.bb[2]);
      bb[3] = Math.max(bb[3], sh.bb[3]);
    };
    const far = [],
      near = [];
    for (const { l, side } of s.laps) {
      const behind = side && side[0] * VC - side[1] * VS + (side[0] * VS + side[1] * VC) < 0;
      (behind ? far : near).push(l);
    }
    const byDepth = (p, q) => depth(...p.at) - depth(...q.at);
    // the legs first, far to near (the top over them), then the top
    for (const b of [...(s.legs || [])].sort((p, q) => depth(p.b[0], p.b[1]) - depth(q.b[0], q.b[1]))) add(b);
    add(s.top);
    // (a laptop's screen only while it looks at the camera: else the lid hides it)
    const seen = b => !b.facing || b.facing[0] * VC - b.facing[1] * VS + (b.facing[0] * VS + b.facing[1] * VC) > 1e-6;
    for (const l of far.sort(byDepth)) for (const b of l.parts) if (seen(b)) add(b, l);
    for (const b of [...s.divs].sort(
      (p, q) =>
        depth((p.b[0] + p.b[2]) / 2, (p.b[1] + p.b[3]) / 2) - depth((q.b[0] + q.b[2]) / 2, (q.b[1] + q.b[3]) / 2),
    ))
      add(b);
    for (const l of near.sort(byDepth)) for (const b of l.parts) if (seen(b)) add(b, l);
    const t = s.top.b;
    return {
      d: depth(s.at[0], s.at[1]) + t[4] * 0.001,
      parts,
      bb,
      fp: fpOf(t[0], t[1], t[2], t[3], s.legs && s.legs.length ? 0 : t[4], t[5] + 0.6 * M),
    };
  }
  // furniture as plain shapes: a stand-in until (or instead of) its picture
  function shapesOf(o, x0, y0, x1, y1) {
    const p = PIECE[o.piece] || { h: 0.8, c: "#b8bfcc" },
      out = [];
    const col = o.filter && o.piece === "armchair" ? "#39b26b" : o.filter && o.piece === "chair" ? "#3d4350" : p.c;
    const b = (a, c) => out.push({ kind: "box", b: a, c, cut: 0 });
    if (p.plant) {
      const r = Math.min(o.L, o.D) * 0.32;
      b([o.ci - r, o.cj - r, o.ci + r, o.cj + r, 0, 0.35 * M], "#e2d6c3");
      out.push({ kind: "ball", at: [o.ci, o.cj, p.h * M], r: Math.min(o.L, o.D) * 0.55, c: col });
    } else if (p.round)
      out.push({
        kind: "cyl",
        at: [o.ci, o.cj],
        r: (Math.min(o.L, o.D) / 2) * (p.thin ? 0.25 : 0.9),
        h: p.h * M,
        c: col,
      });
    else if (p.panel) {
      const thin = 0.08,
        along = o.L >= o.D;
      b(
        [
          along ? x0 : o.ci - thin,
          along ? o.cj - thin : y0,
          along ? x1 : o.ci + thin,
          along ? o.cj + thin : y1,
          0.25 * M,
          p.h * M,
        ],
        col,
      );
    } else if (p.back) {
      const r = Math.min(o.L, o.D) * 0.42;
      b([o.ci - r, o.cj - r, o.ci + r, o.cj + r, 0.18 * M, p.h * M], col);
      b([o.ci - 0.03, o.cj - 0.03, o.ci + 0.03, o.cj + 0.03, 0, 0.18 * M], "#2a2e37");
      if (o.piece !== "chair") b([x0, y0, x1, y0 + 0.18, p.h * M, p.back * M], shade(col, 0.9));
    } else if (p.desk) {
      b([x0, y0, x1, y1, 0, p.h * M], col);
      const mw = Math.min(0.5, (x1 - x0) * 0.4);
      b([o.ci - mw / 2, y0 + 0.05, o.ci + mw / 2, y0 + 0.12, p.h * M, p.h * M + 0.4 * M], "#2a2e37");
    } else b([x0, y0, x1, y1, 0, p.h * M], col);
    return out;
  }
  return { tablePieces, tableShape, shapesOf };
}
