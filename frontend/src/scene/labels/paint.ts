// The plates, the names and the bubbles, painted on a 2D canvas: each as a Shape (its size and what paints it from its
// own corner, CSS px), which the atlas keeps as a picture. Letters as the visitors see them: the system's own.
import { rgbOf, type Rgb } from "../../config/types";
import {
  BUBBLE_LINE,
  bubbleMetrics,
  floorPlateMetrics,
  nameHeight,
  nameWidth,
  plateMetrics,
  plateWidth,
  tagWidth,
  wrap,
} from "./layout";

type G = CanvasRenderingContext2D;
export interface Shape {
  w: number;
  h: number;
  /** how far what is painted reaches past the shape: shadows, a tail */
  side: number;
  above: number;
  below: number;
  paint(g: G): void;
}

const WHITE: Rgb = [255, 255, 255],
  INK: Rgb = [27, 33, 48],
  SLATE: Rgb = [148, 163, 184];
/** "#rrggbb"; anything else is a slate grey */
const hueOf = (c: string): Rgb => (/^#[0-9a-f]{6}$/i.test(c) ? rgbOf(c) : SLATE);
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  Math.round(a[0] + (b[0] - a[0]) * t),
  Math.round(a[1] + (b[1] - a[1]) * t),
  Math.round(a[2] + (b[2] - a[2]) * t),
];
const css = (c: Rgb, a = 1): string => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;
const font = (weight: number, px: number): string => `${weight} ${px}px Inter, "Segoe UI", sans-serif`;
function widthOf(g: G, f: string, text: string): number {
  g.font = f;
  return g.measureText(text).width;
}
function disc(g: G, x: number, y: number, r: number): void {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
}
function pill(g: G, x: number, y: number, w: number, h: number, r: number): void {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}
/** A few pale layers below, each a little wider and lower. s: how far it falls. No blur: it costs a third of the frame. */
const SHADOW = [
  [2.2, 0.05],
  [1.3, 0.07],
  [0.5, 0.1],
] as const;
function shadow(g: G, x: number, y: number, w: number, h: number, r: number, s: number): void {
  for (const [k, a] of SHADOW) {
    const d = s * k;
    g.fillStyle = `rgba(8, 16, 38, ${a})`;
    pill(g, x - d * 0.5, y + d * 0.4, w + d, h + d, r + d * 0.5);
    g.fill();
  }
}
/** how far a shadow reaches: to the sides, and below */
const shadowSide = (s: number): number => s * 1.1 + 1;
const shadowBelow = (s: number): number => s * 3.08 + 1;

// ---------------------------------------------------------------- a room's plate
export interface PlateLook {
  name: string;
  hue: string;
  /** "до 11:30", or "" */
  tag: string;
  /** a lesson is on (in a tight plate: a green dot instead of the tag) */
  live: boolean;
}
/** Pale glass of the room's colour with a thin ring of it, the room's dot, its name in a deep shade. fade: of each layer. */
export function plateShape(g: G, big: number, tight: boolean, look: PlateLook, fade = 1): Shape {
  const m = plateMetrics(big, tight),
    tag = tight ? "" : look.tag,
    { small, dot, gap, h, padX } = m,
    hue = hueOf(look.hue),
    wTag = tag ? tagWidth(m, widthOf(g, font(600, small), tag)) : 0,
    w = plateWidth(m, widthOf(g, font(600, big), look.name), wTag, look.live && tight),
    s = tight ? 0.6 : 1.2;
  return {
    w,
    h,
    side: shadowSide(s),
    above: 1,
    below: shadowBelow(s),
    paint(g) {
      const cy = h / 2;
      g.globalAlpha = fade;
      shadow(g, 0, 0, w, h, h / 2, s);
      g.fillStyle = css(mix(hue, WHITE, 0.8), 0.8);
      pill(g, 0, 0, w, h, h / 2);
      g.fill();
      g.strokeStyle = css(hue, 0.5);
      g.lineWidth = 1;
      pill(g, 0.5, 0.5, w - 1, h - 1, h / 2);
      g.stroke();
      g.fillStyle = css(hue);
      disc(g, padX + dot / 2, cy, dot / 2);
      g.fill();
      g.strokeStyle = css(mix(hue, INK, 0.4), 0.5);
      g.stroke();
      g.fillStyle = css(mix(hue, INK, 0.78));
      g.font = font(600, big);
      g.fillText(look.name, padX + dot + gap, cy + 0.5);
      if (tag) {
        const th = h - big * 0.5,
          tx = w - padX * 0.6 - wTag + gap * 0.2;
        g.fillStyle = "rgba(34, 197, 94, .9)";
        pill(g, tx, cy - th / 2, wTag - gap * 0.2, th, th / 2);
        g.fill();
        g.fillStyle = "#ffffff";
        disc(g, tx + small * 0.6, cy, small * 0.18);
        g.fill();
        g.font = font(600, small);
        g.fillText(tag, tx + small * 1.05, cy + 0.5);
      } else if (look.live) {
        g.fillStyle = "#22c55e";
        disc(g, w - padX - dot * 0.4, cy, dot * 0.4);
        g.fill();
      }
    },
  };
}

// ---------------------------------------------------------------- over the heads
/** A teacher's plate: gold, paler at the top, dark words on it. */
export const GOLD = "gold";
const GOLD_TOP = "#ffe08a",
  GOLD_FOOT = "#f2b51d",
  GOLD_RING = "#b67a06",
  GOLD_INK = "#3b2703";
/** White with an amber dot. own: a visitor's, in their person's colour; GOLD: a teacher's. */
export function nameShape(g: G, f: number, name: string, own: string | null): Shape {
  const gold = own === GOLD;
  const w = nameWidth(f, widthOf(g, font(600, f), name)),
    h = nameHeight(f),
    d = f * 0.45;
  return {
    w,
    h,
    side: shadowSide(1),
    above: 1,
    below: shadowBelow(1),
    paint(g) {
      shadow(g, 0, 0, w, h, h / 2, 1);
      if (gold) {
        const leaf = g.createLinearGradient(0, 0, 0, h);
        leaf.addColorStop(0, GOLD_TOP);
        leaf.addColorStop(1, GOLD_FOOT);
        g.fillStyle = leaf;
      } else g.fillStyle = own ?? "rgba(255, 255, 255, .92)";
      pill(g, 0, 0, w, h, h / 2);
      g.fill();
      if (gold) {
        g.strokeStyle = GOLD_RING;
        g.lineWidth = 1;
        pill(g, 0.5, 0.5, w - 1, h - 1, h / 2);
        g.stroke();
      }
      g.fillStyle = gold ? GOLD_RING : own ? "#c7d2fe" : "#f59e0b";
      disc(g, f * 0.65 + d / 2, h / 2, d / 2);
      g.fill();
      g.fillStyle = gold ? GOLD_INK : own ? "#ffffff" : "#1b2130";
      g.font = font(600, f);
      g.fillText(name, f * 0.65 + d + f * 0.4, h / 2);
    },
  };
}
/** What somebody wrote to show: as in a comic, paling into their colour at the foot, the tail leaning to the head. */
export function bubbleShape(g: G, f: number, text: string, color: string): Shape {
  const ft = font(600, f),
    lines = wrap(text, f * BUBBLE_LINE, (s) => widthOf(g, ft, s)),
    wide = Math.max(...lines.map((s) => widthOf(g, ft, s))),
    { q, lh, w, h, r, tail } = bubbleMetrics(f, lines.length, wide),
    hue = hueOf(color || "#f59e0b"),
    tx = w / 2 - f * 0.2;
  return {
    w,
    h,
    side: shadowSide(2.4),
    above: 2,
    below: tail + 3,
    paint(g) {
      shadow(g, 0, 1, w, h, r, 2.4);
      const paper = g.createLinearGradient(0, 0, 0, h);
      paper.addColorStop(0, "rgba(255, 255, 255, .98)");
      paper.addColorStop(1, css(mix(hue, WHITE, 0.86), 0.98));
      g.beginPath();
      g.moveTo(r, 0);
      g.arcTo(w, 0, w, h, r);
      g.arcTo(w, h, 0, h, r);
      g.lineTo(tx + f * 0.75, h);
      g.quadraticCurveTo(tx + f * 0.35, h + tail * 0.45, tx - f * 0.1, h + tail);
      g.quadraticCurveTo(tx - f * 0.15, h + tail * 0.35, tx - f * 0.55, h);
      g.arcTo(0, h, 0, 0, r);
      g.arcTo(0, 0, w, 0, r);
      g.closePath();
      g.fillStyle = paper;
      g.fill();
      g.strokeStyle = css(mix(hue, INK, 0.12), 0.9);
      g.lineWidth = 1.5;
      g.lineJoin = "round";
      g.stroke();
      // the opening quotes, a little above the first line's middle
      g.font = font(800, f * 1.9);
      g.fillStyle = css(hue, 0.95);
      g.fillText("\u201C", f * 0.6, f * 0.52 + lh * 0.5 + f * 0.42);
      g.font = ft;
      g.fillStyle = css(mix(mix(hue, INK, 0.35), INK, 0.75));
      const one = lines.length === 1;
      g.textAlign = one ? "center" : "left";
      const lx = f * 0.75 + q + (one ? wide / 2 : 0);
      lines.forEach((line, k) => g.fillText(line, lx, f * 0.52 + lh * (k + 0.5)));
    },
  };
}
/** The one followed: who they are and what they do, on dark; the size does not change with the zoom. */
export function personShape(g: G, text: string, color: string): Shape {
  const f = 12,
    d = f * 0.5,
    w = widthOf(g, font(600, f), text) + f * 1.5 + d + f * 0.45,
    h = f * 1.9,
    hue = hueOf(color);
  return {
    w,
    h,
    side: 2,
    above: 1,
    below: 5,
    paint(g) {
      g.fillStyle = "rgba(8, 16, 38, .18)";
      pill(g, -1, 1.5, w + 2, h + 2, h / 2 + 1);
      g.fill();
      g.fillStyle = css(mix(INK, hue, 0.12), 0.94);
      pill(g, 0, 0, w, h, h / 2);
      g.fill();
      g.fillStyle = css(mix(hue, WHITE, 0.2));
      disc(g, f * 0.75 + d / 2, h / 2, d / 2);
      g.fill();
      g.fillStyle = "#ffffff";
      g.font = font(600, f);
      g.fillText(text, f * 0.75 + d + f * 0.45, h / 2 + 0.5);
    },
  };
}

// ---------------------------------------------------------------- both floors
/** Which floor, how many people on it. over: the pointer is on the floor. */
export function floorShape(g: G, W: number, name: string, count: string, over: boolean): Shape {
  const { f, pad, h, gap } = floorPlateMetrics(W),
    wn = widthOf(g, font(700, f), name),
    w = pad + wn + gap + widthOf(g, font(500, f - 1), count) + pad;
  return {
    w,
    h,
    side: 2,
    above: 2,
    below: 2,
    paint(g) {
      pill(g, 0, 0, w, h, h / 2);
      g.fillStyle = over ? "rgba(30, 41, 70, .96)" : "rgba(15, 23, 42, .82)";
      g.fill();
      g.strokeStyle = over ? "rgba(165, 180, 252, .9)" : "rgba(148, 163, 184, .35)";
      g.lineWidth = 1;
      g.stroke();
      g.fillStyle = "#f8fafc";
      g.font = font(700, f);
      g.fillText(name, pad, h / 2 + 0.5);
      g.fillStyle = "rgba(203, 213, 225, .9)";
      g.font = font(500, f - 1);
      g.fillText(count, pad + wn + gap, h / 2 + 0.5);
    },
  };
}
