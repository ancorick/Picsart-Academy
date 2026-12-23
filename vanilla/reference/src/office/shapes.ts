// @ts-nocheck
// The shapes for one turn of the camera: a solid of a floor (a box, a wall, a pane of glass, a cylinder, a ball, a
// picture, a padlock, a room's own thing) made into what is painted, for where the camera stands now (projection.js).
// app.js gives the canvas, the camera and the pictures (createShapes), and asks for a solid's shape (solidShape).
import { PIECES } from "../config/pieces";
import * as Reception from "./models/reception";
import { PX, ZPX, VC, VS, CX, CY, px, depth } from "./projection";
import { fpOf } from "./order";
import { FONT } from "./models/glass";
import { meshShape } from "./models/stairs";
import { sofaShape } from "./models/sofa";
import { vaseBox } from "./models/vase";
import { shade } from "../config/colour";
import { roofParts } from "./models/roof";

export function createShapes({ M, WALL_H, BACK_H, GRAIN, cam, ctx, img, tableShape, lowerMode, exactTurn }) {
  // A shape is a list of parts {path, fill, stroke, alpha} with its box on screen (bb) and its depth (d).
  function pathOf(pts, close = true) {
    const p = new Path2D();
    p.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length; k++) p.lineTo(pts[k][0], pts[k][1]);
    if (close) p.closePath();
    return p;
  }
  function grow(bb, pts) {
    for (const [x, y] of pts) {
      if (x < bb[0]) bb[0] = x;
      if (y < bb[1]) bb[1] = y;
      if (x > bb[2]) bb[2] = x;
      if (y > bb[3]) bb[3] = y;
    }
  }
  const LIGHT = [0.55, 0.8]; // the side lit from the upper left
  // a wall outside the floor stands tall while it is at the back of the view, and rises and sinks as the camera turns
  function wallTop(s) {
    if (!s.n) return s.b[5];
    const rise = n => {
      const back = -(n[0] * VC - n[1] * VS + (n[0] * VS + n[1] * VC));
      const k = Math.max(0, Math.min(1, back / 0.7));
      return WALL_H + (BACK_H - WALL_H) * k * k * (3 - 2 * k);
    };
    // (n2: a corner of two outer walls stands as high as the higher of them)
    return s.n2 ? Math.max(rise(s.n), rise(s.n2)) : rise(s.n);
  }
  // how much a thing with its front looking along `facing` (on the floor) shows its front to the camera now: 0 turned
  // away, 1 towards it, eased in between
  function frontness(facing) {
    const nu = facing[0] * VC - facing[1] * VS,
      nv = facing[0] * VS + facing[1] * VC;
    const k = Math.max(0, Math.min(1, (nu + nv + 0.3) / 0.6));
    return k * k * (3 - 2 * k);
  }
  const FOLD_TO = 1.2 * M; // how low a cut-away part sinks (just showing the first row of the pale lining)
  // how high a box stands now (a wall rising and sinking with the camera, a cut-away part folded down): as boxShape
  // draws it
  function boxTop(s) {
    let z1 = s.tall ? BACK_H : s.wall ? wallTop(s) : s.b[5];
    if (lowerMode() && s.raise) z1 = s.raiseAlways ? BACK_H : wallTop({ n: s.raise, b: s.b });
    if (s.fold && s.fold !== "roof" && z1 > FOLD_TO) z1 = FOLD_TO + (z1 - FOLD_TO) * frontness(s.facing);
    return z1;
  }
  // Walls are built of boxes standing side by side (the strips, the squares where they meet, the columns and bays against
  // them). Each is told which boxes stand against each of its sides (adj: per side, [{ s, a, b, line }], a..b along the
  // side), so that a side is drawn only where it shows, however the walls rise and sink: not at all against a wall as
  // high, from the lower wall's top up against a lower one. (The faces between them used to be marked "not drawn" once
  // and for all: a wall risen over its neighbour showed a hole in place of its end, and a column against a wall had a
  // line round its top.)
  function linkWalls(solids) {
    const ws = solids.filter(
      s => s.kind === "box" && s.wall && !s.glass && Math.min(s.b[2] - s.b[0], s.b[3] - s.b[1]) > 0.06,
    );
    const e = 0.012,
      min = 0.03;
    for (const s of ws) s.adj = [[], [], [], []];
    for (let i = 0; i < ws.length; i++) {
      const a = ws[i],
        A = a.b;
      for (let j = i + 1; j < ws.length; j++) {
        const b = ws[j],
          B = b.b;
        if (A[0] > B[2] + e || B[0] > A[2] + e || A[1] > B[3] + e || B[1] > A[3] + e) continue;
        const x0 = Math.max(A[0], B[0]),
          x1 = Math.min(A[2], B[2]),
          y0 = Math.max(A[1], B[1]),
          y1 = Math.min(A[3], B[3]),
          line = a.c !== b.c;
        // (sides: 0 the y0 side, 1 the x1 side, 2 the y1 side, 3 the x0 side)
        if (x1 - x0 > min) {
          if (Math.abs(A[3] - B[1]) < e) {
            a.adj[2].push({ s: b, a: x0, b: x1, line });
            b.adj[0].push({ s: a, a: x0, b: x1, line });
          } else if (Math.abs(A[1] - B[3]) < e) {
            a.adj[0].push({ s: b, a: x0, b: x1, line });
            b.adj[2].push({ s: a, a: x0, b: x1, line });
          }
        }
        if (y1 - y0 > min) {
          if (Math.abs(A[2] - B[0]) < e) {
            a.adj[1].push({ s: b, a: y0, b: y1, line });
            b.adj[3].push({ s: a, a: y0, b: y1, line });
          } else if (Math.abs(A[0] - B[2]) < e) {
            a.adj[3].push({ s: b, a: y0, b: y1, line });
            b.adj[1].push({ s: a, a: y0, b: y1, line });
          }
        }
      }
    }
    for (const s of ws) if (!s.adj.some(l => l.length)) delete s.adj;
  }
  // A wall's free end on a line of glass (the wall between two rooms under their glass fronts): the wall stops at the
  // glass's face on its own side, and where the glass leaves a gap across the wall's thickness the glass's own black post
  // stands, as high as the glass. (The wall's white end stood through the glass's line, a pier between two panes.)
  function glassEnds(solids) {
    const panes = solids.filter(s => s.kind === "pane" && !s.z0),
      walls = solids.filter(s => s.kind === "box" && s.wall && s.b[4] < 0.01);
    for (const w of walls) {
      const dx = w.b[2] - w.b[0],
        dy = w.b[3] - w.b[1],
        thin = Math.min(dx, dy);
      if (w.c !== "#e9edf3" || w.joins || thin < 0.15 || thin > 0.3 || Math.max(dx, dy) < 1.5 * thin) continue;
      const alongY = dy > dx,
        lo = alongY ? w.b[0] : w.b[1],
        hi = alongY ? w.b[2] : w.b[3]; // (across it)
      for (const end of [0, 1]) {
        const k = (alongY ? 1 : 0) + end * 2,
          e = w.b[k];
        const near = panes.filter(
          g => g.ax === (alongY ? 1 : 0) && Math.abs(g.c - e) < 0.2 && g.lo < hi + 0.06 && g.hi > lo - 0.06,
        );
        if (!near.length) continue;
        // (a free end only: one that goes on as another piece of wall stays)
        if (
          walls.some(
            o =>
              o !== w &&
              (alongY
                ? o.b[0] < hi - 0.02 && o.b[2] > lo + 0.02 && Math.abs((end ? o.b[1] : o.b[3]) - e) < 0.03
                : o.b[1] < hi - 0.02 && o.b[3] > lo + 0.02 && Math.abs((end ? o.b[0] : o.b[2]) - e) < 0.03),
          )
        )
          continue;
        const g = near[0],
          g0 = Math.min(...near.map(p => p.c - p.t / 2)),
          g1 = Math.max(...near.map(p => p.c + p.t / 2)),
          to = end ? g0 : g1;
        if (Math.abs(to - w.b[k ^ 2]) < 0.3) continue;
        w.b[k] = to;
        let gaps = [[lo, hi]];
        for (const p of near)
          gaps = gaps.flatMap(([a, b]) =>
            p.hi <= a + 1e-6 || p.lo >= b - 1e-6
              ? [[a, b]]
              : [...(p.lo > a ? [[a, p.lo]] : []), ...(p.hi < b ? [[p.hi, b]] : [])],
          );
        const top = g.n ? WALL_H : g.z1;
        for (const [a, b] of gaps)
          if (b - a > 0.03)
            solids.push({
              kind: "box",
              b: alongY ? [a, g0, b, g1, 0, top] : [g0, a, g1, b, 0, top],
              c: "#1b1b1e",
              cut: 0,
              wall: true,
              n: g.n || null,
            });
      }
    }
  }
  // one side of a wall box (lo..hi along it) in stretches: [from, to, up to where the walls against it cover it there now
  // (z0 where none does; a piece starting higher up, the wall over a door, covers nothing below itself), whether the
  // wall there is of another colour]
  function sideRuns(list, lo, hi, z0) {
    const marks = [lo, hi];
    for (const n of list) {
      if (n.a > lo + 0.02 && n.a < hi - 0.02) marks.push(n.a);
      if (n.b > lo + 0.02 && n.b < hi - 0.02) marks.push(n.b);
    }
    if (marks.length > 2) marks.sort((p, q) => p - q);
    const runs = [];
    for (let k = 0; k + 1 < marks.length; k++) {
      const p = marks[k],
        q = marks[k + 1],
        m = (p + q) / 2;
      if (q - p < 1e-4) continue;
      let z = z0,
        line = false;
      for (let again = true; again;) {
        again = false;
        for (const n of list)
          if (n.a <= m && m <= n.b && n.s.b[4] <= z + 0.01) {
            const t = boxTop(n.s);
            if (t > z + 1e-6) {
              z = t;
              line = n.line;
              again = true;
            }
          }
      }
      const last = runs[runs.length - 1];
      if (last && Math.abs(last[2] - z) < 0.005 && last[3] === line) last[1] = q;
      else runs.push([p, q, z, line]);
    }
    return runs;
  }
  function boxShape(s) {
    const [x0, y0, x1, y1, z0] = s.b;
    let z1 = s.tall ? BACK_H : s.wall ? wallTop(s) : s.b[5],
      fade = 1;
    // (a piece of wall starting high up, over a door, while the wall is lower than that: not there)
    if (z1 <= z0 + 0.01) {
      const [cx, cy] = px((x0 + x1) / 2, (y0 + y1) / 2, z0);
      return {
        d: depth((x0 + x1) / 2, (y0 + y1) / 2),
        parts: [],
        bb: [cx, cy, cx + 0.01, cy + 0.01],
        fp: fpOf(x0, y0, x1, y1, z0, z0 + 0.01),
      };
    }
    // (seen from the second floor, a wall round the void stands up to it while at the back)
    if (lowerMode() && s.raise) {
      z1 = s.raiseAlways ? BACK_H : wallTop({ n: s.raise, b: s.b });
      s = { ...s, joins: null };
    }
    // a meeting of walls: its sides towards the walls as high as it now are not drawn (walls told what stands against
    // them, linkWalls, are drawn side by side below)
    if (s.joins && !s.adj) {
      let cut = 0;
      for (const [bit, n] of s.joins) if (Math.abs((n ? wallTop({ n, b: s.b }) : WALL_H) - z1) < 0.01) cut |= bit;
      s = { ...s, cut };
    }
    if (s.fold) {
      const f = frontness(s.facing);
      if (s.fold === "roof") fade = f;
      else if (z1 > FOLD_TO) z1 = FOLD_TO + (z1 - FOLD_TO) * f;
      if (fade < 0.02 || z1 - z0 < 0.02) {
        const [cx, cy] = px((x0 + x1) / 2, (y0 + y1) / 2, z0);
        return {
          d: depth((x0 + x1) / 2, (y0 + y1) / 2),
          parts: [],
          bb: [cx, cy, cx + 0.01, cy + 0.01],
          fp: fpOf(x0, y0, x1, y1, z0, z0 + 0.01),
        };
      }
    }
    const corners = [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ],
      parts = [],
      bb = [Infinity, Infinity, -Infinity, -Infinity];
    const edge = s.glass ? "rgba(120,190,215,.9)" : null,
      alpha = (s.glass ? 0.38 : 1) * fade;
    // the walls standing against this one (linkWalls): each side in stretches, each from the top of what stands against
    // it there (its own foot where nothing does) up; a stretch against a wall as high is not there at all
    const sides = s.adj
      ? s.adj.map((list, k) => (list.length ? sideRuns(list, k % 2 ? y0 : x0, k % 2 ? y1 : x1, z0) : null))
      : null;
    const at = (k, u) => (k === 0 ? [u, y0] : k === 1 ? [x1, u] : k === 2 ? [u, y1] : [x0, u]);
    for (let k = 0; k < 4; k++) {
      // the side faces that look at the viewer: the outward normal turned with the camera points down the screen
      const p = corners[k],
        q = corners[(k + 1) % 4],
        nx = q[1] - p[1],
        ny = -(q[0] - p[0]);
      const nu = nx * VC - ny * VS,
        nv = nx * VS + ny * VC;
      if (nu + nv <= 1e-9) continue;
      const pts = [px(p[0], p[1], z0), px(q[0], q[1], z0), px(q[0], q[1], z1), px(p[0], p[1], z1)];
      grow(bb, pts);
      const light = (nu * LIGHT[0] - nv * LIGHT[1]) / Math.hypot(nu, nv),
        fill = shade(s.c, 0.78 + 0.14 * light);
      if (sides && sides[k]) {
        for (const [u0, u1, zl] of sides[k]) {
          if (zl >= z1 - 0.01) continue;
          const a = at(k, u0),
            b = at(k, u1);
          parts.push({
            path: pathOf([px(a[0], a[1], zl), px(b[0], b[1], zl), px(b[0], b[1], z1), px(a[0], a[1], z1)]),
            fill,
            stroke: edge || (s.wall ? fill : null),
            alpha,
            grain: s.grain,
          });
        }
        continue;
      }
      if (s.cut & (1 << k)) continue; // where two pieces of one long box meet
      // (a wall's face is edged in its own colour: two pieces of a wall side by side showed a thin seam between them)
      parts.push({ path: pathOf(pts), fill, stroke: edge || (s.wall ? fill : null), alpha, grain: s.grain });
    }
    const top = corners.map(p => px(p[0], p[1], z1));
    grow(bb, top);
    let stroke = s.wall ? "rgba(80,90,110,.35)" : edge,
      outline = null;
    if (stroke && (s.cut || sides)) {
      // the outline of the top without the edges where two pieces meet (a wall against this one: no line while it stands
      // as high or higher, unless it is of another colour)
      outline = new Path2D();
      for (let k = 0; k < 4; k++) {
        if (sides && sides[k]) {
          for (const [u0, u1, zl, line] of sides[k])
            if (zl < z1 - 0.01 || (line && zl < z1 + 0.01)) {
              const a = at(k, u0),
                b = at(k, u1);
              outline.moveTo(...px(a[0], a[1], z1));
              outline.lineTo(...px(b[0], b[1], z1));
            }
        } else if (!(s.cut & (1 << k))) {
          outline.moveTo(...top[k]);
          outline.lineTo(...top[(k + 1) % 4]);
        }
      }
    }
    const topFill = shade(s.c, s.wall ? 0.92 : 1.04);
    parts.push({
      path: pathOf(top),
      fill: topFill,
      stroke: outline ? (s.wall ? topFill : null) : stroke,
      alpha,
      grain: s.grain,
    });
    if (outline) parts.push({ path: outline, fill: null, stroke, alpha });
    if (s.roof) parts.push(...roofParts(px, [x0, y0, x1, y1], z1, M, PX)); // a closed room's lid: roof.js
    // a thin box (a wall, glass, a leg) stands on its middle line: furniture pushed a few cm into a wall stays in front of
    // or behind the wall, not "overlapping" it
    const thin = (lo, hi) => (hi - lo < 0.3 ? [(lo + hi) / 2 - 0.01, (lo + hi) / 2 + 0.01] : [lo, hi]);
    const [fx0, fx1] = thin(x0, x1),
      [fy0, fy1] = thin(y0, y1);
    // a thin wall or glass is a building plane (see rel): furniture pushed into it stays on its own side
    const w = x1 - x0,
      dd = y1 - y0,
      plane = !(s.wall || s.glass)
        ? null
        : w < 0.3 && dd > 2 * w
          ? { ax: 0, c: (x0 + x1) / 2, lo: y0, hi: y1 }
          : dd < 0.3 && w > 2 * dd
            ? { ax: 1, c: (y0 + y1) / 2, lo: x0, hi: x1 }
            : null;
    return {
      d: depth((x0 + x1) / 2, (y0 + y1) / 2) + z0 * 0.001 + (s.bias || 0),
      parts,
      bb,
      fp: fpOf(fx0, fy0, fx1, fy1, z0, z1),
      fpE: s.wall ? 0.12 : 0,
      plane,
    };
  }
  // A pane of glass (glass.js): one shape on its line, the same from both sides. The clear glass and the frosted bands in
  // it (half see-through, the bands over the glass), its black rails and posts, a door's handle on both faces (the far one
  // seen through the glass), the lettering on the face the camera sees, laid out left to right on the screen whichever
  // side that is (the letters are the right way round from both sides). A building plane as a wall is (see rel).
  function paneShape(s) {
    const { ax, c, lo, hi } = s,
      h = s.t / 2,
      e = 0.005 * M,
      FRAME_C = "#1b1b1e";
    // (zMax: a door standing in a wall that rises and sinks: no higher than itself)
    const zTop = s.n ? Math.min(wallTop(s), s.zMax || Infinity) : s.z1;
    const P = (u, w, z) => (ax === 1 ? px(u, c + w, z) : px(c + w, u, z));
    const nrm = ax === 1 ? [0, 1] : [1, 0],
      al = ax === 1 ? [1, 0] : [0, 1];
    const facing = /** @param {any[]} p0 */ ([nx, ny]) => nx * VC - ny * VS + (nx * VS + ny * VC);
    const lightOf = /** @param {any[]} p0 */ ([nx, ny]) => {
      const nu = nx * VC - ny * VS,
        nv = nx * VS + ny * VC;
      return (nu * LIGHT[0] - nv * LIGHT[1]) / (Math.hypot(nu, nv) || 1);
    };
    const near = facing(nrm) >= 0 ? 1 : -1;
    const faceK = 0.78 + 0.14 * lightOf([nrm[0] * near, nrm[1] * near]);
    const endHi = facing(al) > 1e-9,
      endLo = facing([-al[0], -al[1]]) > 1e-9;
    const hiK = 0.78 + 0.14 * lightOf(al),
      loK = 0.78 + 0.14 * lightOf([-al[0], -al[1]]);
    const parts = [],
      bb = [Infinity, Infinity, -Infinity, -Infinity];
    const quad = pts => {
      grow(bb, pts);
      return pathOf(pts);
    };
    const col = c =>
      typeof c === "string" ? c : "#" + c.map(v => Math.round(v).toString(16).padStart(2, "0")).join("");
    // a block on the pane's line: u along it, z up, w across it (towards its +normal); front: only its face to the camera
    const slab = (u0, u1, z0, z1, w0, w1, c, alpha = 1, o = {}) => {
      z1 = Math.min(z1, zTop);
      if (z1 <= z0 + 1e-6 || u1 <= u0 + 1e-6) return;
      const wf = near > 0 ? w1 : w0,
        k = o.stroke || null,
        cc = col(c);
      if (!o.front) {
        if (endLo)
          parts.push({
            path: quad([P(u0, w0, z0), P(u0, w1, z0), P(u0, w1, z1), P(u0, w0, z1)]),
            fill: shade(cc, loK),
            stroke: k,
            alpha,
            grain: o.grain,
          });
        if (endHi)
          parts.push({
            path: quad([P(u1, w0, z0), P(u1, w1, z0), P(u1, w1, z1), P(u1, w0, z1)]),
            fill: shade(cc, hiK),
            stroke: k,
            alpha,
            grain: o.grain,
          });
      }
      parts.push({
        path: quad([P(u0, wf, z0), P(u1, wf, z0), P(u1, wf, z1), P(u0, wf, z1)]),
        fill: shade(cc, o.even ? 0.97 : faceK),
        stroke: k,
        alpha,
        grain: o.grain,
      });
      if (!o.front)
        parts.push({
          path: quad([P(u0, w0, z1), P(u1, w0, z1), P(u1, w1, z1), P(u0, w1, z1)]),
          fill: shade(cc, 1.04),
          stroke: k,
          alpha,
          grain: o.grain,
        });
    };
    const handles = side => {
      for (const d of s.handles) {
        const a = side * (h + 0.012 * M),
          b = side * (h + 0.05 * M);
        slab(d.u - 0.0125 * M, d.u + 0.0125 * M, d.z0, d.z1, Math.min(a, b), Math.max(a, b), FRAME_C);
      }
    };
    handles(-near);
    // the glass, the bands in it
    const z0 = s.z0 || 0;
    slab(lo, hi, z0, zTop, -h, h, s.tint, s.alpha, { stroke: "rgba(120,190,215,.9)" });
    for (const b of s.bands)
      slab(b.u0 === null ? lo : b.u0, b.u1 === null ? hi : b.u1, b.z0, b.z1, -h, h, b.c, b.a || 0.76, {
        front: true,
        even: true,
        grain: b.grain,
      }); // (frost scatters the light: as light from either side)
    // the frame: the bottom rail, the rails across, the top rail (while the pane stands up to it), the posts, the ends
    const fw0 = -(h + e),
      fw1 = h + e,
      top = s.topRail && zTop >= s.topFrom ? zTop - s.topRail : zTop;
    if (s.bottom) slab(lo, hi, z0, z0 + s.bottom, fw0, fw1, FRAME_C);
    for (const [a, b] of s.rails) slab(lo, hi, a, b, fw0, fw1, FRAME_C);
    if (top < zTop) slab(lo, hi, top, zTop, fw0 - s.topW, fw1 + s.topW, FRAME_C);
    for (const [a, b, c] of s.posts) slab(a, b, z0 + s.bottom, top, fw0, fw1, c || FRAME_C);
    if (s.ends) {
      slab(lo, lo + s.ends, z0 + s.bottom, top, fw0, fw1, FRAME_C);
      slab(hi - s.ends, hi, z0 + s.bottom, top, fw0, fw1, FRAME_C);
    }
    // the lettering on the face the camera sees: the way along the line that goes right on the screen
    if (s.texts.length) {
      const ltr = P(hi, 0, 0)[0] >= P(lo, 0, 0)[0] ? 1 : -1,
        wt = near * (h + e + 0.002 * M);
      for (const t of s.texts) {
        if (t.top > zTop + 1e-6) continue;
        const cols = [...t.text].length * 6 - 1,
          len = cols * t.q;
        const left = t.align === "left" ? (ltr > 0 ? t.u0 : t.u1) : (t.u0 + t.u1) / 2 - (ltr * len) / 2;
        const at = k => left + ltr * k * t.q; // the screen-left edge of column k
        const path = new Path2D(),
          cell = (k0, k1, za, zb) => {
            const ua = Math.min(at(k0), at(k1)),
              ub = Math.max(at(k0), at(k1)),
              pts = [P(ua, wt, za), P(ub, wt, za), P(ub, wt, zb), P(ua, wt, zb)];
            grow(bb, pts);
            path.moveTo(pts[0][0], pts[0][1]);
            for (let n = 1; n < 4; n++) path.lineTo(pts[n][0], pts[n][1]);
            path.closePath();
          };
        [...t.text].forEach((ch, i) =>
          (FONT[ch] || FONT[" "]).forEach((row, r) =>
            [...row].forEach((v, k) => {
              if (v === "1") cell(i * 6 + k, i * 6 + k + 1, t.top - (r + 1) * t.qz, t.top - r * t.qz);
            }),
          ),
        );
        for (const [k, z, sz] of t.dots) {
          const d = sz / t.q / 2;
          cell(k - d, k + d, z - sz / 2, z + sz / 2);
        }
        parts.push({ path, fill: col(t.c || [246, 248, 248]) });
      }
    }
    handles(near);
    const fp = ax === 1 ? fpOf(lo, c - 0.01, hi, c + 0.01, z0, zTop) : fpOf(c - 0.01, lo, c + 0.01, hi, z0, zTop);
    const mid = (lo + hi) / 2;
    return {
      d: ax === 1 ? depth(mid, c) : depth(c, mid),
      parts,
      bb,
      fp,
      fpE: s.wall ? 0.12 : 0,
      plane: { ax, c, lo, hi },
    };
  }
  function ellipsePath(x, y, rx) {
    const p = new Path2D();
    p.ellipse(x, y, rx, rx / 2, 0, 0, Math.PI * 2);
    return p;
  }
  function cylShape(s) {
    const [x, y] = s.at,
      [bx, by] = px(x, y, 0),
      [, ty] = px(x, y, s.h),
      rx = s.r * PX;
    const body = new Path2D();
    body.rect(bx - rx, ty, rx * 2, by - ty);
    const dark = shade(s.c, 0.82);
    return {
      d: depth(x, y),
      bb: [bx - rx, ty - rx / 2, bx + rx, by + rx / 2],
      fp: fpOf(x - s.r, y - s.r, x + s.r, y + s.r, 0, s.h),
      parts: [
        { path: body, fill: dark },
        { path: ellipsePath(bx, by, rx), fill: dark },
        { path: ellipsePath(bx, ty, rx), fill: shade(s.c, 1.05) },
      ],
    };
  }
  function ballShape(s) {
    const [x, y, z] = s.at,
      [sx, sy] = px(x, y, z),
      r = s.r * PX;
    const g = ctx.createRadialGradient(sx - r * 0.35, sy - r * 0.35, r * 0.1, sx, sy, r);
    g.addColorStop(0, shade(s.c, 1.3));
    g.addColorStop(1, shade(s.c, 0.8));
    const p = new Path2D();
    p.arc(sx, sy, r, 0, Math.PI * 2);
    return {
      d: depth(x, y),
      bb: [sx - r, sy - r, sx + r, sy + r],
      parts: [{ path: p, fill: g }],
      fp: fpOf(x - s.r, y - s.r, x + s.r, y + s.r, z - s.r * 0.8, z + s.r),
    };
  }
  // a picture standing on its footprint: as wide as the footprint's diagonal, its anchor on the footprint's lowest corner
  // (`z`: standing that high, on a step)
  function spriteShape(o, q) {
    const meta = PIECES[o.piece],
      z = o.z || 0;
    let y = -Infinity;
    for (const [cx, cy] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      y = Math.max(y, px(o.ci + (cx * o.L) / 2, o.cj + (cy * o.D) / 2, z)[1]);
    const x = px(o.ci, o.cj, z)[0],
      w = (o.L + o.D) * PX,
      sc = w / meta.w,
      lift = ((o.lift || 0) * PX) / 32;
    const flip = !!o.flip !== (q % 2 === 1);
    const left = flip ? x - (meta.w - meta.anchor[0]) * sc : x - meta.anchor[0] * sc,
      top = y - lift - meta.anchor[1] * sc;
    const sh = o.flat ? null : { at: px(o.ci, o.cj, z), rx: (o.L + o.D) * 0.36 * PX, a: 0.16 };
    return {
      d: depth(o.ci, o.cj) + z * 0.001,
      sprite: o,
      x,
      y: y - lift,
      sc,
      flip,
      meta,
      bb: [left, top, left + meta.w * sc, top + meta.h * sc],
      sh,
      fp: fpOf(
        o.ci - o.L / 2,
        o.cj - o.D / 2,
        o.ci + o.L / 2,
        o.cj + o.D / 2,
        z,
        z + Math.max(0.3, (meta.anchor[1] * sc - ((o.L + o.D) * PX) / 4) / ZPX),
      ),
    };
  }
  // A padlock on a closed room (Staff Only): drawn flat to the screen on the room's lid (at height z), as big as a
  // quarter of the room's smaller side. Brass, so it stands out of the slate roof under it (it was dark slate, and was
  // lost on it), and with some body: a thick case (its front face over a darker edge below it), a pale rim along its
  // top, a gloss across it, a dark keyhole in a round plate; a steel shackle, round, lit along its upper left; its
  // shadow on the lid, falling to the right
  function padlock(i, j, z, size) {
    const fp = fpOf(i - 0.05, j - 0.05, i + 0.05, j + 0.05, z, z + 0.02);
    return {
      kind: "custom",
      fp,
      at: [i, j],
      build() {
        const [x, y] = px(i, j, z),
          w = Math.min(size * 0.26, 2.3) * PX,
          h = w * 0.78,
          r = w * 0.19,
          deep = w * 0.11; // the case's thickness, seen under its front face
        const bx = x - w / 2,
          by = y - h * 0.6,
          sw = w * 0.58,
          sh = w * 0.52,
          th = w * 0.13;
        const arch = (g, dx, dy) => {
          g.beginPath();
          g.moveTo(x - sw / 2 + th / 2 + dx, by + r);
          g.lineTo(x - sw / 2 + th / 2 + dx, by - sh + sw / 2 + dy);
          g.arc(x + dx, by - sh + sw / 2 + dy, sw / 2 - th / 2, Math.PI, 0);
          g.lineTo(x + sw / 2 - th / 2 + dx, by + r);
        };
        const draw = g => {
          g.save();
          g.lineJoin = "round";
          // its shadow on the lid
          g.beginPath();
          g.ellipse(x + w * 0.1, by + h + deep + w * 0.04, w * 0.68, w * 0.17, 0, 0, Math.PI * 2);
          g.fillStyle = "rgba(14,20,36,.34)";
          g.fill();
          // the shackle: a round steel bar, dark along its edge, lit along its upper left
          g.lineCap = "butt";
          arch(g, 0, 0);
          g.lineWidth = th;
          g.strokeStyle = "#7c8696";
          g.stroke();
          arch(g, 0, 0);
          g.lineWidth = th * 0.66;
          g.strokeStyle = "#c9d1dc";
          g.stroke();
          arch(g, -th * 0.12, -th * 0.1);
          g.lineWidth = th * 0.24;
          g.strokeStyle = "#ffffff";
          g.stroke();
          // the case's edge below its face: darker brass
          g.beginPath();
          g.roundRect(bx, by + deep, w, h, r);
          g.fillStyle = "#9a5a12";
          g.fill();
          // its face: brass, lighter at the top
          const face = g.createLinearGradient(0, by, 0, by + h);
          face.addColorStop(0, "#ffd866");
          face.addColorStop(0.55, "#f6b93a");
          face.addColorStop(1, "#e09422");
          g.beginPath();
          g.roundRect(bx, by, w, h, r);
          g.fillStyle = face;
          g.fill();
          g.lineWidth = Math.max(0.3, w * 0.02);
          g.strokeStyle = "rgba(122,68,10,.55)";
          g.stroke();
          // a pale rim along its top, a gloss across its upper left
          g.save();
          g.clip();
          g.beginPath();
          g.roundRect(bx + w * 0.05, by + w * 0.045, w * 0.9, h, r * 0.8);
          g.lineWidth = w * 0.035;
          g.strokeStyle = "rgba(255,255,255,.5)";
          g.stroke();
          g.beginPath();
          g.ellipse(bx + w * 0.22, by + h * 0.12, w * 0.5, h * 0.3, -0.5, 0, Math.PI * 2);
          g.fillStyle = "rgba(255,255,255,.2)";
          g.fill();
          g.restore();
          // the keyhole: a darker round plate, the hole in it (a round head and a slot widening down)
          const ky = by + h * 0.44,
            kr = w * 0.085;
          g.beginPath();
          g.arc(x, ky + h * 0.08, w * 0.2, 0, Math.PI * 2);
          g.fillStyle = "rgba(160,96,16,.4)";
          g.fill();
          g.beginPath();
          g.arc(x, ky, kr, 0, Math.PI * 2);
          g.moveTo(x - kr * 0.45, ky);
          g.lineTo(x + kr * 0.45, ky);
          g.lineTo(x + kr * 0.8, ky + h * 0.3);
          g.lineTo(x - kr * 0.8, ky + h * 0.3);
          g.closePath();
          g.fillStyle = "#4a2a08";
          g.fill();
          g.restore();
        };
        return {
          d: depth(i, j) + z * 0.001,
          bb: [bx - w * 0.14 - 2, by - sh - th - 2, bx + w * 1.3 + 2, by + h + deep + w * 0.24 + 2],
          fp,
          parts: [{ draw }],
        };
      },
    };
  }
  // while the camera turns, a thing smaller on screen than this (screen pixels) is left out of its frames
  const LOD = 0.9;
  function solidShape(s, q) {
    if (s.kind === "sprite") return img[s.o.piece] ? spriteShape(s.o, q) : null;
    if (s.kind === "sofa") {
      const sh = sofaShape(s, { px, depth, VC, VS, PX, ZPX, ctx, CX, CY, exact: exactTurn() });
      sh.bake = exactTurn();
      return sh;
    }
    if (s.kind === "recwall") {
      // shown while the wall's inner face looks at the camera (then the wall stands tall)
      const show = frontness([-1, 0]),
        sh = Reception.wall(s.R, M, px, show);
      const { i, j0, j1 } = s.R.sign;
      if (show < 0.02) {
        const [cx, cy] = px(i, (j0 + j1) / 2, 0);
        sh.bb = [cx, cy, cx + 0.01, cy + 0.01];
      }
      return {
        d: depth(i, (j0 + j1) / 2),
        bb: sh.bb,
        parts: sh.parts,
        fp: fpOf(i - 0.01, j0, i + 0.01, j1, 0, 2.45 * M),
        fpE: 0.12,
        plane: { ax: 0, c: i, lo: j0, hi: j1 },
      };
    }
    if (s.kind === "recend") {
      // (the room's end wall: shown while its inner face, to the north, looks at the camera)
      const show = frontness([0, -1]),
        sh = Reception.endWall(s.R, M, px, show);
      const { j, i0, i1 } = s.R.end;
      if (show < 0.02) {
        const [cx, cy] = px((i0 + i1) / 2, j, 0);
        sh.bb = [cx, cy, cx + 0.01, cy + 0.01];
      }
      return {
        d: depth((i0 + i1) / 2, j),
        bb: sh.bb,
        parts: sh.parts,
        fp: fpOf(i0, j - 0.01, i1, j + 0.01, 0, 2.45 * M),
        fpE: 0.12,
        plane: { ax: 1, c: j, lo: i0, hi: i1 },
      };
    }
    if (s.kind === "mesh") {
      // (a thing hung on a wall that stands tall only at the back of the view, `onWall` its outward normal: shown only
      // while the wall stands up to its top)
      if (s.onWall && wallTop({ n: s.onWall }) < s.fp[5] - 0.01) {
        const [cx, cy] = px((s.fp[0] + s.fp[1]) / 2, (s.fp[2] + s.fp[3]) / 2, 0);
        return {
          d: depth((s.fp[0] + s.fp[1]) / 2, (s.fp[2] + s.fp[3]) / 2),
          parts: [],
          bb: [cx, cy, cx + 0.01, cy + 0.01],
          fp: s.fp,
        };
      }
      const sh = meshShape(s, {
        px,
        depth,
        VC,
        VS,
        PX,
        ZPX,
        ctx,
        lod: exactTurn() ? 0 : LOD / cam.z,
        hair: 1 / cam.z,
        grain: GRAIN,
      });
      sh.bake = exactTurn();
      if (s.fpE) sh.fpE = s.fpE; // (laptops come and go: the picture is of the ones open, see drawBaked)
      if (s.onWall) {
        const f = s.fp;
        sh.plane = s.onWall[0]
          ? { ax: 0, c: (f[0] + f[1]) / 2, lo: f[2], hi: f[3] }
          : { ax: 1, c: (f[2] + f[3]) / 2, lo: f[0], hi: f[1] };
      }
      return sh;
    } // painted once per zoom step
    if (s.kind === "custom") {
      // drawn in code (cooler.js); one hung on a column or wall shows while it stands up to it (onWall: its normal)
      if (s.onWall && wallTop({ n: s.onWall }) < s.fp[5] - 0.01) {
        const [cx, cy] = px(s.at[0], s.at[1], 0);
        return { d: depth(s.at[0], s.at[1]), parts: [], bb: [cx, cy, cx + 0.01, cy + 0.01], fp: s.fp };
      }
      // (what is put on a wall is painted once into its own picture while the camera stands)
      const sh = s.build({ px, depth, VC, VS, PX, ZPX });
      if (s.bakeable) sh.bake = exactTurn();
      return sh;
    }
    if (s.kind === "vase")
      return {
        d: depth(s.at[0], s.at[1]),
        bb: vaseBox(s, px, PX, ZPX),
        live: s,
        fp: fpOf(s.at[0] - 0.42, s.at[1] - 0.42, s.at[0] + 0.42, s.at[1] + 0.42, 0, 3),
      }; // drawn afresh each frame
    if (s.kind === "pane") return paneShape(s);
    if (s.kind === "table") {
      const sh = tableShape(s);
      sh.bake = exactTurn();
      return sh;
    }
    return s.kind === "box" ? boxShape(s) : s.kind === "cyl" ? cylShape(s) : ballShape(s);
  }
  return { pathOf, grow, linkWalls, glassEnds, boxShape, ellipsePath, spriteShape, padlock, solidShape };
}
