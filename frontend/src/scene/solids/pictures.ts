// The two things of a floor painted on a canvas, once: the reception's lit sign and the padlock of a closed room. The
// numbers are the old map's (reception.js wall(), shapes.js padlock()).
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from "three";
import { M } from "../../config/types";

function canvas(w: number, h: number): CanvasRenderingContext2D {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) throw new Error("no 2D canvas");
  return g;
}
/** (alpha multiplied in: else the empty points round the letters make them dark at their edges when far) */
function textureOf(g: CanvasRenderingContext2D): CanvasTexture {
  const t = new CanvasTexture(g.canvas);
  t.premultiplyAlpha = true;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = 4;
  return t;
}

/** The sign's plate, w x h tiles: a fine mesh and the glowing letters spread along it. Its black is the wall's own panel. */
export function signTexture(text: string, w: number, h: number): CanvasTexture {
  const W = 4096,
    k = W / w,
    g = canvas(W, Math.round(h * k)),
    T = (v: number): number => v * M;
  g.scale(k, k);
  g.strokeStyle = "rgba(255,255,255,.05)";
  g.lineWidth = T(0.006);
  g.beginPath();
  for (let x = 0; x <= w; x += T(0.04)) {
    g.moveTo(x, 0);
    g.lineTo(x, h);
  }
  for (let y = 0; y <= h; y += T(0.04)) {
    g.moveTo(0, y);
    g.lineTo(w, y);
  }
  g.stroke();
  // (set at 100 px and scaled down; letters about .85 m high, the gaps a little wider so they run nearly all along)
  g.font = '600 100px "Segoe UI", Inter, system-ui, sans-serif';
  const letters = [...text],
    widths = letters.map((ch) => g.measureText(ch).width),
    total = widths.reduce((a, b) => a + b, 0);
  let s = T(0.85) / 100;
  const room = w - T(0.5);
  if (total > room / s) s *= room / s / total;
  const gap = Math.min((0.3 * total) / letters.length, Math.max(0, (room / s - total) / (letters.length - 1))),
    run = (total + gap * (letters.length - 1)) * s;
  g.translate((w - run) / 2, h / 2);
  g.scale(s, s);
  g.textAlign = "left";
  g.textBaseline = "middle";
  g.lineJoin = "round";
  for (const [style, line] of [["rgba(170,220,255,.12)", 26], ["rgba(200,235,255,.25)", 12], ["#f4fbff", 0]] as const) {
    let x = 0;
    letters.forEach((ch, i) => {
      if (line) {
        g.strokeStyle = style;
        g.lineWidth = line;
        g.strokeText(ch, x, 0);
      } else {
        g.fillStyle = style;
        g.fillText(ch, x, 0);
      }
      x += widths[i]! + gap;
    });
  }
  return textureOf(g);
}

/** The padlock's picture in its own widths: what of the plane round its middle it takes, x right, y down. */
export const LOCK = { x0: -0.72, x1: 0.84, y0: -1.14, y1: 0.7 } as const;
/** How wide it is, tiles, on a room whose smaller side is so long. */
export const lockWidth = (side: number): number => Math.min(side * 0.26, 2.3);

export function lockTexture(): CanvasTexture {
  const w = 280,
    g = canvas(512, 512);
  // (the picture is a little higher than the canvas is wide: squeezed into it, spread again by the plane)
  g.scale(512 / ((LOCK.x1 - LOCK.x0) * w), 512 / ((LOCK.y1 - LOCK.y0) * w));
  g.translate(-LOCK.x0 * w, -LOCK.y0 * w);
  const h = w * 0.78,
    r = w * 0.19,
    deep = w * 0.11, // the case's thickness, seen under its front face
    bx = -w / 2,
    by = -h * 0.6,
    sw = w * 0.58,
    sh = w * 0.52,
    th = w * 0.13;
  const fill = (style: string | CanvasGradient): void => {
      g.fillStyle = style;
      g.fill();
    },
    stroke = (style: string, wide: number): void => {
      g.strokeStyle = style;
      g.lineWidth = wide;
      g.stroke();
    },
    box = (x: number, y: number, wide: number, high: number, round: number): void => {
      g.beginPath();
      g.roundRect(x, y, wide, high, round);
    },
    ring = (x: number, y: number, rx: number, ry: number, turn = 0): void => {
      g.beginPath();
      g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
    },
    arch = (dx: number, dy: number): void => {
      g.beginPath();
      g.moveTo(-sw / 2 + th / 2 + dx, by + r);
      g.lineTo(-sw / 2 + th / 2 + dx, by - sh + sw / 2 + dy);
      g.arc(dx, by - sh + sw / 2 + dy, sw / 2 - th / 2, Math.PI, 0);
      g.lineTo(sw / 2 - th / 2 + dx, by + r);
    };
  g.lineJoin = "round";
  // its shadow on the lid
  ring(w * 0.1, by + h + deep + w * 0.04, w * 0.68, w * 0.17);
  fill("rgba(14,20,36,.34)");
  // the shackle: a round steel bar, dark along its edge, lit along its upper left
  arch(0, 0);
  stroke("#7c8696", th);
  arch(0, 0);
  stroke("#c9d1dc", th * 0.66);
  arch(-th * 0.12, -th * 0.1);
  stroke("#ffffff", th * 0.24);
  // the case: its darker edge below, its face lighter at the top
  box(bx, by + deep, w, h, r);
  fill("#9a5a12");
  const face = g.createLinearGradient(0, by, 0, by + h);
  face.addColorStop(0, "#ffd866");
  face.addColorStop(0.55, "#f6b93a");
  face.addColorStop(1, "#e09422");
  box(bx, by, w, h, r);
  fill(face);
  stroke("rgba(122,68,10,.55)", w * 0.02);
  // a pale rim along its top, a gloss across its upper left
  g.save();
  g.clip();
  box(bx + w * 0.05, by + w * 0.045, w * 0.9, h, r * 0.8);
  stroke("rgba(255,255,255,.5)", w * 0.035);
  ring(bx + w * 0.22, by + h * 0.12, w * 0.5, h * 0.3, -0.5);
  fill("rgba(255,255,255,.2)");
  g.restore();
  // the keyhole: a darker round plate, the hole in it
  const ky = by + h * 0.44,
    kr = w * 0.085;
  ring(0, ky + h * 0.08, w * 0.2, w * 0.2);
  fill("rgba(160,96,16,.4)");
  g.beginPath();
  g.arc(0, ky, kr, 0, Math.PI * 2);
  g.moveTo(-kr * 0.45, ky);
  g.lineTo(kr * 0.45, ky);
  g.lineTo(kr * 0.8, ky + h * 0.3);
  g.lineTo(-kr * 0.8, ky + h * 0.3);
  g.closePath();
  fill("#4a2a08");
  return textureOf(g);
}
