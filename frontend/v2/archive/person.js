// The office's little robot people, drawn entirely in code (no pictures), after v1's pictures of them: a big round white
// head with a dark glossy visor and two glowing cyan eyes, round ear pods, an antenna with a ball; a small white body,
// black joints, white arms and mitten hands, short legs and boots; a knitted scarf in the room's colour and a white
// badge; each with their own things (a cap, a beret, a safari hat, headphones, glasses, a monocle, a green visor, a
// black hoodie, a graduation cap, a suit and tie for the teacher, a bow tie, a lanyard, a camera).
//
// The figure is real 3D, in units of its height: every part has its place by the way the person looks, so it turns
// with them and with the camera (the visor and the eyes only on the side that looks at you, the ear pods round the
// sides). Parts are ellipsoids (shown as shaded ellipses), round-ended limbs and flat discs, drawn from back to front.
// It walks (legs and arms swinging, a bob), stands and sits (at a table, typing).
//
// A figure is drawn into its own little picture once per look, pose, frame of the pose, way it looks (32 ways) and zoom
// step, and kept: a frame only copies the pictures (a few hundred people on a floor).

const TAU = Math.PI * 2,
  BETA = 0.16;

// what each of v1's characters has on (by its picture's name)
const LOOKS = {
  scout: { hat: "cap" },
  poster: { hat: "beret", camera: true },
  checker: { glasses: true },
  joiner: { lanyard: true },
  reels: { hat: "beret", camera: true },
  researcher: { hat: "safari" },
  marketer: {},
  likes: { phones: true },
  mentions: { phones: true },
  qa: {},
  developer: {},
  finance: { hat: "visor" },
  critic: {},
  "lead-dev": { hoodie: true },
  learner: { hat: "grad" },
  "friday-review": { monocle: true },
  "rule-reviewer": { bowtie: true },
  commenter: { phones: true },
  analyst: {},
  ceo: { suit: true },
};
export const lookOf = (sprite, scarf) => ({
  key: `${sprite}|${scarf}`,
  scarf: scarf || "#9aa3ad",
  ...(LOOKS[sprite] || {}),
});

// colours
const WHITE = ["#ffffff", "#eef1f5", "#aab2bf"],
  JOINT = ["#4a4f59", "#24272e", "#0c0d10"],
  GREY = ["#e9ecf1", "#c8ced8", "#8b94a3"];
const DARK = ["#5a606b", "#33373f", "#15171b"],
  SUIT = ["#5b616c", "#3a3f48", "#1c1f25"],
  HOOD = ["#3c3f46", "#212328", "#0b0c0e"];

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16),
    r = n >> 16,
    g = (n >> 8) & 255,
    b = n & 255;
  const f = v => Math.max(0, Math.min(255, Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k))));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
const tones = hex => [shade(hex, 0.35), hex, shade(hex, -0.45)];

// The pose: the parts' places in the figure's own frame (a: forward, b: to its right, z: up; units of its height).
function pose(kind, frame, look) {
  const P = { dz: 0, hip: 0.235, legs: [], arms: [], bob: 0 };
  const side = [-1, 1];
  if (kind === "walk") {
    const ph = (frame / 8) * TAU,
      s = Math.sin(ph);
    P.bob = 0.012 * Math.abs(Math.cos(ph));
    P.legs = side.map(sd => {
      const sw = sd * s,
        foot = [0.075 * sw, 0.06 * sd, 0.035 + 0.035 * Math.max(0, sd * Math.cos(ph))];
      return {
        hip: [0, 0.058 * sd, 0.235],
        knee: [0.04 * sw + 0.015, 0.062 * sd, 0.135 + 0.02 * Math.max(0, sd * Math.cos(ph))],
        foot,
      };
    });
    P.arms = side.map(sd => {
      const sw = -sd * s;
      return {
        sh: [0, 0.135 * sd, 0.43],
        el: [0.035 * sw, 0.16 * sd, 0.34],
        hand: [0.075 * sw + 0.01, 0.155 * sd, 0.255],
      };
    });
  } else if (kind === "sit") {
    P.dz = -0.03;
    P.hip = 0.205;
    const tap = frame % 2 ? 0.008 : -0.008;
    P.legs = side.map(sd => ({
      hip: [-0.01, 0.06 * sd, 0.205],
      knee: [0.15, 0.065 * sd, 0.205],
      foot: [0.17, 0.065 * sd, 0.035],
    }));
    P.arms = side.map((sd, k) => ({
      sh: [0, 0.135 * sd, 0.4],
      el: [0.09, 0.165 * sd, 0.325],
      hand: [0.2, 0.11 * sd, 0.34 + (k ? tap : -tap)],
    }));
  } else {
    P.legs = side.map(sd => ({
      hip: [0, 0.058 * sd, 0.235],
      knee: [0.012, 0.062 * sd, 0.135],
      foot: [0.012, 0.062 * sd, 0.035],
    }));
    P.arms = side.map(sd => ({
      sh: [0, 0.135 * sd, 0.43],
      el: [0.01, 0.165 * sd, 0.34],
      hand: [0.03, 0.158 * sd, 0.255],
    }));
  }
  return P;
}

// Draws the figure on g with its feet at (0, 0): F the way it looks on the floor after the camera's turn (u, v; unit),
// kx / kz camera pixels per unit of height across the floor and up. Returns nothing; parts are sorted by depth.
export function drawFigure(g, look, kind, frame, F, kx, kz) {
  const [fu, fv] = F,
    ru = -fv,
    rv = fu; // its right, on the floor
  const P = pose(kind, frame, look),
    dz = P.dz + P.bob;
  // a point of the figure's frame on the screen, and its depth (bigger: nearer the camera)
  // (the figure is seen from lower down than the room, nearly from the front as in v1's pictures: its depth on the
  // floor moves it only a little down the screen, BETA instead of the room's 1/2)
  const at = ([a, b, z]) => {
    const u = a * fu + b * ru,
      v = a * fv + b * rv;
    return [(u - v) * kx, (u + v) * kx * BETA - z * kz, u + v];
  };
  const dir = ([a, b, z]) => {
    const u = a * fu + b * ru,
      v = a * fv + b * rv;
    return [(u - v) * kx, (u + v) * kx * BETA - z * kz];
  };
  const toward = ([a, b]) => a * fu + b * ru + (a * fv + b * rv); // > 0: that side faces the camera
  const parts = [];
  const lift = p => [p[0], p[1], p[2] + dz];

  // an ellipsoid: centre, its three half axes (along a, b, z), its three tones; drawn as the outline of its shadow
  const ell = (c, ax, col, bias = 0, extra) =>
    parts.push({ kind: "ell", c: lift(c), ax, col, d: at(lift(c))[2] + bias, ...extra });
  // a limb: two points, a radius
  const limb = (p0, p1, r, col, bias = 0) => {
    const m = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2];
    parts.push({ kind: "limb", p0: lift(p0), p1: lift(p1), r, col, d: at(lift(m))[2] + bias });
  };
  // a flat disc facing n (a, b): centre, half axes along its width (b-ish) and up
  const disc = (c, w, h, n, col, bias = 0, extra) =>
    parts.push({ kind: "disc", c: lift(c), w, h, n, col, d: at(lift(c))[2] + bias, ...extra });
  const custom = (c, draw, bias = 0, front = false) =>
    parts.push({ kind: "custom", c: lift(c), draw, front, d: at(lift(c))[2] + bias });

  const suit = look.suit,
    hoodie = look.hoodie,
    body = suit ? SUIT : hoodie ? HOOD : WHITE,
    sleeve = suit ? SUIT : hoodie ? HOOD : WHITE;
  const H = [0, 0, 0.7],
    HA = [0.18, 0.195, 0.245]; // the head's centre and half axes

  // legs and boots
  for (const L of P.legs) {
    limb(L.hip, L.knee, 0.052, WHITE);
    ell(L.knee, [0.05, 0.05, 0.022], JOINT, 0.001);
    limb(L.knee, [L.foot[0], L.foot[1], L.foot[2] + 0.03], 0.05, WHITE);
    ell([L.foot[0] + 0.025, L.foot[1], L.foot[2] + 0.004], [0.08, 0.058, 0.04], WHITE, 0.002);
  }
  // the body, the neck
  ell([0, 0, 0.36 + (P.hip - 0.235)], [0.115, 0.13, 0.14], body);
  ell([0, 0, 0.235 + (P.hip - 0.235)], [0.09, 0.105, 0.035], JOINT, -0.001); // the hips' black band
  ell([0, 0, 0.47], [0.07, 0.075, 0.03], JOINT, -0.004);
  // on the chest (only seen from the front): the badge, the suit's shirt and tie, the bow tie, the lanyard, the camera
  const chest = [0.108, 0, 0.385];
  if (suit) {
    disc([0.112, 0, 0.42], 0.045, 0.055, [1, 0], ["#ffffff", "#f3f4f6", "#c9ced6"], 0.004, { tri: true });
    disc([0.118, 0, 0.395], 0.014, 0.05, [1, 0], ["#e0475b", "#c0283d", "#7e1424"], 0.006);
  } else if (!hoodie)
    disc([0.112, -0.035, 0.37], 0.03, 0.026, [1, 0], ["#ffffff", "#f6f7f9", "#cfd4dc"], 0.004, { sq: true });
  if (hoodie)
    disc([0.112, 0.02, 0.37], 0.028, 0.02, [1, 0], ["#2f3a32", "#18211b", "#0a0f0c"], 0.004, { sq: true, glyph: true });
  if (look.bowtie)
    disc([0.118, 0, 0.452], 0.04, 0.016, [1, 0], ["#3a3d44", "#1b1d22", "#000000"], 0.006, { bow: true });
  if (look.lanyard)
    custom(
      chest,
      (g2, S) => {
        const a = S([0.1, -0.06, 0.47]),
          b = S([0.118, 0, 0.39]),
          c = S([0.1, 0.06, 0.47]);
        g2.strokeStyle = "#d32f2f";
        g2.lineWidth = 0.012 * kz;
        g2.lineCap = "round";
        g2.beginPath();
        g2.moveTo(a[0], a[1]);
        g2.lineTo(b[0], b[1]);
        g2.lineTo(c[0], c[1]);
        g2.stroke();
      },
      0.003,
      true,
    );
  if (look.camera) ell([0.12, 0.03, 0.34], [0.03, 0.045, 0.03], DARK, 0.006, { lens: true });
  // the arms: upper arm, elbow, forearm, wrist, the mitten hand
  for (const A of P.arms) {
    limb(A.sh, A.el, 0.036, sleeve);
    ell(A.el, [0.036, 0.036, 0.034], JOINT, 0.001);
    limb(A.el, A.hand, 0.034, sleeve);
    ell(A.hand, [0.05, 0.046, 0.054], WHITE, 0.002);
  }
  // the scarf: a thick knitted ring round the neck, its end hanging down at the back on one side
  {
    const col = tones(look.scarf);
    // (in two halves: the back one before the head, the front one, round under the chin, after it)
    const collar = front => (g2, S) => {
      // a thick knitted collar round the neck: its shadowed underside, its face, the ribs of the knit across it
      const c = S([0, 0, 0.45]),
        e1 = S([0.15, 0, 0.45]),
        e2 = S([0, 0.165, 0.45]);
      const ex = [e1[0] - c[0], e1[1] - c[1]],
        ey = [e2[0] - c[0], e2[1] - c[1]];
      const [rx, ry, ang] = eig(
        ex[0] * ex[0] + ey[0] * ey[0],
        ex[0] * ex[1] + ey[0] * ey[1],
        ex[1] * ex[1] + ey[1] * ey[1],
      );
      const h = 0.065 * kz,
        top = c[1] - h * 0.3,
        low = c[1] + h * 0.4;
      const gr = g2.createLinearGradient(c[0], top - ry, c[0], low + ry);
      gr.addColorStop(0, col[0]);
      gr.addColorStop(0.45, col[1]);
      gr.addColorStop(1, col[2]);
      if (!front) {
        g2.fillStyle = col[2];
        g2.beginPath();
        g2.ellipse(c[0], low + h * 0.12, rx, ry, ang, 0, TAU);
        g2.fill();
        g2.fillStyle = gr;
        g2.beginPath();
        g2.ellipse(c[0], top, rx, ry, ang, Math.PI, TAU);
        g2.ellipse(c[0], low, rx, ry, ang, 0, Math.PI);
        g2.closePath();
        g2.fill();
        return;
      }
      g2.fillStyle = gr;
      g2.beginPath();
      g2.ellipse(c[0], top, rx, ry, ang, 0, Math.PI);
      g2.ellipse(c[0], low, rx, ry, ang, Math.PI, 0, true);
      g2.closePath();
      g2.fill();
      g2.strokeStyle = col[2];
      g2.lineWidth = 0.006 * kz;
      g2.globalAlpha = 0.45;
      for (let k = 1; k < 14; k++) {
        const t = Math.PI * (k / 14),
          x = c[0] + rx * Math.cos(t),
          dy = ry * Math.sin(t);
        g2.beginPath();
        g2.moveTo(x, top + dy);
        g2.lineTo(x, low + dy);
        g2.stroke();
      }
      g2.globalAlpha = 1;
    };
    custom([0, 0, 0.45], collar(false), -0.002); // (before the head: the head sits in it)
    custom([0, 0, 0.45], collar(true), 0.02);
    limb([-0.06, 0.1, 0.45], [-0.075, 0.135, 0.31], 0.032, col, -0.01);
  }
  // the head: the hood behind it, the ear pods (or the headphones' cups), the head, the visor and eyes on the front
  if (hoodie) ell([-0.03, 0, 0.69], [0.19, 0.205, 0.235], HOOD, -0.02);
  for (const sd of [-1, 1]) {
    const c = [0, sd * (HA[1] + 0.012), 0.7];
    if (look.phones) {
      ell([0, sd * (HA[1] + 0.022), 0.7], [0.07, 0.035, 0.078], DARK, 0, { pod: sd });
    } else ell(c, [0.062, 0.03, 0.066], GREY, 0, { pod: sd });
  }
  ell(H, HA, WHITE);
  if (look.phones)
    custom(
      [0, 0, 0.92],
      (g2, S) => {
        // the band over the head, from one cup to the other
        g2.strokeStyle = "#2b2f36";
        g2.lineWidth = 0.028 * kz;
        g2.lineCap = "round";
        g2.beginPath();
        for (let k = 0; k <= 16; k++) {
          const t = (k / 16) * Math.PI,
            p = S([-0.01, -Math.cos(t) * (HA[1] + 0.02), 0.7 + Math.sin(t) * (HA[2] + 0.012)]);
          k ? g2.lineTo(p[0], p[1]) : g2.moveTo(p[0], p[1]);
        }
        g2.stroke();
      },
      0.05,
    );
  // The visor and the eyes lie on the head's surface and go round it (a point of it: across theta, up phi from the
  // front): from the side the far eye narrows towards the edge as on a real round head, none stands off it. Only what
  // of them is on the head's side towards the camera is drawn: theta within a quarter turn of where the camera is.
  const VA = (fu + fv) / Math.SQRT2,
    VB = (ru + rv) / Math.SQRT2,
    TC = Math.atan2(VB, VA);
  const onHead = (th, ph) => [
    HA[0] * Math.cos(ph) * Math.cos(th),
    HA[1] * Math.cos(ph) * Math.sin(th),
    H[2] + HA[2] * Math.sin(ph),
  ];
  const seenFrom = th => Math.cos(th - TC); // > 0: that side of the head looks at the camera
  // an outline in (theta, phi) round (t0, p0), half sizes A, B, rounded like a pill (q < 1) or an ellipse (q = 1),
  // cut where the head turns away
  const patch = (S, t0, p0, A, B, q) => {
    const lo = TC - Math.PI / 2 + 0.06,
      hi = TC + Math.PI / 2 - 0.06,
      pts = [];
    for (let k = 0; k < 48; k++) {
      const t = (k / 48) * TAU,
        c = Math.cos(t),
        s2 = Math.sin(t);
      let th = t0 + A * Math.sign(c) * Math.abs(c) ** q,
        ph = p0 + B * Math.sign(s2) * Math.abs(s2) ** q;
      th = Math.max(lo, Math.min(hi, th));
      pts.push(S(onHead(th, ph)));
    }
    return pts;
  };
  const path = (g2, pts) => {
    g2.beginPath();
    g2.moveTo(pts[0][0], pts[0][1]);
    for (const p of pts.slice(1)) g2.lineTo(p[0], p[1]);
    g2.closePath();
  };
  const EYE = [0.37, -0.03],
    EYE_R = [0.17, 0.27]; // the eyes: across theta, up phi; their half sizes
  if (seenFrom(0) > -0.5)
    custom(
      [HA[0], 0, H[2]],
      (g2, S) => {
        // the visor: black glass, lighter at the top, a soft gloss over its upper part
        const v = patch(S, 0, -0.04, 1.0, 0.5, 0.42),
          top = S(onHead(0, 0.46)),
          bot = S(onHead(0, -0.54));
        const gr = g2.createLinearGradient(top[0], top[1], bot[0], bot[1]);
        gr.addColorStop(0, "#343b4b");
        gr.addColorStop(0.45, "#11151d");
        gr.addColorStop(1, "#04060a");
        g2.fillStyle = gr;
        path(g2, v);
        g2.fill();
        g2.fillStyle = "rgba(255,255,255,.13)";
        path(g2, patch(S, -0.14, 0.3, 0.64, 0.12, 0.7));
        g2.fill();
        // the eyes: big round cyan lights with a glow round them and a white spark
        for (const sd of [-1, 1]) {
          const te = sd * EYE[0];
          if (seenFrom(te) < 0.12) continue;
          g2.fillStyle = "rgba(70,225,255,.28)";
          path(g2, patch(S, te, EYE[1], EYE_R[0] * 1.45, EYE_R[1] * 1.4, 1));
          g2.fill();
          const c = S(onHead(te, EYE[1])),
            e = S(onHead(te, EYE[1] + EYE_R[1]));
          const r = Math.hypot(e[0] - c[0], e[1] - c[1]);
          const eg = g2.createRadialGradient(c[0], c[1], r * 0.05, c[0], c[1], r * 1.05);
          eg.addColorStop(0, "#f2ffff");
          eg.addColorStop(0.35, "#7ff1ff");
          eg.addColorStop(0.8, "#22c8f0");
          eg.addColorStop(1, "#0b8fc4");
          g2.fillStyle = eg;
          path(g2, patch(S, te, EYE[1], EYE_R[0], EYE_R[1], 1));
          g2.fill();
          if (seenFrom(te - 0.05) > 0.3) {
            g2.fillStyle = "rgba(255,255,255,.95)";
            path(g2, patch(S, te - 0.06, EYE[1] + 0.1, 0.05, 0.065, 1));
            g2.fill();
          }
        }
        if (look.glasses || look.monocle) {
          g2.strokeStyle = "#d9a520";
          g2.lineWidth = 0.011 * kz;
          for (const sd of look.glasses ? [-1, 1] : [1]) {
            const te = sd * EYE[0];
            if (seenFrom(te) < 0.12) continue;
            path(g2, patch(S, te, EYE[1], EYE_R[0] * 1.55, EYE_R[1] * 1.45, 1));
            g2.stroke();
          }
          if (look.glasses && seenFrom(0) > 0.15) {
            const a = S(onHead(-0.14, 0.06)),
              b = S(onHead(0.14, 0.06));
            g2.beginPath();
            g2.moveTo(a[0], a[1]);
            g2.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.01 * kz, b[0], b[1]);
            g2.stroke();
          }
          if (look.monocle && seenFrom(EYE[0]) > 0.12) {
            const p = S(onHead(EYE[0] + 0.12, -0.2)),
              q = S([0.1, 0.13, 0.5]);
            g2.lineWidth = 0.005 * kz;
            g2.beginPath();
            g2.moveTo(p[0], p[1]);
            g2.quadraticCurveTo(p[0] + 0.04 * kz, q[1], q[0], q[1]);
            g2.stroke();
          }
        }
      },
      0.12,
    );
  // the antenna and its ball
  limb([0, 0, 0.9], [0, 0, 0.965], 0.007, JOINT, 0.01);
  ell([0, 0, 0.975], [0.02, 0.02, 0.018], WHITE, 0.011);
  // hats
  const hat = look.hat;
  if (hat === "cap" || hat === "visor") {
    const col = hat === "cap" ? GREY : tones("#2fb34a");
    if (hat === "cap") ell([-0.005, 0, 0.84], [0.17, 0.185, 0.09], col, 0.03);
    else
      custom(
        [0, 0, 0.82],
        (g2, S) => {
          band(g2, S, 0.8, col[1], 0.03);
        },
        0.03,
      );
    ell([0.17, 0, 0.82], [0.11, 0.15, 0.012], hat === "cap" ? ["#f1f3f6", "#d5dae2", "#9aa2ae"] : col, 0.2);
  } else if (hat === "beret") {
    ell([-0.02, 0.03, 0.9], [0.2, 0.215, 0.075], tones("#d32f2f"), 0.03);
    ell([-0.01, 0.02, 0.975], [0.014, 0.014, 0.014], tones("#a31d1d"), 0.035);
  } else if (hat === "safari") {
    ell([0, 0, 0.83], [0.27, 0.28, 0.016], tones("#c8a56a"), 0.02);
    ell([0, 0, 0.87], [0.155, 0.17, 0.08], tones("#d2b07a"), 0.03);
  } else if (hat === "grad") {
    ell([0, 0, 0.87], [0.16, 0.17, 0.06], tones("#26282d"), 0.03);
    custom(
      [0, 0, 0.93],
      (g2, S) => {
        const q = [S([0.2, -0.2, 0.93]), S([0.2, 0.2, 0.93]), S([-0.2, 0.2, 0.93]), S([-0.2, -0.2, 0.93])];
        g2.fillStyle = "#1c1d21";
        g2.beginPath();
        g2.moveTo(q[0][0], q[0][1]);
        for (const p of q.slice(1)) g2.lineTo(p[0], p[1]);
        g2.closePath();
        g2.fill();
        g2.strokeStyle = "#3a3c42";
        g2.lineWidth = 0.006 * kz;
        g2.stroke();
        const t0 = S([0, 0, 0.935]),
          t1 = S([0.18, 0.18, 0.93]),
          t2 = S([0.19, 0.19, 0.83]);
        g2.strokeStyle = "#e5b532";
        g2.lineWidth = 0.008 * kz;
        g2.beginPath();
        g2.moveTo(t0[0], t0[1]);
        g2.lineTo(t1[0], t1[1]);
        g2.lineTo(t2[0], t2[1]);
        g2.stroke();
        g2.fillStyle = "#e5b532";
        g2.beginPath();
        g2.ellipse(t2[0], t2[1] + 0.02 * kz, 0.012 * kz, 0.03 * kz, 0, 0, TAU);
        g2.fill();
      },
      0.06,
    );
  }

  parts.sort((p, q) => p.d - q.d);
  const S = p => dir(lift(p));
  for (const p of parts) drawPart(g, p, S, dir, toward, kx, kz);

  // a band round the head at height z (the green visor's)
  function band(g2, S, z, colr, w) {
    g2.strokeStyle = colr;
    g2.lineWidth = w * kz;
    g2.beginPath();
    for (let k = 0; k <= 24; k++) {
      const t = (k / 24) * TAU,
        p = S([Math.cos(t) * HA[0] * 0.9, Math.sin(t) * HA[1] * 0.92, z]);
      k ? g2.lineTo(p[0], p[1]) : g2.moveTo(p[0], p[1]);
    }
    g2.stroke();
  }
}

// the half axes of the ellipse with the 2 x 2 matrix [[a, b], [b, d]] (its square), and its angle
function eig(a, b, d) {
  const m = (a + d) / 2,
    q = Math.sqrt(((a - d) / 2) ** 2 + b * b);
  return [Math.sqrt(Math.max(1e-9, m + q)), Math.sqrt(Math.max(1e-9, m - q)), 0.5 * Math.atan2(2 * b, a - d)];
}

function drawPart(g, p, S, dir, toward, kx, kz) {
  if (p.kind === "custom") {
    if (p.front && toward([1, 0]) <= 0.02) return; // on the front only: not from behind
    p.draw(g, S);
    return;
  }
  if (p.kind === "ell") {
    const c = S(p.c),
      axes = [dir([p.ax[0], 0, 0]), dir([0, p.ax[1], 0]), dir([0, 0, p.ax[2]])];
    let a = 0,
      b = 0,
      d = 0;
    for (const [x, y] of axes) {
      a += x * x;
      b += x * y;
      d += y * y;
    }
    const [rx, ry, ang] = eig(a, b, d),
      R = Math.max(rx, ry);
    const gr = g.createRadialGradient(
      c[0] - 0.32 * R,
      c[1] - 0.38 * R,
      R * 0.05,
      c[0] - 0.1 * R,
      c[1] - 0.1 * R,
      R * 1.25,
    );
    gr.addColorStop(0, p.col[0]);
    gr.addColorStop(0.5, p.col[1]);
    gr.addColorStop(1, p.col[2]);
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(c[0], c[1], rx, ry, ang, 0, TAU);
    g.fill();
    // the ear pod's (and the headphone cup's) face, when it looks this way
    if (p.pod && toward([0, p.pod]) > 0.05) {
      const f = S([p.c[0], p.c[1] + p.pod * p.ax[1] * 0.9, p.c[2]]);
      const ax1 = dir([p.ax[0] * 0.62, 0, 0]),
        ax2 = dir([0, 0, p.ax[2] * 0.62]);
      const [qx, qy, qa] = eig(ax1[0] ** 2 + ax2[0] ** 2, ax1[0] * ax1[1] + ax2[0] * ax2[1], ax1[1] ** 2 + ax2[1] ** 2);
      g.fillStyle = "rgba(120,128,140,.45)";
      g.beginPath();
      g.ellipse(f[0], f[1], qx, qy, qa, 0, TAU);
      g.fill();
    }
    if (p.lens && toward([1, 0]) > 0.1) {
      const f = S([p.c[0] + p.ax[0], p.c[1], p.c[2]]);
      g.fillStyle = "#6d7686";
      g.beginPath();
      g.arc(f[0], f[1], 0.016 * kz, 0, TAU);
      g.fill();
      g.fillStyle = "#101217";
      g.beginPath();
      g.arc(f[0], f[1], 0.009 * kz, 0, TAU);
      g.fill();
    }
    return;
  }
  if (p.kind === "limb") {
    const a = S(p.p0),
      b = S(p.p1),
      w = (2 * p.r * (kz + kx * 0.7)) / 2;
    g.lineCap = "round";
    g.strokeStyle = p.col[2];
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.stroke();
    g.strokeStyle = p.col[1];
    g.lineWidth = w * 0.8;
    g.beginPath();
    g.moveTo(a[0] - w * 0.06, a[1] - w * 0.06);
    g.lineTo(b[0] - w * 0.06, b[1] - w * 0.06);
    g.stroke();
    g.strokeStyle = p.col[0];
    g.lineWidth = w * 0.3;
    g.beginPath();
    g.moveTo(a[0] - w * 0.2, a[1] - w * 0.16);
    g.lineTo(b[0] - w * 0.2, b[1] - w * 0.16);
    g.stroke();
    return;
  }
  if (p.kind === "disc") {
    // a disc on the figure's front (n = forward): only from where its face looks at the camera
    const face = toward(p.n);
    if (face <= 0.02) return;
    const c = S(p.c),
      ex = dir([0, p.w, 0]),
      ey = dir([0, 0, p.h]);
    g.save();
    g.transform(ex[0], ex[1], ey[0], ey[1], c[0], c[1]); // the disc's plane: (1, 0) its width, (0, 1) up (down the screen)
    const gr = g.createRadialGradient(-0.35, 0.35, 0.05, 0, 0, 1.3);
    gr.addColorStop(0, p.col[0]);
    gr.addColorStop(0.55, p.col[1]);
    gr.addColorStop(1, p.col[2]);
    g.fillStyle = gr;
    g.beginPath();
    if (p.sq) g.rect(-1, -1, 2, 2);
    else if (p.visor) g.roundRect(-1, -1, 2, 2, 0.75);
    else if (p.tri) {
      g.moveTo(-1, 1);
      g.lineTo(1, 1);
      g.lineTo(0, -1);
      g.closePath();
    } else if (p.bow) {
      g.moveTo(0, 0);
      g.lineTo(-1, 1);
      g.lineTo(-1, -1);
      g.closePath();
      g.moveTo(0, 0);
      g.lineTo(1, 1);
      g.lineTo(1, -1);
      g.closePath();
    } else g.arc(0, 0, 1, 0, TAU);
    g.fill();
    if (p.visor) {
      // the gloss: a soft light band over its upper part
      const gl = g.createLinearGradient(0, 1, 0, -0.2);
      gl.addColorStop(0, "rgba(255,255,255,.28)");
      gl.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gl;
      g.beginPath();
      g.ellipse(-0.15, 0.45, 0.62, 0.32, 0, 0, TAU);
      g.fill();
    }
    if (p.eye) {
      // the glow round the eye
      const gl = g.createRadialGradient(0, 0, 0.6, 0, 0, 1.9);
      gl.addColorStop(0, "rgba(80,230,255,.55)");
      gl.addColorStop(1, "rgba(80,230,255,0)");
      g.fillStyle = gl;
      g.beginPath();
      g.arc(0, 0, 1.9, 0, TAU);
      g.fill();
      g.fillStyle = "rgba(255,255,255,.85)";
      g.beginPath();
      g.ellipse(-0.25, 0.35, 0.28, 0.22, 0, 0, TAU);
      g.fill();
    }
    if (p.glyph) {
      g.strokeStyle = "#3ddc84";
      g.lineWidth = 0.18;
      g.beginPath();
      g.moveTo(-0.6, 0.5);
      g.lineTo(-0.2, 0);
      g.lineTo(-0.6, -0.5);
      g.moveTo(0, -0.5);
      g.lineTo(0.6, -0.5);
      g.stroke();
    }
    if (p.sq && !p.glyph) {
      g.strokeStyle = "rgba(120,128,140,.6)";
      g.lineWidth = 0.12;
      g.strokeRect(-1, -1, 2, 2);
    }
    g.restore();
  }
}
