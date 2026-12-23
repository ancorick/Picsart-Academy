// @ts-nocheck
// A tall glazed vase with a bouquet, drawn entirely in code (no pictures) for v2's first floor.
//
// The vase is a body of revolution: its profile (radius by height) is drawn as the silhouette of stacked circles,
// which this 2:1 view shows as ellipses twice as wide as high, so it looks the same from all four sides. Glaze, gold
// bands and the light are gradients across it. The bouquet is real 3D: every stem, leaf and flower head has a place
// in the room, so it turns with the camera, and the heads sway a little. Draw order inside: the body, its gold lip
// and dark mouth, the stems (rising out of the mouth), the front of the lip over them, then leaves, flowers and
// baby's breath from back to front.

// size in metres (all of it, bouquet too, scaled by SCALE: a big floor vase); the profile is [height 0..1, radius]
const HEIGHT = 0.74,
  SCALE = 1.3;
const PROFILE = [
  [0, 0.098],
  [0.05, 0.115],
  [0.13, 0.106],
  [0.3, 0.172],
  [0.47, 0.193],
  [0.66, 0.144],
  [0.84, 0.083],
  [0.93, 0.09],
  [1, 0.12],
];
// a smooth curve through the profile (cubic Hermite, slopes from the neighbours)
function radius(h) {
  const P = PROFILE,
    n = P.length;
  if (h <= 0) return P[0][1];
  if (h >= 1) return P[n - 1][1];
  let k = 1;
  while (P[k][0] < h) k++;
  const [h0, r0] = P[k - 1],
    [h1, r1] = P[k];
  const slope = i =>
    i <= 0
      ? (P[1][1] - P[0][1]) / (P[1][0] - P[0][0])
      : i >= n - 1
        ? (P[n - 1][1] - P[n - 2][1]) / (P[n - 1][0] - P[n - 2][0])
        : (P[i + 1][1] - P[i - 1][1]) / (P[i + 1][0] - P[i - 1][0]);
  const d = h1 - h0,
    t = (h - h0) / d,
    t2 = t * t,
    t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * r0 +
    (t3 - 2 * t2 + t) * d * slope(k - 1) +
    (-2 * t3 + 3 * t2) * r1 +
    (t3 - t2) * d * slope(k)
  );
}

const FLOWERS = {
  pink: { kind: "rose", light: "#ffd6e2", mid: "#f06292", dark: "#a3134f" },
  peach: { kind: "rose", light: "#ffe3d1", mid: "#ff8a65", dark: "#c8401a" },
  cream: { kind: "rose", light: "#fffaf0", mid: "#ffe39a", dark: "#e0a526" },
  daisy: { kind: "daisy", light: "#ffffff", mid: "#eef0f6", dark: "#c9cede", eye: "#ffc928", eyeDark: "#d35400" },
  red: { kind: "tulip", light: "#ff9e8f", mid: "#e53935", dark: "#7f0000" },
  lilac: { kind: "tulip", light: "#e3d7f7", mid: "#9a7bd3", dark: "#4a2a91" },
};
const LEAF = [
  ["#2e7d32", "#66bb6a"],
  ["#2f6f3a", "#7cc47f"],
  ["#1f5f2b", "#4caf50"],
];

function seeded(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// the vase at (ci, cj) on the floor; sizes turned into tiles with M (tiles per metre)
export function makeVase(ci, cj, metre) {
  const M = metre * SCALE,
    rnd = seeded(20251125),
    H = HEIGHT * M,
    top = H;
  const kinds = [
    "pink",
    "peach",
    "red",
    "daisy",
    "cream",
    "lilac",
    "daisy",
    "pink",
    "red",
    "peach",
    "cream",
    "daisy",
    "lilac",
    "pink",
  ];
  const flowers = kinds.map((name, k) => {
    // a dome: one in the middle on top, an inner ring higher, an outer ring lower and wider
    const centre = k === 0,
      inner = k > 0 && k < 6,
      n = inner ? 5 : kinds.length - 6,
      j = inner ? k - 1 : k - 6;
    const phi = (j / n) * Math.PI * 2 + (inner ? 0.6 : 0) + (rnd() - 0.5) * 0.45;
    const s = centre ? 0.02 : inner ? 0.08 + rnd() * 0.05 : 0.17 + rnd() * 0.08;
    const rise = centre ? 0.5 : inner ? 0.38 + rnd() * 0.08 : 0.22 + rnd() * 0.1,
      big = 1.35;
    return {
      ...FLOWERS[name],
      phi,
      s: s * M,
      rise: rise * M,
      size:
        (FLOWERS[name].kind === "tulip" ? 0.05 : FLOWERS[name].kind === "daisy" ? 0.06 : 0.068) *
        M *
        big *
        (0.9 + rnd() * 0.25),
      ph: rnd() * 6.28,
      spin: rnd() * 6.28,
    };
  });
  const leaves = [];
  for (let k = 0; k < 26; k++) {
    const f = flowers[k % flowers.length];
    leaves.push({
      f,
      at: 0.15 + rnd() * 0.4,
      phi: f.phi + (rnd() - 0.5) * 1.6,
      up: 0.1 + rnd() * 0.6,
      len: (0.1 + rnd() * 0.09) * M,
      col: LEAF[k % LEAF.length],
      ph: rnd() * 6.28,
    });
  }
  // baby's breath: little clusters of white dots between the flowers
  const sprigs = [];
  for (let k = 0; k < 26; k++) {
    const phi = rnd() * Math.PI * 2,
      s = (0.06 + rnd() * 0.24) * M,
      z = top + (0.16 + rnd() * 0.36) * M;
    sprigs.push({
      x: Math.cos(phi) * s,
      y: Math.sin(phi) * s,
      z,
      dots: Array.from({ length: 5 }, () => [
        (rnd() - 0.5) * 0.05 * M,
        (rnd() - 0.5) * 0.05 * M,
        (rnd() - 0.5) * 0.04 * M,
      ]),
    });
  }
  return { kind: "vase", at: [ci, cj], M, H, top, flowers, leaves, sprigs, foot: 0.7 };
}

// the box it covers on screen (camera space) for culling, from the vase's foot point
export function vaseBox(v, px, PX, ZPX) {
  const [bx, by] = px(v.at[0], v.at[1], 0),
    R = 0.5 * v.M * PX * Math.SQRT2;
  return [bx - R, by - (v.top + 0.75 * v.M) * ZPX, bx + R, by + R * 0.5];
}

// draw it into g (already in camera space); px(x, y, z) projects a point of the room, depth(x, y) is the sort key
export function drawVase(g, v, t, px, depth, PX, ZPX) {
  const { M } = v,
    [ci, cj] = v.at,
    S2 = PX * Math.SQRT2;
  const [bx, by] = px(ci, cj, 0);
  const rx = h => radius(h) * M * S2,
    yAt = h => by - h * v.H * ZPX;
  const steps = 40;

  // the shadow on the floor: wide and soft, then a dark contact ring
  const sh = g.createRadialGradient(bx + 3, by + 1, 0, bx + 3, by + 1, rx(0.47) * 1.9);
  sh.addColorStop(0, "rgba(20,25,40,.32)");
  sh.addColorStop(0.55, "rgba(20,25,40,.14)");
  sh.addColorStop(1, "rgba(20,25,40,0)");
  g.save();
  g.translate(bx + 3, by + 1);
  g.scale(1, 0.5);
  g.translate(-(bx + 3), -(by + 1));
  g.fillStyle = sh;
  g.beginPath();
  g.arc(bx + 3, by + 1, rx(0.47) * 1.9, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.fillStyle = "rgba(10,15,25,.35)";
  g.beginPath();
  g.ellipse(bx, by + 0.3, rx(0) * 1.06, rx(0) * 0.53, 0, 0, Math.PI * 2);
  g.fill();

  // the body: the front of the foot, up the left side, the back of the lip, down the right side
  const body = new Path2D();
  body.ellipse(bx, by, rx(0), rx(0) / 2, 0, 0, Math.PI);
  for (let k = 0; k <= steps; k++) {
    const h = k / steps;
    body.lineTo(bx - rx(h), yAt(h));
  }
  body.ellipse(bx, yAt(1), rx(1), rx(1) / 2, 0, Math.PI, Math.PI * 2);
  for (let k = steps; k >= 0; k--) {
    const h = k / steps;
    body.lineTo(bx + rx(h), yAt(h));
  }
  body.closePath();
  const R = rx(0.47);
  // deep teal glaze, lit from the upper left
  const glaze = g.createLinearGradient(bx - R, 0, bx + R, 0);
  glaze.addColorStop(0, "#0c4650");
  glaze.addColorStop(0.16, "#238f99");
  glaze.addColorStop(0.3, "#3bb3bb");
  glaze.addColorStop(0.5, "#1d7d88");
  glaze.addColorStop(0.8, "#0f4d58");
  glaze.addColorStop(1, "#08323a");
  g.fillStyle = glaze;
  g.fill(body);
  // darker towards the floor, and a cool reflection of the floor along the very bottom
  const ao = g.createLinearGradient(0, by + rx(0) / 2, 0, yAt(0.32));
  ao.addColorStop(0, "rgba(0,0,0,.42)");
  ao.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = ao;
  g.fill(body);
  const crown = g.createLinearGradient(0, yAt(0.78), 0, yAt(1));
  crown.addColorStop(0, "rgba(0,0,0,0)");
  crown.addColorStop(1, "rgba(0,0,0,.18)");
  g.fillStyle = crown;
  g.fill(body);

  g.save();
  g.clip(body);
  // gold bands round the belly with a wave between them, on the front half (the back half is out of sight)
  const band = (h, w) => {
    g.beginPath();
    g.ellipse(bx, yAt(h), rx(h), rx(h) / 2, 0, 0, Math.PI);
    g.lineWidth = w;
    g.stroke();
  };
  const gold = g.createLinearGradient(bx - R, 0, bx + R, 0);
  gold.addColorStop(0, "#8a6a22");
  gold.addColorStop(0.28, "#fff1b8");
  gold.addColorStop(0.5, "#d9b45a");
  gold.addColorStop(1, "#6e5216");
  g.strokeStyle = gold;
  band(0.385, 0.9);
  band(0.555, 0.9);
  band(0.12, 0.6);
  band(0.82, 0.6);
  const wave = h0 => {
    g.beginPath();
    for (let k = 0; k <= 80; k++) {
      const a = (k / 80) * Math.PI,
        h = h0 + 0.03 * Math.sin(a * 9),
        x = bx + rx(h) * Math.cos(a),
        y = yAt(h) + (rx(h) / 2) * Math.sin(a);
      k ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.lineWidth = 0.55;
    g.stroke();
  };
  wave(0.47);
  // little gold dots on the wave's crests
  g.fillStyle = gold;
  for (let k = 0; k < 9; k++) {
    const a = ((k + 0.5) / 9) * Math.PI,
      h = 0.47 + 0.03 * Math.sin(a * 9) + (k % 2 ? -0.045 : 0.045),
      x = bx + rx(h) * Math.cos(a),
      y = yAt(h) + (rx(h) / 2) * Math.sin(a);
    g.beginPath();
    g.ellipse(x, y, 0.75 * Math.max(0.25, Math.sin(a)), 0.75, 0, 0, Math.PI * 2);
    g.fill();
  }
  // the glaze's shine: a long soft streak on the lit side and a bright spot on the belly
  const streak = new Path2D();
  for (let k = 0; k <= 30; k++) {
    const h = 0.1 + (k / 30) * 0.8;
    streak.lineTo(bx - rx(h) * 0.64, yAt(h));
  }
  for (let k = 30; k >= 0; k--) {
    const h = 0.1 + (k / 30) * 0.8;
    streak.lineTo(bx - rx(h) * 0.43, yAt(h));
  }
  streak.closePath();
  const shine = g.createLinearGradient(0, yAt(0.1), 0, yAt(0.9));
  shine.addColorStop(0, "rgba(255,255,255,0)");
  shine.addColorStop(0.4, "rgba(255,255,255,.42)");
  shine.addColorStop(0.62, "rgba(255,255,255,.2)");
  shine.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = shine;
  g.fill(streak);
  const spot = g.createRadialGradient(bx - R * 0.48, yAt(0.5), 0, bx - R * 0.48, yAt(0.5), R * 0.42);
  spot.addColorStop(0, "rgba(255,255,255,.5)");
  spot.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = spot;
  g.fillRect(bx - R, yAt(1), R * 2, by - yAt(1) + R);
  // a thin rim of light on the shadow side (light bounced from the floor)
  g.strokeStyle = "rgba(160,230,235,.35)";
  g.lineWidth = 0.6;
  g.beginPath();
  for (let k = 4; k <= 34; k++) {
    const h = k / steps;
    g.lineTo(bx + rx(h) - 0.5, yAt(h));
  }
  g.stroke();
  g.restore();
  // the outline, very light
  g.strokeStyle = "rgba(5,30,35,.5)";
  g.lineWidth = 0.5;
  g.stroke(body);

  // the lip: a gold ring round the dark mouth
  const yl = yAt(1),
    ro = rx(1),
    ri = ro * 0.74;
  const lipGold = g.createLinearGradient(bx - ro, 0, bx + ro, 0);
  lipGold.addColorStop(0, "#a07c2c");
  lipGold.addColorStop(0.3, "#fff0b0");
  lipGold.addColorStop(0.6, "#d4ad52");
  lipGold.addColorStop(1, "#7b5d1c");
  g.fillStyle = lipGold;
  g.beginPath();
  g.ellipse(bx, yl, ro, ro / 2, 0, 0, Math.PI * 2);
  g.fill();
  const mouth = g.createRadialGradient(bx, yl + ri * 0.15, 0, bx, yl, ri);
  mouth.addColorStop(0, "#020708");
  mouth.addColorStop(0.7, "#071b1f");
  mouth.addColorStop(1, "#0f3b42");
  g.fillStyle = mouth;
  g.beginPath();
  g.ellipse(bx, yl, ri, ri / 2, 0, 0, Math.PI * 2);
  g.fill();

  // the bouquet: every point placed in the room and projected; the heads sway a little
  const P = (x, y, z) => px(ci + x, cj + y, z);
  const heads = v.flowers.map(f => {
    const sx = Math.sin(t * 1.1 + f.ph) * 0.012 * M,
      sy = Math.cos(t * 0.83 + f.ph) * 0.012 * M;
    const hx = Math.cos(f.phi) * f.s + sx,
      hy = Math.sin(f.phi) * f.s + sy,
      hz = v.top + f.rise;
    const b = [Math.cos(f.phi) * 0.025 * M, Math.sin(f.phi) * 0.025 * M, v.top - 0.03 * M];
    const c = [Math.cos(f.phi) * f.s * 0.25, Math.sin(f.phi) * f.s * 0.25, v.top + f.rise * 0.75];
    return { f, b, c, h: [hx, hy, hz] };
  });
  // a point on a stem (the stem is a quadratic curve, and the view is affine, so the projected curve is exact)
  const onStem = (s, u) => [0, 1, 2].map(i => (1 - u) * (1 - u) * s.b[i] + 2 * (1 - u) * u * s.c[i] + u * u * s.h[i]);
  g.lineCap = "round";
  for (const s of [...heads].sort((a, b) => depth(ci + a.h[0], cj + a.h[1]) - depth(ci + b.h[0], cj + b.h[1]))) {
    const [x0, y0] = P(...s.b),
      [x1, y1] = P(...s.c),
      [x2, y2] = P(...s.h);
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo(x1, y1, x2, y2);
    g.strokeStyle = "#2f6b2a";
    g.lineWidth = 0.95;
    g.stroke();
    g.strokeStyle = "rgba(160,220,120,.45)";
    g.lineWidth = 0.35;
    g.stroke();
  }
  // the front of the lip over the stems' feet
  const front = new Path2D();
  front.ellipse(bx, yl, ro, ro / 2, 0, 0, Math.PI);
  front.ellipse(bx, yl, ri, ri / 2, 0, Math.PI, 0, true);
  front.closePath();
  g.fillStyle = lipGold;
  g.fill(front);
  g.strokeStyle = "rgba(255,250,220,.8)";
  g.lineWidth = 0.45;
  g.beginPath();
  g.ellipse(bx, yl, ro, ro / 2, 0, Math.PI * 0.15, Math.PI * 0.85);
  g.stroke();
  g.strokeStyle = "rgba(60,40,5,.55)";
  g.lineWidth = 0.4;
  g.beginPath();
  g.ellipse(bx, yl, ro, ro / 2, 0, 0, Math.PI * 2);
  g.stroke();

  // leaves, flowers and baby's breath, back to front (higher things a little later)
  const items = [];
  for (const l of v.leaves) {
    const s = heads[v.flowers.indexOf(l.f)],
      base = onStem(s, l.at),
      sway = Math.sin(t * 1.3 + l.ph) * 0.06;
    const dir = [Math.cos(l.phi + sway) * Math.cos(l.up), Math.sin(l.phi + sway) * Math.cos(l.up), Math.sin(l.up)];
    const tip = [base[0] + dir[0] * l.len, base[1] + dir[1] * l.len, base[2] + dir[2] * l.len];
    items.push({
      d: depth(ci + (base[0] + tip[0]) / 2, cj + (base[1] + tip[1]) / 2) + base[2] * 0.02,
      draw: () => leaf(g, P(...base), P(...tip), l.col),
    });
  }
  for (const s of heads) {
    const [hx, hy] = P(...s.h),
      [cx, cy] = P(...s.c);
    // the head leans the way its stem comes up
    const lean = Math.atan2(hx - cx, cy - hy) * 0.6,
      R2 = s.f.size * PX * 1.25;
    items.push({
      d: depth(ci + s.h[0], cj + s.h[1]) + s.h[2] * 0.02 + 0.5,
      draw: () => flower(g, s.f, hx, hy, R2, lean),
    });
  }
  for (const sp of v.sprigs) {
    items.push({
      d: depth(ci + sp.x, cj + sp.y) + sp.z * 0.02 + 0.3,
      draw: () => {
        for (const [dx, dy, dz] of sp.dots) {
          const [x, y] = P(sp.x + dx, sp.y + dy, sp.z + dz);
          g.fillStyle = "rgba(120,130,150,.45)";
          g.beginPath();
          g.arc(x + 0.15, y + 0.2, 0.62, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = "#ffffff";
          g.beginPath();
          g.arc(x, y, 0.55, 0, Math.PI * 2);
          g.fill();
        }
      },
    });
  }
  items.sort((a, b) => a.d - b.d);
  for (const it of items) it.draw();
  return { x: bx, y: yAt(0.9), r: Math.max(R * 1.2, (by - yAt(1.6)) / 2) };
}

// a leaf from its foot to its tip: two halves, the lit one lighter, a pale midrib
function leaf(g, [x0, y0], [x1, y1], [dark, light]) {
  const dx = x1 - x0,
    dy = y1 - y0,
    len = Math.hypot(dx, dy) || 1,
    nx = -dy / len,
    ny = dx / len,
    w = len * 0.3;
  const mx = x0 + dx * 0.42,
    my = y0 + dy * 0.42;
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  gr.addColorStop(0, dark);
  gr.addColorStop(1, light);
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(x0, y0);
  g.quadraticCurveTo(mx + nx * w, my + ny * w, x1, y1);
  g.closePath();
  g.fill();
  g.fillStyle = dark;
  g.beginPath();
  g.moveTo(x0, y0);
  g.quadraticCurveTo(mx - nx * w, my - ny * w, x1, y1);
  g.closePath();
  g.fill();
  g.globalAlpha = 0.35;
  g.fillStyle = gr;
  g.fill();
  g.globalAlpha = 1;
  g.strokeStyle = "rgba(220,255,200,.45)";
  g.lineWidth = 0.3;
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x0 + dx * 0.9, y0 + dy * 0.9);
  g.stroke();
}

// one petal pointing up from the origin
function petal(g, len, wid) {
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(wid, -len * 0.22, wid * 0.95, -len * 0.92, 0, -len);
  g.bezierCurveTo(-wid * 0.95, -len * 0.92, -wid, -len * 0.22, 0, 0);
}
// a ring of petals, the ones at the back first so the front ones lie over them
function ring(g, n, len, wid, offset, fill, edge) {
  const angles = Array.from({ length: n }, (_, k) => offset + (k / n) * Math.PI * 2).sort(
    (a, b) => -Math.cos(a) + Math.cos(b),
  );
  for (const a of angles) {
    g.save();
    g.rotate(a);
    petal(g, len, wid);
    g.fillStyle = fill;
    g.fill();
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = 0.25;
      g.stroke();
    }
    g.restore();
  }
}
function flower(g, f, x, y, R, lean) {
  g.save();
  g.translate(x, y);
  g.rotate(lean);
  if (f.kind === "tulip") {
    // an upright cup: the back petal, the two side ones, the front one, and a shine
    const cup = g.createLinearGradient(-R * 0.5, -R, R * 0.5, 0);
    cup.addColorStop(0, f.light);
    cup.addColorStop(0.45, f.mid);
    cup.addColorStop(1, f.dark);
    g.fillStyle = f.dark;
    g.beginPath();
    g.ellipse(0, -R * 0.62, R * 0.42, R * 0.6, 0, 0, Math.PI * 2);
    g.fill();
    for (const s of [-1, 1]) {
      g.fillStyle = cup;
      g.beginPath();
      g.ellipse(s * R * 0.2, -R * 0.52, R * 0.32, R * 0.58, s * 0.32, 0, Math.PI * 2);
      g.fill();
    }
    g.beginPath();
    g.moveTo(-R * 0.4, -R * 0.55);
    g.quadraticCurveTo(-R * 0.46, R * 0.05, 0, R * 0.08);
    g.quadraticCurveTo(R * 0.46, R * 0.05, R * 0.4, -R * 0.55);
    g.quadraticCurveTo(R * 0.2, -R * 1.02, 0, -R * 0.8);
    g.quadraticCurveTo(-R * 0.2, -R * 1.02, -R * 0.4, -R * 0.55);
    g.fillStyle = cup;
    g.fill();
    g.strokeStyle = "rgba(60,0,0,.35)";
    g.lineWidth = 0.3;
    g.stroke();
    g.strokeStyle = "rgba(255,255,255,.55)";
    g.lineWidth = R * 0.1;
    g.beginPath();
    g.moveTo(-R * 0.22, -R * 0.55);
    g.quadraticCurveTo(-R * 0.26, -R * 0.15, -R * 0.08, -R * 0.02);
    g.stroke();
    g.restore();
    return;
  }
  // roses and daisies are seen a little from above: squashed rings
  g.scale(1, 0.68);
  if (f.kind === "daisy") {
    const pet = g.createRadialGradient(0, 0, R * 0.2, 0, 0, R);
    pet.addColorStop(0, f.dark);
    pet.addColorStop(0.35, f.mid);
    pet.addColorStop(1, f.light);
    ring(g, 18, R, R * 0.17, 0.1, pet, "rgba(120,125,150,.35)");
    ring(g, 12, R * 0.78, R * 0.15, 0.27, pet, "rgba(120,125,150,.3)");
    const eye = g.createRadialGradient(-R * 0.08, -R * 0.1, 0, 0, 0, R * 0.34);
    eye.addColorStop(0, "#fff3a0");
    eye.addColorStop(0.5, f.eye);
    eye.addColorStop(1, f.eyeDark);
    g.fillStyle = eye;
    g.beginPath();
    g.arc(0, 0, R * 0.34, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "rgba(120,50,0,.55)";
    for (let k = 0; k < 10; k++) {
      const a = k * 2.4,
        r = R * 0.22 * Math.sqrt((k + 0.5) / 10);
      g.beginPath();
      g.arc(Math.cos(a) * r, Math.sin(a) * r, R * 0.03, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
    return;
  }
  // a rose: three rings of rounded petals, darker inside, and a curled bud in the middle
  const outer = g.createRadialGradient(0, 0, R * 0.1, 0, 0, R);
  outer.addColorStop(0, f.dark);
  outer.addColorStop(0.55, f.mid);
  outer.addColorStop(1, f.light);
  ring(g, 8, R, R * 0.62, 0, outer, "rgba(80,0,20,.22)");
  const mid = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.75);
  mid.addColorStop(0, f.dark);
  mid.addColorStop(0.6, f.mid);
  mid.addColorStop(1, f.light);
  ring(g, 6, R * 0.74, R * 0.5, 0.4, mid, "rgba(80,0,20,.25)");
  ring(g, 5, R * 0.48, R * 0.36, 0.9, mid, "rgba(80,0,20,.3)");
  const bud = g.createRadialGradient(-R * 0.05, -R * 0.05, 0, 0, 0, R * 0.24);
  bud.addColorStop(0, f.mid);
  bud.addColorStop(1, f.dark);
  g.fillStyle = bud;
  g.beginPath();
  g.arc(0, 0, R * 0.24, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = f.light;
  g.globalAlpha = 0.7;
  g.lineWidth = R * 0.05;
  g.beginPath();
  g.arc(0, 0, R * 0.16, 0.3, 3.6);
  g.stroke();
  g.beginPath();
  g.arc(R * 0.03, R * 0.02, R * 0.08, 2.2, 5.6);
  g.stroke();
  g.globalAlpha = 1;
  g.restore();
}
