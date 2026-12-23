// @ts-nocheck
// The water corner of Аудитория Ada Lovelace (docs/ada-lovelace, the photo of the cooler), drawn entirely in code like
// the vase (the hall's cooler is the same one in white): the black floor-standing water cooler with its blue 19-litre bottle (ridges, a handle, water inside), the
// cup dispenser on the column beside it (a clear tube of white cups between a beige cap and holder, a cup sticking out
// below) and the black mesh bin in its bag, heaped with used paper cups.
//
// Round things are bodies of revolution: a profile (radius by height) whose silhouette is drawn from the circles at
// each height (this 2:1 view shows a circle on the floor as an ellipse twice as wide as high, the same from all four
// sides), shaded by gradients across it. The cooler's body is a box whose faces are lit like the rest of the floor,
// its front (taps, drip tray, door, lights) drawn on the front face while that face looks at the camera.
// Each thing is one shape in the scene's sort (kind "custom": `build(V)` makes its shape for the camera's turn).
// Sizes in metres; M: tiles per metre.

const S2 = Math.SQRT2;
const rgb = /** @param {any[]} p0 @param {any} [k] @param {any} [a] */ ([r, g, b], k = 1, a = 1) =>
  `rgba(${Math.round(Math.min(255, r * k))},${Math.round(Math.min(255, g * k))},${Math.round(Math.min(255, b * k))},${a})`;
function seeded(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// a body of revolution at (x, y) from height z (tiles), profile [[h, r], …] in tiles; fill(g, x0, x1, y0, y1) gives
// its paint; returns the parts to paint (body, then the top's ellipse)
/**
 * @param {any} V  @param {number} x  @param {number} y  @param {number} z  @param {number[][]} profile
 * @param {{ body: any, top: any, rim?: any, ridges?: any[], bottom?: boolean }} look
 */
function lathe(V, x, y, z, profile, { body, top, rim, ridges = [], bottom = true }) {
  const { px, PX, ZPX } = V;
  const [cx, cy0] = px(x, y, z);
  const pts = profile.map(([h, r]) => ({ y: cy0 - h * ZPX, rx: r * S2 * PX }));
  const rmax = Math.max(...pts.map(p => p.rx)),
    first = pts[0],
    last = pts[pts.length - 1];
  return {
    bb: [cx - rmax, last.y - last.rx / 2, cx + rmax, first.y + first.rx / 2],
    draw(g) {
      const path = new Path2D();
      path.moveTo(cx + first.rx, first.y);
      for (const p of pts) path.lineTo(cx + p.rx, p.y);
      path.ellipse(cx, last.y, last.rx, last.rx / 2, 0, 0, Math.PI, true); // round over the back of the top
      for (let k = pts.length - 1; k >= 0; k--) path.lineTo(cx - pts[k].rx, pts[k].y);
      if (bottom) path.ellipse(cx, first.y, first.rx, first.rx / 2, 0, Math.PI, 0, true); // round under the front
      path.closePath();
      g.fillStyle = body(g, cx - rmax, cx + rmax, last.y, first.y);
      g.fill(path);
      // ridges: the front half of the circle at their heights
      for (const [h, col, w] of ridges) {
        const k = pts.findIndex((p, i) => i + 1 < profile.length && profile[i + 1][0] >= h),
          p0 = profile[Math.max(0, k)],
          p1 = profile[Math.min(profile.length - 1, k + 1)];
        const t = p1[0] > p0[0] ? (h - p0[0]) / (p1[0] - p0[0]) : 0,
          r = (p0[1] + (p1[1] - p0[1]) * t) * S2 * PX,
          yy = cy0 - h * ZPX;
        g.beginPath();
        g.ellipse(cx, yy, r, r / 2, 0, 0, Math.PI);
        g.strokeStyle = col;
        g.lineWidth = w;
        g.stroke();
      }
      if (top) {
        g.beginPath();
        g.ellipse(cx, last.y, last.rx, last.rx / 2, 0, 0, Math.PI * 2);
        g.fillStyle = typeof top === "function" ? top(g, cx, last.y, last.rx) : top;
        g.fill();
        if (rim) {
          g.strokeStyle = rim;
          g.lineWidth = Math.max(0.4, last.rx * 0.06);
          g.stroke();
        }
      }
    },
  };
}
// a gradient across a round body: dark at the edges, a highlight left of the middle (the light comes from the upper left)
const across = stops => (g, x0, x1) => {
  const gr = g.createLinearGradient(x0, 0, x1, 0);
  for (const [t, c] of stops) gr.addColorStop(t, c);
  return gr;
};

// the parts of a box (x0..x1, y0..y1, z0..z1 tiles): its faces that look at the camera, lit, then its top
function boxFaces(V, b, col, { k = 1, top = null } = {}) {
  const { px, VC, VS } = V,
    [x0, y0, x1, y1, z0, z1] = b;
  const c = [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    out = [];
  for (let s = 0; s < 4; s++) {
    const p = c[s],
      q = c[(s + 1) % 4],
      nx = q[1] - p[1],
      ny = -(q[0] - p[0]);
    const nu = nx * VC - ny * VS,
      nv = nx * VS + ny * VC;
    if (nu + nv <= 1e-9) continue;
    const light = (nu * 0.55 - nv * 0.8) / Math.hypot(nu, nv);
    const pts = [px(p[0], p[1], z0), px(q[0], q[1], z0), px(q[0], q[1], z1), px(p[0], p[1], z1)];
    out.push({ pts, fill: rgb(col, k * (0.78 + 0.16 * light)), side: [Math.sign(nx), Math.sign(ny)] });
  }
  out.push({ pts: c.map(([x, y]) => px(x, y, z1)), fill: top || rgb(col, k * 1.06), side: null });
  return out;
}
const poly = (g, pts, fill, stroke, lw = 0.5) => {
  g.beginPath();
  g.moveTo(...pts[0]);
  for (const p of pts.slice(1)) g.lineTo(...p);
  g.closePath();
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = lw;
    g.stroke();
  }
};

function shapeOf(V, fp, draws) {
  const { px, depth } = V,
    bb = [Infinity, Infinity, -Infinity, -Infinity];
  for (const x of [fp[0], fp[1]])
    for (const y of [fp[2], fp[3]])
      for (const z of [fp[4], fp[5]]) {
        const [sx, sy] = px(x, y, z);
        bb[0] = Math.min(bb[0], sx - 2);
        bb[1] = Math.min(bb[1], sy - 2);
        bb[2] = Math.max(bb[2], sx + 2);
        bb[3] = Math.max(bb[3], sy + 2);
      }
  return {
    d: depth((fp[0] + fp[1]) / 2, (fp[2] + fp[3]) / 2),
    bb,
    fp,
    parts: [
      {
        draw: g => {
          g.save();
          for (const d of draws) d(g);
          g.restore();
        },
      },
    ],
  };
}

// ---------- the water cooler: (x0, y0) the corner of its footprint with the smaller x and y; face: the way its front
// looks ([0, 1] south by default, its back to a wall on the north); white: the white one of the hall (else the black
// one of Ada Lovelace); bottle false: the bottom-loading kind with no bottle on top (the Work Space's, white, its taps
// white too, a flat top)
export function makeCooler(x0, y0, M, { white = false, face = [0, 1], scale = 1, bottle: withBottle = true } = {}) {
  // (W0, H0: the sizes the front's details are drawn to; scale: a smaller cooler, everything of it smaller alike)
  const T = v => v * M,
    TK = v => v * M * scale,
    W0 = 0.31,
    H0 = 0.98,
    W = W0 * scale,
    D = 0.33 * scale,
    H = H0 * scale;
  const [fx, fy] = face,
    sx = fy,
    sy = -fx; // forward, and across the front from its left to right
  const ex = Math.abs(fx) * D + Math.abs(sx) * W,
    ey = Math.abs(fy) * D + Math.abs(sy) * W;
  const cx = x0 + ex / 2,
    cy = y0 + ey / 2;
  const b = [T(x0), T(y0), T(x0 + ex), T(y0 + ey), 0, T(H)];
  const bx = cx + fx * 0.01 * scale,
    by = cy + fy * 0.01 * scale;
  const fp = [T(x0), T(x0 + ex), T(y0), T(y0 + ey), 0, T(H) + (withBottle ? TK(0.47) : 0)];
  return {
    kind: "custom",
    fp,
    at: [(fp[0] + fp[1]) / 2, (fp[2] + fp[3]) / 2],
    build(V) {
      const { px } = V,
        BODY = white ? [232, 233, 230] : [26, 26, 29];
      const faces = boxFaces(V, b, BODY, { top: rgb(white ? [244, 244, 241] : [34, 34, 38]) });
      const seam = white ? "rgba(120,124,130,.45)" : "rgba(0,0,0,.35)";
      // a point on the front face at u (m from its left edge, seen from the front), z (m)
      const F = (u, z) =>
        px(T(cx + (fx * D) / 2 + sx * (u * scale - W / 2)), T(cy + (fy * D) / 2 + sy * (u * scale - W / 2)), TK(z));
      const front = faces.some(f => f.side && f.side[0] === fx && f.side[1] === fy);
      const bottle = lathe(
        V,
        T(bx),
        T(by),
        T(H),
        [
          [0, TK(0.04)],
          [TK(0.035), TK(0.05)],
          [TK(0.07), TK(0.11)],
          [TK(0.1), TK(0.133)],
          [TK(0.2), TK(0.136)],
          [TK(0.3), TK(0.133)],
          [TK(0.4), TK(0.136)],
          [TK(0.44), TK(0.124)],
          [TK(0.465), TK(0.1)],
        ],
        {
          body: across([
            [0, "rgba(16,58,120,.97)"],
            [0.18, "rgba(52,122,200,.96)"],
            [0.32, "rgba(150,205,250,.95)"],
            [0.42, "rgba(70,140,215,.95)"],
            [0.78, "rgba(30,90,170,.96)"],
            [1, "rgba(14,50,110,.97)"],
          ]),
          top: (g, cx, cy, rx) => {
            const gr = g.createRadialGradient(cx - rx * 0.3, cy - rx * 0.15, rx * 0.1, cx, cy, rx);
            gr.addColorStop(0, "rgba(170,215,250,.95)");
            gr.addColorStop(1, "rgba(40,105,185,.97)");
            return gr;
          },
          rim: "rgba(20,60,120,.9)",
          ridges: [
            [TK(0.1), "rgba(190,225,255,.55)", 0.6],
            [TK(0.2), "rgba(20,70,140,.45)", 0.5],
            [TK(0.3), "rgba(190,225,255,.4)", 0.5],
            [TK(0.4), "rgba(20,70,140,.45)", 0.5],
          ],
        },
      );
      // the handle, on the bottle's left side (seen from the front), shown while that side looks at the camera; the
      // paper cup on the top's front left corner
      const hnx = -sx,
        hny = -sy,
        hv = hnx * V.VC - hny * V.VS + (hnx * V.VS + hny * V.VC);
      const cupX = cx + sx * (0.05 * scale - W / 2) + fx * (D / 2 - 0.045 * scale),
        cupY = cy + sy * (0.05 * scale - W / 2) + fy * (D / 2 - 0.045 * scale);
      const cup = lathe(
        V,
        T(cupX),
        T(cupY),
        T(H),
        [
          [0, TK(0.026)],
          [TK(0.085), TK(0.036)],
        ],
        {
          body: across([
            [0, "#c9ccd2"],
            [0.35, "#ffffff"],
            [1, "#d4d7dc"],
          ]),
          top: "#e9ebee",
          rim: "#b9bdc4",
        },
      );
      return shapeOf(V, fp, [
        g => {
          for (const f of faces) poly(g, f.pts, f.fill, seam, 0.4);
          // a sheen down the glossy front
          if (front) {
            const a = F(0, 0),
              c = F(W0, H0),
              gr = g.createLinearGradient(a[0], c[1], c[0], a[1]);
            gr.addColorStop(0, "rgba(255,255,255,0)");
            gr.addColorStop(0.45, "rgba(255,255,255,.07)");
            gr.addColorStop(0.55, "rgba(255,255,255,0)");
            poly(g, [F(0, 0), F(W0, 0), F(W0, H0), F(0, H0)], gr);
            // the lower door's seam and the dispensing recess: a dark niche, a silver plate with the two taps (hot red,
            // cold blue), the grille of the drip tray
            poly(
              g,
              [F(0.02, 0.445), F(W0 - 0.02, 0.445), F(W0 - 0.02, 0.45), F(0.02, 0.45)],
              white ? "rgba(90,94,100,.55)" : "rgba(0,0,0,.6)",
            );
            poly(
              g,
              [F(0.045, 0.49), F(W0 - 0.045, 0.49), F(W0 - 0.045, 0.75), F(0.045, 0.75)],
              "#0c0c0e",
              "rgba(90,90,96,.7)",
              0.5,
            );
            poly(g, [F(0.07, 0.68), F(W0 - 0.07, 0.68), F(W0 - 0.07, 0.73), F(0.07, 0.73)], "#d9dbde");
            for (const [u, c2] of /** @type {[number, string][]} */ (
              withBottle
                ? [
                    [0.105, "#c8453c"],
                    [0.195, "#3f86c8"],
                  ]
                : [
                    [0.105, "#e6e7e9"],
                    [0.195, "#e6e7e9"],
                  ]
            )) {
              poly(g, [F(u, 0.64), F(u + 0.035, 0.64), F(u + 0.035, 0.68), F(u, 0.68)], c2);
              poly(g, [F(u + 0.01, 0.62), F(u + 0.025, 0.62), F(u + 0.025, 0.64), F(u + 0.01, 0.64)], "#9da2a8");
            }
            poly(g, [F(0.06, 0.495), F(W0 - 0.06, 0.495), F(W0 - 0.06, 0.525), F(0.06, 0.525)], "#2b2b30");
            for (let u = 0.07; u < W0 - 0.06; u += 0.02)
              poly(g, [F(u, 0.497), F(u + 0.006, 0.497), F(u + 0.006, 0.523), F(u, 0.523)], "#55555c");
            poly(g, [F(0.08, 0.57), F(0.15, 0.57), F(0.15, 0.6), F(0.08, 0.6)], "rgba(220,220,220,.55)"); // the sticker
            // the brand in red at the top left, the three lights at the top right
            poly(g, [F(0.05, 0.925), F(0.12, 0.925), F(0.12, 0.932), F(0.05, 0.932)], "#b8322b");
            for (const [z, c2] of [
              [0.93, "#ffd23a"],
              [0.905, "#6a6a70"],
              [0.88, "#6a6a70"],
            ]) {
              const [lx, ly] = F(W0 - 0.035, z);
              g.beginPath();
              g.arc(lx, ly, 0.9, 0, Math.PI * 2);
              g.fillStyle = c2;
              g.fill();
            }
          }
          if (!withBottle) return;
          // the seat of the bottle on the top
          {
            const [sx, sy] = px(T(bx), T(by), T(H)),
              r = TK(0.07) * S2 * V.PX;
            g.beginPath();
            g.ellipse(sx, sy, r, r / 2, 0, 0, Math.PI * 2);
            g.fillStyle = white ? "#c9cbcf" : "#111114";
            g.fill();
          }
          // the bottle (the handle behind it first when that side is away, over it when it is near), the paper cup
          const handle = () => {
            const h0 = T(H) + TK(0.13),
              h1 = T(H) + TK(0.33),
              out = TK(0.155),
              xs = T(bx) + hnx * out,
              ys = T(by) + hny * out;
            const a = px(xs, ys, h0),
              c = px(xs, ys, h1),
              w = TK(0.035) * S2 * V.PX;
            g.beginPath();
            g.moveTo(a[0] - w, a[1]);
            g.lineTo(c[0] - w, c[1]);
            g.lineTo(c[0] + w, c[1]);
            g.lineTo(a[0] + w, a[1]);
            g.closePath();
            g.fillStyle = "rgba(30,85,165,.95)";
            g.fill();
            g.strokeStyle = "rgba(150,200,245,.6)";
            g.lineWidth = 0.5;
            g.stroke();
          };
          if (hv <= 0) handle();
          bottle.draw(g);
          if (hv > 0) handle();
          cup.draw(g);
        },
      ]);
    },
  };
}

// ---------- the cup dispenser on a wall face at x0 (its tube's middle at y): the tube of cups ----------
// n: the outward normal of the wall it hangs on when that wall rises and sinks with the camera (shown while it stands
// tall), null for a wall that stays; dir: +1 on a face looking +x, -1 on one looking -x; lift: m higher (or lower)
// than the usual 0.86 m for the bottom of the cup sticking out
export function makeCupHolder(x0, y, M, n = [1, 0], { dir = 1, lift = 0, axis = "x" } = {}) {
  // (axis "y": the face looks along y: x0 is then the face's y and y the tube's x, e.g. a cooler's side)
  const T = v => v * M,
    r = 0.038,
    cx = x0 + 0.05 * dir,
    L = v => T(v + lift),
    Y = axis === "y";
  /** @param {number} p  @param {number} q  @returns {[number, number]} */
  const XY = (p, q) => (Y ? [q, p] : [p, q]);
  const a0 = T(Math.min(x0, cx - r)),
    a1 = T(Math.max(x0, cx + r)),
    b0 = T(y - r),
    b1 = T(y + r);
  const fp = Y ? [b0, b1, a0, a1, L(0.86), L(1.42)] : [a0, a1, b0, b1, L(0.86), L(1.42)];
  return {
    kind: "custom",
    fp,
    at: [(fp[0] + fp[1]) / 2, (fp[2] + fp[3]) / 2],
    onWall: n || undefined,
    build(V) {
      const BEIGE = across([
        [0, "#bfae84"],
        [0.35, "#efe2bf"],
        [1, "#b9a77c"],
      ]);
      const parts = [
        lathe(
          V,
          ...XY(T(cx), T(y)),
          L(0.865),
          [
            [0, T(0.022)],
            [T(0.055), T(0.03)],
          ],
          {
            body: across([
              [0, "#c6c9ce"],
              [0.35, "#ffffff"],
              [1, "#cfd2d6"],
            ]),
            top: "#f4f5f6",
          },
        ), // a cup sticking out
        lathe(
          V,
          ...XY(T(cx), T(y)),
          L(0.92),
          [
            [0, T(r + 0.004)],
            [T(0.07), T(r + 0.004)],
          ],
          { body: BEIGE, top: "#e6d8b2" },
        ),
        lathe(
          V,
          ...XY(T(cx), T(y)),
          L(0.99),
          [
            [0, T(r - 0.006)],
            [T(0.27), T(r - 0.006)],
          ],
          {
            body: across([
              [0, "#d8dade"],
              [0.3, "#ffffff"],
              [1, "#e1e3e6"],
            ]),
            top: "#f6f7f8",
          },
        ), // the cups inside
        lathe(
          V,
          ...XY(T(cx), T(y)),
          L(0.99),
          [
            [0, T(r)],
            [T(0.36), T(r)],
          ],
          {
            body: across([
              [0, "rgba(200,215,225,.35)"],
              [0.3, "rgba(255,255,255,.55)"],
              [0.45, "rgba(220,232,240,.2)"],
              [1, "rgba(190,205,215,.35)"],
            ]),
            top: null,
          },
        ),
        lathe(
          V,
          ...XY(T(cx), T(y)),
          L(1.35),
          [
            [0, T(r + 0.004)],
            [T(0.04), T(r + 0.004)],
            [T(0.065), T(r - 0.01)],
          ],
          { body: BEIGE, top: "#efe3c3" },
        ), // the cap
      ];
      return shapeOf(V, fp, [
        g => {
          // the bracket on the wall behind the tube
          const { px } = V,
            P = (q, z) => px(...XY(T(x0), T(q)), z),
            b = [P(y - 0.03, L(0.92)), P(y + 0.03, L(0.92)), P(y + 0.03, L(1.04)), P(y - 0.03, L(1.04))];
          poly(g, b, "#d8c9a2", "rgba(120,100,60,.5)", 0.4);
          for (const p of parts) p.draw(g);
        },
      ]);
    },
  };
}

// ---------- the bin: black mesh, a black bag folded over its rim, heaped with used paper cups ----------
// white: the hall's white plastic bin with a light grey bag and a few cups in it
export function makeBin(x, y, M, { white = false, scale: k = 1 } = {}) {
  // (scale: a smaller bin, everything of it smaller alike)
  const T = v => v * M,
    H = 0.36 * k,
    r0 = 0.12 * k,
    r1 = 0.145 * k,
    rnd = seeded(white ? 977 : 4242);
  const fp = [T(x - r1 - 0.01), T(x + r1 + 0.01), T(y - r1 - 0.01), T(y + r1 + 0.01), 0, T(H + 0.12)];
  // the cups: where each lies on the heap (m from the middle), how high, tipped which way
  const cups = Array.from({ length: white ? 7 : 16 }, (_, n) => {
    const a = rnd() * Math.PI * 2,
      s = Math.sqrt(rnd()) * 0.105 * k;
    return {
      dx: Math.cos(a) * s,
      dy: Math.sin(a) * s,
      z: H - 0.02 * k + (0.105 * k - s) * 0.55 + rnd() * 0.03 * k,
      tip: rnd() < 0.55,
      ang: rnd() * Math.PI * 2,
      n,
    };
  });
  return {
    kind: "custom",
    fp,
    at: [T(x), T(y)],
    build(V) {
      const { px, depth } = V;
      const body = lathe(
        V,
        T(x),
        T(y),
        0,
        [
          [0, T(r0)],
          [T(H), T(r1)],
        ],
        white
          ? {
              body: across([
                [0, "#c9cbcf"],
                [0.3, "#ffffff"],
                [0.55, "#eceef0"],
                [1, "#bfc2c7"],
              ]),
              top: "#8d9197",
            }
          : {
              body: across([
                [0, "#07070a"],
                [0.3, "#3a3a40"],
                [0.5, "#17171b"],
                [1, "#050507"],
              ]),
              top: "#0b0b0d",
            },
      );
      const bag = lathe(
        V,
        T(x),
        T(y),
        T(H - 0.035 * k),
        [
          [0, T(r1 + 0.004 * k)],
          [T(0.04 * k), T(r1 + 0.006 * k)],
        ],
        white
          ? {
              body: across([
                [0, "#a9adb3"],
                [0.28, "#e3e5e8"],
                [0.4, "#c3c6cb"],
                [1, "#9a9ea5"],
              ]),
              top: "#7c8087",
              rim: "rgba(255,255,255,.6)",
            }
          : {
              body: across([
                [0, "#101013"],
                [0.28, "#4a4a52"],
                [0.4, "#1c1c20"],
                [1, "#0a0a0c"],
              ]),
              top: "#151518",
              rim: "rgba(120,120,130,.5)",
            },
      );
      const order = cups.map(c => ({ ...c, d: depth(T(x + c.dx), T(y + c.dy)) })).sort((a, b) => a.d - b.d);
      return shapeOf(V, fp, [
        g => {
          body.draw(g);
          // the mesh: fine bars round the front half
          const [cx, cy] = px(T(x), T(y), 0),
            [, ty] = px(T(x), T(y), T(H));
          if (!white)
            for (let t = 0.06; t < 1; t += 0.06) {
              // (the white one is plain plastic)
              const a = Math.PI * t,
                rb = T(r0) * S2 * V.PX,
                rt = T(r1) * S2 * V.PX;
              g.beginPath();
              g.moveTo(cx + Math.cos(a) * rb, cy + (Math.sin(a) * rb) / 2);
              g.lineTo(cx + Math.cos(a) * rt, ty + (Math.sin(a) * rt) / 2);
              g.strokeStyle = "rgba(255,255,255,.07)";
              g.lineWidth = 0.4;
              g.stroke();
            }
          bag.draw(g);
          // the cups, back to front: upright ones as little cones, tipped ones lying on their side
          for (const c of order) {
            const [sx, sy] = px(T(x + c.dx), T(y + c.dy), T(c.z)),
              rr = T(0.033 * k) * S2 * V.PX,
              rs = T(0.024 * k) * S2 * V.PX,
              h = T(0.07 * k) * V.ZPX;
            if (!c.tip) {
              g.beginPath();
              g.moveTo(sx - rs, sy);
              g.lineTo(sx - rr, sy - h);
              g.ellipse(sx, sy - h, rr, rr / 2, 0, Math.PI, 0, true);
              g.lineTo(sx + rs, sy);
              g.ellipse(sx, sy, rs, rs / 2, 0, 0, Math.PI);
              g.closePath();
              const gr = g.createLinearGradient(sx - rr, 0, sx + rr, 0);
              gr.addColorStop(0, "#c9ccd2");
              gr.addColorStop(0.35, "#ffffff");
              gr.addColorStop(1, "#d2d5da");
              g.fillStyle = gr;
              g.fill();
              g.strokeStyle = "rgba(140,145,155,.6)";
              g.lineWidth = 0.35;
              g.stroke();
              g.beginPath();
              g.ellipse(sx, sy - h, rr * 0.86, rr * 0.43, 0, 0, Math.PI * 2);
              g.fillStyle = "#e7e9ec";
              g.fill();
            } else {
              g.save();
              g.translate(sx, sy - rr * 0.4);
              g.rotate(Math.cos(c.ang) * 0.9);
              g.scale(1, 0.75);
              g.beginPath();
              g.moveTo(-h / 2, -rs);
              g.lineTo(h / 2, -rr);
              g.lineTo(h / 2, rr);
              g.lineTo(-h / 2, rs);
              g.closePath();
              const gr = g.createLinearGradient(0, -rr, 0, rr);
              gr.addColorStop(0, "#ffffff");
              gr.addColorStop(1, "#c4c8ce");
              g.fillStyle = gr;
              g.fill();
              g.strokeStyle = "rgba(140,145,155,.6)";
              g.lineWidth = 0.35;
              g.stroke();
              g.beginPath();
              g.ellipse(h / 2, 0, rr * 0.35, rr, 0, 0, Math.PI * 2);
              g.fillStyle = Math.sin(c.ang) > 0 ? "#f3f4f6" : "#b9bdc4";
              g.fill();
              g.restore();
            }
          }
        },
      ]);
    },
  };
}
