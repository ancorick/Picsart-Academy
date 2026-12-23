// @ts-nocheck
// House plants drawn in code for v2 (no pictures), as in the photos of the CEO's desk (docs/ceo-desk): the tall black
// plant stands (open frames of square steel tube) with dark square pots on them, and what grows in them:
// - "zz": a ZZ plant, stiff stems rising and leaning out, glossy dark oval leaflets in pairs along them;
// - "pothos": a trailing pothos, a mound of heart-shaped leaves over the pot and vines hanging down beside the stand;
// - "spider": a spider plant, arching thin blades, green with a pale stripe;
// - "syngonium": arrow-shaped light green leaves on stalks, pale veins;
// - "dracaena": a bare trunk and a spiky head of long thin leaves (in a pot on the floor);
// - "snake": a snake plant, stiff upright sword-like leaves, dark green banded, yellow at the edges (a tall pot);
// - "lily": a peace lily, broad glossy dark leaves arching out on stalks, a few white flowers over them;
// - "yucca": a tall yucca, a bare trunk with long thin leaves arching out and down from its upper half.
// Sizes in metres. The stand and the pot are one whole object of boxes (boxMesh); the plant is a shape of its own over
// the pot's rim (its leaves real 3D points, sorted back to front and drawn as curved leaf outlines), so it turns with
// the camera and sorts after the pot it grows from.
import { boxMesh } from "./stairs";
import { LIFE, swayOf } from "../life";

const STEEL = [26, 26, 29],
  POT = [54, 56, 60],
  SOIL = [52, 40, 30];
function seeded(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// a stand (h m high, w m square; h 0: the pot stands on the floor) at (x, y), a pot of size p on it, a plant of `kind`
// (pot: the pot's colour, dark unless given)
export function plantOnStand(
  { x, y, h = 0, w = 0.3, p = 0.26, ph = 0.24, kind = "zz", seed = 1, size = 1, pot = POT },
  M,
) {
  const T = v => v * M,
    boxes = [];
  const B = (x0, x1, y0, y1, z0, z1, rgb) => boxes.push({ b: [T(x0), T(y0), T(x1), T(y1), T(z0), T(z1)], rgb });
  const a = w / 2,
    t = 0.026;
  if (h > 0) {
    // the frame: a ring of tube at the foot and at the top, four uprights between them
    for (const z of [
      [0, t],
      [h - t, h],
    ]) {
      B(x - a, x + a, y - a, y - a + t, z[0], z[1], STEEL);
      B(x - a, x + a, y + a - t, y + a, z[0], z[1], STEEL);
      B(x - a, x - a + t, y - a + t, y + a - t, z[0], z[1], STEEL);
      B(x + a - t, x + a, y - a + t, y + a - t, z[0], z[1], STEEL);
    }
    for (const [cx, cy] of [
      [x - a, y - a],
      [x + a - t, y - a],
      [x - a, y + a - t],
      [x + a - t, y + a - t],
    ])
      B(cx, cx + t, cy, cy + t, t, h - t, STEEL);
  }
  // the pot: dark, square, a little narrower at the foot; the soil in it
  const q = p / 2,
    z0 = h,
    z1 = h + ph;
  B(x - q * 0.9, x + q * 0.9, y - q * 0.9, y + q * 0.9, z0, z0 + ph * 0.3, pot);
  B(x - q, x + q, y - q, y + q, z0 + ph * 0.3, z1, pot);
  B(x - q + 0.015, x + q - 0.015, y - q + 0.015, y + q - 0.015, z1, z1 + 0.003, SOIL);
  const stand = boxMesh(boxes);
  const plant = growth({ x, y, z: z1, r: q, kind, seed, size, floor: h }, M);
  return [stand, plant];
}

// A plant alone, for a pot that is part of another whole object (a table with what stands on it): a box of that
// object's with the plant as its `rider` (stairs.js), over the pot's rim (x, y the pot's middle, z its rim, r half its
// width, metres). It takes its place in the object's own order: a monitor in front of it on the table hides it.
export function foliage({ x, y, z, r, kind = "pothos", seed = 1, size = 1 }, M) {
  const plant = growth({ x, y, z, r, kind, seed, size }, M),
    f = plant.fp;
  return { b: [f[0], f[2], f[1], f[3], f[4], f[5]], rgb: [0, 0, 0], rider: plant };
}

// the plant's leaves: [{ kind, base: [x, y, z], tip: [x, y, z], w (m), c: colours, stem?, vein? }] in metres
function leavesOf({ x, y, z, r, kind, seed, size }) {
  const rnd = seeded(seed * 7919 + 17),
    L = [];
  const greens = {
    zz: ["#1f4f2a", "#2f6b37", "#3f8a45"],
    pothos: ["#2f6a2e", "#4d8c3a", "#79b356"],
    spider: ["#4f8f3a", "#7fb85a", "#e8f0d0"],
    syngonium: ["#5e9a48", "#8cc06a", "#d9ecc4"],
    dracaena: ["#2c5a32", "#3f7a3f", "#6aa05a"],
    snake: ["#2f5a2c", "#4a7a3a", "#d8c44a"],
    lily: ["#1f4f2c", "#2b6a37", "#3b8044"],
    yucca: ["#2a5631", "#3b7340", "#5a9152"],
  }[kind];
  if (kind === "zz") {
    for (let k = 0; k < 8; k++) {
      const phi = rnd() * Math.PI * 2,
        lean = 0.12 + rnd() * 0.22,
        len = (0.45 + rnd() * 0.45) * size;
      const s0 = [x + Math.cos(phi) * r * 0.3, y + Math.sin(phi) * r * 0.3, z];
      const s1 = [s0[0] + Math.cos(phi) * lean * len, s0[1] + Math.sin(phi) * lean * len, z + len];
      L.push({ kind: "stem", base: s0, tip: s1, w: 0.012, c: "#3c5a2a" });
      for (let i = 3; i <= 10; i++) {
        const f = i / 10,
          at = [s0[0] + (s1[0] - s0[0]) * f, s0[1] + (s1[1] - s0[1]) * f, s0[2] + (s1[2] - s0[2]) * f];
        for (const sd of [-1, 1]) {
          const a2 = phi + sd * (1.2 + rnd() * 0.3),
            l = 0.1 * (1.15 - f * 0.4);
          L.push({
            kind: "leaf",
            base: at,
            tip: [at[0] + Math.cos(a2) * l, at[1] + Math.sin(a2) * l, at[2] + 0.02 + l * 0.3],
            w: 0.05,
            c: greens[k % 3 === 0 ? 0 : 1],
            gloss: true,
          });
        }
      }
    }
  } else if (kind === "pothos") {
    for (let k = 0; k < 34; k++) {
      const phi = rnd() * Math.PI * 2,
        s = rnd() * r * 1.1,
        b = [x + Math.cos(phi) * s * 0.5, y + Math.sin(phi) * s * 0.5, z + 0.03 + rnd() * 0.08];
      L.push({
        kind: "heart",
        base: b,
        tip: [b[0] + Math.cos(phi) * 0.09, b[1] + Math.sin(phi) * 0.09, b[2] + 0.05 + rnd() * 0.06],
        w: 0.085,
        c: greens[Math.floor(rnd() * 3)],
      });
    }
    for (let v = 0; v < 10; v++) {
      const phi = rnd() * Math.PI * 2,
        drop = (0.35 + rnd() * 0.55) * size,
        out = r + 0.03 + rnd() * 0.06;
      const o = [x + Math.cos(phi) * out, y + Math.sin(phi) * out];
      L.push({
        kind: "stem",
        base: [x + Math.cos(phi) * r * 0.8, y + Math.sin(phi) * r * 0.8, z + 0.02],
        tip: [o[0], o[1], z - drop],
        w: 0.006,
        c: "#4b6a33",
      });
      for (let i = 0; i < 9; i++) {
        const f = i / 9,
          b = [o[0] + (rnd() - 0.5) * 0.03, o[1] + (rnd() - 0.5) * 0.03, z - drop * f];
        const a2 = phi + (rnd() - 0.5) * 2;
        L.push({
          kind: "heart",
          base: b,
          tip: [b[0] + Math.cos(a2) * 0.06, b[1] + Math.sin(a2) * 0.06, b[2] - 0.04],
          w: 0.065,
          c: greens[Math.floor(rnd() * 3)],
        });
      }
    }
  } else if (kind === "spider") {
    for (let k = 0; k < 38; k++) {
      const phi = rnd() * Math.PI * 2,
        len = (0.22 + rnd() * 0.2) * size,
        up = 0.08 + rnd() * 0.22;
      const b = [x, y, z + 0.01],
        mid = [x + Math.cos(phi) * len * 0.5, y + Math.sin(phi) * len * 0.5, z + up];
      L.push({
        kind: "blade",
        base: b,
        mid,
        tip: [x + Math.cos(phi) * len, y + Math.sin(phi) * len, z + up - 0.12 - rnd() * 0.1],
        w: 0.024,
        c: greens[rnd() < 0.5 ? 0 : 1],
        stripe: greens[2],
      });
    }
  } else if (kind === "syngonium") {
    for (let k = 0; k < 12; k++) {
      const phi = rnd() * Math.PI * 2,
        out = 0.05 + rnd() * 0.12,
        hgt = (0.15 + rnd() * 0.22) * size;
      const s1 = [x + Math.cos(phi) * out, y + Math.sin(phi) * out, z + hgt];
      L.push({ kind: "stem", base: [x, y, z], tip: s1, w: 0.008, c: "#6f9a4a" });
      L.push({
        kind: "arrow",
        base: s1,
        tip: [s1[0] + Math.cos(phi) * 0.17, s1[1] + Math.sin(phi) * 0.17, s1[2] + 0.04 + rnd() * 0.06],
        w: 0.13,
        c: greens[Math.floor(rnd() * 2)],
        vein: greens[2],
      });
    }
  } else if (kind === "snake") {
    for (let k = 0; k < 22; k++) {
      const phi = rnd() * Math.PI * 2,
        s0 = rnd() * r * 0.7,
        len = (0.55 + rnd() * 0.45) * size,
        lean = 0.05 + rnd() * 0.18;
      const b = [x + Math.cos(phi) * s0, y + Math.sin(phi) * s0, z];
      L.push({
        kind: "sword",
        base: b,
        tip: [b[0] + Math.cos(phi) * lean * len, b[1] + Math.sin(phi) * lean * len, z + len],
        w: 0.055,
        c: greens[rnd() < 0.5 ? 0 : 1],
        edge: greens[2],
      });
    }
  } else if (kind === "lily") {
    // stalks rising and leaning out of the middle, a broad leaf on each going on outwards and drooping at its tip
    for (let k = 0; k < 20; k++) {
      const phi = (k / 20) * Math.PI * 2 + rnd() * 0.5,
        out = (0.06 + rnd() * 0.16) * size,
        hgt = (0.16 + rnd() * 0.26) * size,
        len = (0.2 + rnd() * 0.12) * size;
      const s1 = [x + Math.cos(phi) * out, y + Math.sin(phi) * out, z + hgt];
      L.push({ kind: "stem", base: [x, y, z], tip: s1, w: 0.008, c: "#2f5a30" });
      L.push({
        kind: "leaf",
        base: s1,
        tip: [s1[0] + Math.cos(phi) * len, s1[1] + Math.sin(phi) * len, s1[2] + 0.05 - rnd() * 0.12],
        w: 0.12 * size,
        c: greens[Math.floor(rnd() * 3)],
        gloss: true,
      });
    }
    // the flowers: thin stalks straight up, a white spathe on each
    for (let k = 0; k < 3; k++) {
      const phi = rnd() * Math.PI * 2,
        s1 = [x + Math.cos(phi) * 0.05, y + Math.sin(phi) * 0.05, z + (0.46 + rnd() * 0.14) * size];
      L.push({ kind: "stem", base: [x, y, z], tip: s1, w: 0.006, c: "#4f7f45" });
      L.push({
        kind: "leaf",
        base: s1,
        tip: [s1[0] + Math.cos(phi) * 0.02, s1[1] + Math.sin(phi) * 0.02, s1[2] + 0.11 * size],
        w: 0.05 * size,
        c: "#f1f0e6",
      });
    }
  } else if (kind === "yucca") {
    const top = [x + 0.02, y, z + 1.05 * size];
    L.push({ kind: "stem", base: [x, y, z], tip: top, w: 0.05, c: "#7a6a52" });
    for (let k = 0; k < 64; k++) {
      const f = 0.45 + rnd() * 0.55,
        at = [x + 0.02 * f, y, z + 1.05 * size * f];
      const phi = rnd() * Math.PI * 2,
        len = (0.45 + rnd() * 0.3) * size,
        up = 0.25 + f * 0.5 - rnd() * 0.25;
      L.push({
        kind: "blade",
        base: at,
        mid: [at[0] + Math.cos(phi) * len * 0.5, at[1] + Math.sin(phi) * len * 0.5, at[2] + up * len],
        tip: [at[0] + Math.cos(phi) * len, at[1] + Math.sin(phi) * len, at[2] + (up - 0.55) * len],
        w: 0.026,
        c: greens[Math.floor(rnd() * 3)],
      });
    }
  } else if (kind === "dracaena") {
    const top = [x + 0.03, y, z + 0.85 * size];
    L.push({ kind: "stem", base: [x, y, z], tip: top, w: 0.03, c: "#6b5a44" });
    for (let k = 0; k < 40; k++) {
      const phi = rnd() * Math.PI * 2,
        up = (rnd() - 0.35) * 0.9,
        len = 0.28 + rnd() * 0.18;
      L.push({
        kind: "blade",
        base: top,
        mid: [top[0] + Math.cos(phi) * len * 0.5, top[1] + Math.sin(phi) * len * 0.5, top[2] + up * len * 0.6],
        tip: [top[0] + Math.cos(phi) * len, top[1] + Math.sin(phi) * len, top[2] + up * len],
        w: 0.02,
        c: greens[Math.floor(rnd() * 3)],
      });
    }
  }
  return L;
}

// the plant as a shape drawn in code (app.js "custom"): its leaves sorted far to near and drawn on the screen
function growth(o, M) {
  const T = v => v * M,
    leaves = leavesOf(o);
  let x0 = Infinity,
    x1 = -Infinity,
    y0 = Infinity,
    y1 = -Infinity,
    z0 = Infinity,
    z1 = -Infinity;
  for (const l of leaves)
    for (const p of [l.base, l.tip]) {
      x0 = Math.min(x0, p[0]);
      x1 = Math.max(x1, p[0]);
      y0 = Math.min(y0, p[1]);
      y1 = Math.max(y1, p[1]);
      z0 = Math.min(z0, p[2]);
      z1 = Math.max(z1, p[2]);
    }
  // (its place for sorting: over the pot's rim, so it comes after the pot and the stand it grows from)
  const fp = [T(o.x - o.r), T(o.x + o.r), T(o.y - o.r), T(o.y + o.r), T(o.z), T(Math.max(z1, o.z + 0.05))];
  return {
    kind: "custom",
    fp,
    at: [T(o.x), T(o.y)],
    // (swaying: painted every frame, not kept as a picture; life.js)
    bakeable: !LIFE,
    build(V) {
      const { px, depth, PX, ZPX } = V,
        K = PX / ZPX,
        P = p => px(T(p[0]), T(p[1]), T(p[2]));
      const items = leaves.map(l => ({
        l,
        k: depth(T((l.base[0] + l.tip[0]) / 2), T((l.base[1] + l.tip[1]) / 2)) + K * T((l.base[2] + l.tip[2]) / 2),
      }));
      items.sort((a, b) => a.k - b.k);
      const bb = [Infinity, Infinity, -Infinity, -Infinity];
      const grow = p => {
        bb[0] = Math.min(bb[0], p[0] - 3);
        bb[1] = Math.min(bb[1], p[1] - 3);
        bb[2] = Math.max(bb[2], p[0] + 3);
        bb[3] = Math.max(bb[3], p[1] + 3);
      };
      const shots = items.map(({ l }) => {
        const b = P(l.base),
          t = P(l.tip),
          m = l.mid ? P(l.mid) : null;
        grow(b);
        grow(t);
        if (m) grow(m);
        return { l, b, t, m };
      });
      // (the plant leans round its pot's rim: a point moves across by the sway times its height over the rim)
      const rimY = P([o.x, o.y, o.z])[1];
      if (LIFE) {
        const more = 0.045 * Math.max(0, rimY - bb[1]);
        bb[0] -= more;
        bb[2] += more;
      }
      const draw = g => {
        g.lineCap = "round";
        g.lineJoin = "round";
        const s = swayOf(o.seed, performance.now() / 1000),
          lean = p => (s && p ? [p[0] + s * Math.max(0, rimY - p[1]), p[1]] : p);
        for (const shot of shots) {
          const { l } = shot,
            b = lean(shot.b),
            t = lean(shot.t),
            m = lean(shot.m);
          const dx = t[0] - b[0],
            dy = t[1] - b[1],
            d = Math.hypot(dx, dy) || 1e-6,
            nx = -dy / d,
            ny = dx / d,
            w = T(l.w) * PX * 0.5;
          if (l.kind === "stem") {
            g.strokeStyle = l.c;
            g.lineWidth = Math.max(0.6, T(l.w) * PX);
            g.beginPath();
            g.moveTo(b[0], b[1]);
            g.lineTo(t[0], t[1]);
            g.stroke();
            continue;
          }
          if (l.kind === "sword") {
            // a long stiff leaf, widest a third of the way up, pointed: its yellow edge round it
            const W = Math.max(0.8, w),
              p1 = [b[0] + dx * 0.33 + nx * W, b[1] + dy * 0.33 + ny * W],
              p2 = [b[0] + dx * 0.33 - nx * W, b[1] + dy * 0.33 - ny * W];
            g.beginPath();
            g.moveTo(b[0] + nx * W * 0.5, b[1] + ny * W * 0.5);
            g.lineTo(p1[0], p1[1]);
            g.lineTo(t[0], t[1]);
            g.lineTo(p2[0], p2[1]);
            g.lineTo(b[0] - nx * W * 0.5, b[1] - ny * W * 0.5);
            g.closePath();
            g.fillStyle = l.c;
            g.fill();
            g.strokeStyle = l.edge;
            g.lineWidth = Math.max(0.4, W * 0.28);
            g.stroke();
            continue;
          }
          if (l.kind === "blade") {
            g.strokeStyle = l.c;
            g.lineWidth = Math.max(0.6, T(l.w) * PX);
            g.beginPath();
            g.moveTo(b[0], b[1]);
            g.quadraticCurveTo(m[0], m[1], t[0], t[1]);
            g.stroke();
            if (l.stripe) {
              g.strokeStyle = l.stripe;
              g.lineWidth = Math.max(0.3, T(l.w) * PX * 0.35);
              g.stroke();
            }
            continue;
          }
          // a leaf outline from its base to its tip: an oval (zz), a heart (pothos), an arrow (syngonium)
          const mx = b[0] + dx * 0.45,
            my = b[1] + dy * 0.45,
            W = l.kind === "heart" ? w * 1.25 : l.kind === "arrow" ? w * 1.1 : w;
          g.beginPath();
          g.moveTo(b[0], b[1]);
          if (l.kind === "arrow") {
            g.lineTo(b[0] + nx * W * 0.9 - dx * 0.12, b[1] + ny * W * 0.9 - dy * 0.12);
            g.quadraticCurveTo(mx + nx * W, my + ny * W, t[0], t[1]);
            g.quadraticCurveTo(
              mx - nx * W,
              my - ny * W,
              b[0] - nx * W * 0.9 - dx * 0.12,
              b[1] - ny * W * 0.9 - dy * 0.12,
            );
          } else {
            g.quadraticCurveTo(mx + nx * W, my + ny * W, t[0], t[1]);
            g.quadraticCurveTo(mx - nx * W, my - ny * W, b[0], b[1]);
          }
          g.closePath();
          g.fillStyle = l.c;
          g.fill();
          if (l.gloss || l.vein) {
            g.strokeStyle = l.vein || "rgba(255,255,255,.28)";
            g.lineWidth = Math.max(0.3, w * 0.18);
            g.beginPath();
            g.moveTo(b[0], b[1]);
            g.lineTo(b[0] + dx * 0.85, b[1] + dy * 0.85);
            g.stroke();
          }
        }
      };
      const [cx, cy] = [(fp[0] + fp[1]) / 2, (fp[2] + fp[3]) / 2];
      return { d: depth(cx, cy), bb: bb[0] < Infinity ? bb : [0, 0, 0.01, 0.01], fp, parts: [{ draw }] };
    },
  };
}
