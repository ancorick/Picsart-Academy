// @ts-nocheck  (not typed yet: 12 places the type checker cannot follow. To take it on: remove this line, npm run types)
// Celestial Bot: a person's own avatar, drawn in code in the pictures' style of v1's robots (the big glossy helmet,
// the black face screen with cyan eyes, the white body with dark joints, the same height and pose set): white and
// gold, a floating golden halo over the head, small white angel wings at the shoulders, a gold star on the chest.
// Its poses are pictures like v1's (idle, walk1, walk2, typing, back, and away1/away2 for walking away from the
// camera, where v1's people take a plain robot's back), made once at load; the halo is a picture of its own, drawn
// over the head a little apart from it and floating up and down (haloAt: its centre in the poses' units).
// celestialPieces() -> { pieces: { "celestial-idle": { w, h, anchor, halo }, ..., "celestial-halo": {...} },
//   pictures: { name: canvas } }
const S = 2; // canvas pixels per unit (the pictures are drawn at twice v1's size)
const W = 200; // the poses' width; the figure is centred on x = 100
const STAND = 296,
  SEAT = 249; // their heights: standing (feet at 292), seated (at 246, 0.84 of standing as v1's)
export const HALO_Y = 22; // the halo's centre above the helmet (its top at 38)
const JOINT = "#262a31";

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w * S;
  c.height = h * S;
  const g = c.getContext("2d");
  g.scale(S, S);
  g.lineJoin = "round";
  g.lineCap = "round";
  return [c, g];
}
const ell = (g, x, y, rx, ry, a = 0) => {
  g.beginPath();
  g.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
};
function rrect(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}
// white gloss, lit from the upper left as v1's renders are
function gloss(g, cx, cy, r, shade = "#bcc5cf") {
  const gr = g.createRadialGradient(cx - r * 0.38, cy - r * 0.45, r * 0.04, cx, cy, r * 1.15);
  gr.addColorStop(0, "#ffffff");
  gr.addColorStop(0.42, "#f3f5f8");
  gr.addColorStop(0.8, "#d9dfe6");
  gr.addColorStop(1, shade);
  return gr;
}
function gold(g, x0, y0, x1, y1) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  gr.addColorStop(0, "#fff4c8");
  gr.addColorStop(0.35, "#f4cf5d");
  gr.addColorStop(0.72, "#d9a22c");
  gr.addColorStop(1, "#9a6812");
  return gr;
}
function dark(g, cx, cy, r) {
  const gr = g.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.05, cx, cy, r);
  gr.addColorStop(0, "#5a606b");
  gr.addColorStop(0.5, "#30353d");
  gr.addColorStop(1, "#16191e");
  return gr;
}
function star(g, x, y, r, inner = 0.45) {
  g.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5,
      q = k % 2 ? r * inner : r;
    k ? g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath();
}
// an arm or a leg: a white glossy tube (shaded across it), a dark joint ball at its bend
function limb(g, pts, w) {
  const xs = pts.map(p => p[0]),
    x0 = Math.min(...xs) - w / 2,
    x1 = Math.max(...xs) + w / 2;
  const gr = g.createLinearGradient(x0, 0, x1, 0);
  gr.addColorStop(0, "#c9d1da");
  gr.addColorStop(0.3, "#ffffff");
  gr.addColorStop(0.62, "#eef1f5");
  gr.addColorStop(1, "#aeb8c4");
  g.beginPath();
  g.moveTo(...pts[0]);
  for (const p of pts.slice(1)) g.lineTo(...p);
  g.lineWidth = w + 1.6;
  g.strokeStyle = "rgba(120,132,148,0.55)";
  g.stroke();
  g.lineWidth = w;
  g.strokeStyle = gr;
  g.stroke();
}
function joint(g, x, y, r) {
  ell(g, x, y, r, r);
  g.fillStyle = dark(g, x, y, r);
  g.fill();
}
function hand(g, x, y, r = 12) {
  ell(g, x, y, r, r * 1.05);
  g.fillStyle = gloss(g, x, y, r);
  g.fill();
  g.lineWidth = 1;
  g.strokeStyle = "rgba(120,132,148,0.5)";
  g.stroke();
  // the gold cuff at the wrist
  g.beginPath();
  g.ellipse(x, y - r * 0.55, r * 0.92, r * 0.36, 0, Math.PI * 1.05, Math.PI * 1.95);
  g.lineWidth = 2.6;
  g.strokeStyle = gold(g, x - r, y - r, x + r, y);
  g.stroke();
}
// a boot: white, a dark sole, a gold band at its top; from the front or, toes forward, as seen sitting
function boot(g, x, y, w = 30, h = 22) {
  rrect(g, x - w / 2, y - h, w, h, [w * 0.42, w * 0.42, 7, 7]);
  g.fillStyle = gloss(g, x, y - h / 2, w * 0.6);
  g.fill();
  g.lineWidth = 1;
  g.strokeStyle = "rgba(120,132,148,0.55)";
  g.stroke();
  rrect(g, x - w / 2 - 1, y - 5, w + 2, 5.5, 2.8);
  g.fillStyle = "#2a2f37";
  g.fill();
  g.beginPath();
  g.ellipse(x, y - h + 6, w * 0.4, 2.6, 0, Math.PI * 0.05, Math.PI * 0.95);
  g.lineWidth = 2.2;
  g.strokeStyle = gold(g, x - w / 2, 0, x + w / 2, 0);
  g.stroke();
}
// a small angel wing, its root at (0, 0) on the shoulder, reaching out to the left and up (mirrored for the right)
function wing(g, rx, ry, side, lift, size = 1) {
  g.save();
  g.translate(rx, ry);
  g.scale(side * size, size);
  g.rotate(-lift);
  g.beginPath();
  g.moveTo(2, 4);
  g.bezierCurveTo(-6, -22, -28, -46, -54, -44);
  g.quadraticCurveTo(-60, -36, -51, -30);
  g.quadraticCurveTo(-57, -20, -46, -16);
  g.quadraticCurveTo(-49, -5, -36, -3);
  g.quadraticCurveTo(-33, 8, -20, 7);
  g.quadraticCurveTo(-10, 15, 2, 4);
  const gr = g.createLinearGradient(0, 0, -50, -40);
  gr.addColorStop(0, "#ffffff");
  gr.addColorStop(0.55, "#f4f7fb");
  gr.addColorStop(1, "#dde6f0");
  g.fillStyle = gr;
  g.fill();
  g.lineWidth = 1.3;
  g.strokeStyle = "#b4c2d2";
  g.stroke();
  // the feathers' lines, and a faint gold along the leading edge
  g.lineWidth = 1;
  g.strokeStyle = "#c9d5e2";
  for (const [a, b, c, d] of [
    [-6, -6, -44, -29],
    [-6, 0, -36, -12],
    [-4, 4, -22, 2],
  ]) {
    g.beginPath();
    g.moveTo(a, b);
    g.quadraticCurveTo((a + c) / 2, (b + d) / 2 - 6, c, d);
    g.stroke();
  }
  g.beginPath();
  g.moveTo(0, -2);
  g.bezierCurveTo(-7, -23, -28, -43, -52, -42);
  g.lineWidth = 1.4;
  g.strokeStyle = "rgba(226,178,64,0.75)";
  g.stroke();
  ell(g, 0, 2, 4.2, 4.2);
  g.fillStyle = gold(g, -4, -2, 4, 6);
  g.fill();
  g.restore();
}

// ---- the parts of the figure (front or back), at the standing pose's place; seated poses move the legs only
function helmet(g, back) {
  ell(g, 100, 100, 72, 62);
  g.fillStyle = gloss(g, 100, 100, 72);
  g.fill();
  g.lineWidth = 1.2;
  g.strokeStyle = "rgba(120,132,148,0.5)";
  g.stroke();
  // the gold rim round its lower edge
  g.beginPath();
  g.ellipse(100, 100, 70.6, 60.6, 0, Math.PI * 0.12, Math.PI * 0.88);
  g.lineWidth = 2.6;
  g.strokeStyle = gold(g, 40, 120, 160, 165);
  g.stroke();
  // the ear caps, white with a gold disc
  for (const x of [30, 170]) {
    ell(g, x, 106, 11, 22);
    g.fillStyle = gloss(g, x, 106, 20);
    g.fill();
    g.lineWidth = 1;
    g.strokeStyle = "rgba(120,132,148,0.55)";
    g.stroke();
    ell(g, x, 106, 5.6, 12);
    g.fillStyle = gold(g, x - 5, 94, x + 5, 118);
    g.fill();
  }
  if (back) {
    // the back: plain, the light on its top
    ell(g, 82, 68, 26, 12, -0.4);
    g.fillStyle = "rgba(255,255,255,0.55)";
    g.fill();
    return;
  }
  // the gold star on the forehead
  g.save();
  g.shadowColor = "rgba(255,214,102,0.9)";
  g.shadowBlur = 6;
  star(g, 100, 56, 6);
  g.fillStyle = gold(g, 94, 50, 106, 62);
  g.fill();
  g.restore();
  // the face screen, black, a thin gold frame, a glare
  rrect(g, 49, 72, 102, 66, 32);
  const v = g.createLinearGradient(0, 72, 0, 138);
  v.addColorStop(0, "#22262e");
  v.addColorStop(0.5, "#0b0d12");
  v.addColorStop(1, "#040507");
  g.fillStyle = v;
  g.fill();
  g.lineWidth = 2.2;
  g.strokeStyle = gold(g, 49, 72, 151, 138);
  g.stroke();
  g.save();
  rrect(g, 49, 72, 102, 66, 32);
  g.clip();
  ell(g, 80, 78, 36, 9, -0.12);
  g.fillStyle = "rgba(255,255,255,0.13)";
  g.fill();
  g.restore();
  // the eyes, glowing cyan, and a small smile
  g.save();
  g.shadowColor = "#2fe4ff";
  g.shadowBlur = 14;
  for (const x of [79, 121]) {
    ell(g, x, 104, 11.5, 13.5);
    g.fillStyle = "#79f6ff";
    g.fill();
  }
  g.beginPath();
  g.arc(100, 115, 8, Math.PI * 0.22, Math.PI * 0.78);
  g.lineWidth = 2.2;
  g.strokeStyle = "#5eeefc";
  g.stroke();
  g.restore();
  for (const x of [79, 121]) {
    ell(g, x - 4, 98.5, 3.2, 3.6);
    g.fillStyle = "rgba(255,255,255,0.85)";
    g.fill();
  }
  // a faint golden blush under the eyes
  for (const x of [64, 136]) {
    ell(g, x, 122, 6, 2.6);
    g.fillStyle = "rgba(255,196,92,0.28)";
    g.fill();
  }
}
function torso(g, back) {
  rrect(g, 72, 216, 56, 20, 9);
  g.fillStyle = dark(g, 100, 224, 30);
  g.fill(); // the hips, dark
  rrect(g, 88, 156, 24, 10, 4);
  g.fillStyle = JOINT;
  g.fill(); // the neck
  rrect(g, 60, 160, 80, 66, 24);
  g.fillStyle = gloss(g, 100, 186, 56);
  g.fill();
  g.lineWidth = 1.2;
  g.strokeStyle = "rgba(120,132,148,0.5)";
  g.stroke();
  g.save();
  rrect(g, 60, 160, 80, 66, 24);
  g.clip();
  g.fillStyle = gold(g, 60, 210, 140, 218);
  g.fillRect(56, 212, 88, 5); // the gold belt
  if (!back) {
    g.shadowColor = "rgba(255,206,84,0.95)";
    g.shadowBlur = 9;
    star(g, 100, 190, 10.5);
    g.fillStyle = gold(g, 90, 180, 110, 200);
    g.fill(); // the star on the chest
  } else {
    g.lineWidth = 1.4;
    g.strokeStyle = "#cdd4dd"; // a panel on the back
    rrect(g, 84, 176, 32, 28, 8);
    g.stroke();
  }
  g.restore();
  ell(g, 100, 163, 30, 7);
  g.fillStyle = gold(g, 70, 157, 130, 170);
  g.fill(); // the gold collar
  ell(g, 100, 162, 22, 3.6);
  g.fillStyle = "rgba(255,250,225,0.55)";
  g.fill();
}
// an arm: shoulder, elbow, hand (the left one; the right is given its own points)
function arm(g, s, e, h) {
  limb(g, [s, e], 19);
  limb(g, [e, h], 18);
  joint(g, ...e, 7.5);
  joint(g, ...s, 10.5);
  hand(g, ...h);
}
function legs(g, L, R) {
  for (const [hip, knee, foot, lifted] of [L, R]) {
    limb(g, [hip, knee], 23);
    limb(g, [knee, [foot[0], foot[1] - 18]], 22);
    joint(g, ...knee, 8.5);
    boot(g, foot[0], foot[1], 38, lifted ? 26 : 30);
  }
}

// ---- the poses
const WING_ROOT = 182;
function standing(g, { back = false, step = 0, flap = 0 }) {
  // step: -1, 0, 1 (which leg is lifted, which arm swings forward)
  const lift = s => (step === s ? 7 : 0);
  const legL = [
    [86, 228],
    [85 - (step === -1 ? 2 : 0), 252 - lift(-1)],
    [84 - (step === -1 ? 2 : 0), 292 - lift(-1)],
    step === -1,
  ];
  const legR = [
    [114, 228],
    [115 + (step === 1 ? 2 : 0), 252 - lift(1)],
    [116 + (step === 1 ? 2 : 0), 292 - lift(1)],
    step === 1,
  ];
  const armL =
    step === 0
      ? [
          [60, 174],
          [51, 200],
          [52, 226],
        ]
      : step === 1
        ? [
            [60, 174],
            [54, 201],
            [62, 226],
          ]
        : [
            [60, 174],
            [49, 197],
            [45, 219],
          ];
  const armR =
    step === 0
      ? [
          [140, 174],
          [149, 200],
          [148, 226],
        ]
      : step === -1
        ? [
            [140, 174],
            [146, 201],
            [138, 226],
          ]
        : [
            [140, 174],
            [151, 197],
            [155, 219],
          ];
  if (!back) {
    wing(g, 74, WING_ROOT - 4, 1, 0.3 + flap, 1.12);
    wing(g, 126, WING_ROOT - 4, -1, 0.3 + flap, 1.12);
    legs(g, legL, legR);
    torso(g, false);
    arm(g, ...armL);
    arm(g, ...armR);
    helmet(g, false);
  } else {
    legs(g, legL, legR);
    arm(g, ...armL);
    arm(g, ...armR);
    torso(g, true);
    helmet(g, true);
    wing(g, 93, WING_ROOT, 1, flap - 0.05, 1.12);
    wing(g, 107, WING_ROOT, -1, flap - 0.05, 1.12);
  }
}
function seated(g, { back = false }) {
  if (!back) {
    wing(g, 74, WING_ROOT - 4, 1, 0.34, 1.12);
    wing(g, 126, WING_ROOT - 4, -1, 0.34, 1.12);
    torso(g, false);
    // the legs come toward the camera: the thighs short, the knees round, the boots below them, toes forward
    for (const x of [85, 115]) {
      limb(
        g,
        [
          [x, 226],
          [x, 236],
        ],
        24,
      );
      boot(g, x, 246, 36, 16);
      ell(g, x, 233, 14, 11);
      g.fillStyle = gloss(g, x, 233, 14);
      g.fill();
      g.lineWidth = 1;
      g.strokeStyle = "rgba(120,132,148,0.55)";
      g.stroke();
    }
    // the hands forward, at the keyboard in front of the body
    arm(g, [60, 174], [53, 201], [80, 216]);
    arm(g, [140, 174], [147, 201], [120, 216]);
    helmet(g, false);
  } else {
    // from behind, sitting: the legs under, the hands forward out of sight
    rrect(g, 66, 222, 68, 22, 11);
    g.fillStyle = gloss(g, 100, 230, 38);
    g.fill();
    g.lineWidth = 1;
    g.strokeStyle = "rgba(120,132,148,0.55)";
    g.stroke();
    for (const x of [72, 128]) {
      rrect(g, x - 18, 238, 36, 8, 3);
      g.fillStyle = "#2a2f37";
      g.fill();
    }
    limb(
      g,
      [
        [60, 174],
        [52, 200],
        [62, 216],
      ],
      19,
    );
    limb(
      g,
      [
        [140, 174],
        [148, 200],
        [138, 216],
      ],
      19,
    );
    joint(g, 52, 200, 7.5);
    joint(g, 148, 200, 7.5);
    joint(g, 60, 174, 10.5);
    joint(g, 140, 174, 10.5);
    torso(g, true);
    helmet(g, true);
    wing(g, 93, WING_ROOT, 1, -0.02, 1.12);
    wing(g, 107, WING_ROOT, -1, -0.02, 1.12);
  }
}
function halo() {
  const [c, g] = canvas(96, 40);
  g.save();
  g.shadowColor = "rgba(255,212,96,0.95)";
  g.shadowBlur = 10;
  ell(g, 48, 20, 33, 9.5);
  g.lineWidth = 5.2;
  g.strokeStyle = gold(g, 15, 10, 81, 30);
  g.stroke();
  g.restore();
  // its shine: lighter along the top
  g.beginPath();
  g.ellipse(48, 20, 33, 9.5, 0, Math.PI * 1.12, Math.PI * 1.7);
  g.lineWidth = 1.6;
  g.strokeStyle = "rgba(255,250,222,0.9)";
  g.stroke();
  return c;
}

let made = null;
export function celestialPieces() {
  if (made) return made;
  const pieces = {},
    pictures = {};
  const pose = (name, h, draw) => {
    const [c, g] = canvas(W, h);
    draw(g);
    pieces[`celestial-${name}`] = { w: W, h, anchor: [100, h - 4], halo: [100, HALO_Y] };
    pictures[`celestial-${name}`] = c;
  };
  pose("idle", STAND, g => standing(g, {}));
  pose("walk1", STAND, g => standing(g, { step: -1, flap: 0.1 }));
  pose("walk2", STAND, g => standing(g, { step: 1, flap: -0.04 }));
  pose("away1", STAND, g => standing(g, { back: true, step: -1, flap: 0.08 }));
  pose("away2", STAND, g => standing(g, { back: true, step: 1, flap: -0.04 }));
  pose("typing", SEAT, g => seated(g, {}));
  pose("back", SEAT, g => seated(g, { back: true }));
  pieces["celestial-halo"] = { w: 96, h: 40, anchor: [48, 20] };
  pictures["celestial-halo"] = halo();
  return (made = { pieces, pictures });
}
