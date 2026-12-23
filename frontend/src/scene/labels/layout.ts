// How large the plates, the names and the bubbles over the map are, and where they and the rooms' cards stand. Numbers
// only, CSS px; what they look like is in paint.ts. `z` is the map's zoom (view/screen.ts).
import type { Vec2 } from "../../config/types";
import { PLAN, PLATE_REACH } from "../../view/timeline";
import { ROBOT_H } from "../../view/camera/projection";

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

/** Under this zoom the floor is small on the screen: smaller plates, none over another, no names of teachers. */
export const TIGHT = 0.85;
/** the writing's size in a plate, a name, a bubble */
export const plateSize = (z: number): number => clamp(11 * z, z < TIGHT ? 9 : 10, 15);
export const nameSize = (z: number): number => clamp(10 * z, 9, 13);
export const bubbleSize = (z: number): number => clamp(10.5 * z, 9.5, 13);
export const PLATE_MAX = 15;
export const NAME_MAX = 13;
export const BUBBLE_MAX = 13;

/** how high over the feet the head's label stands: camera px times the zoom, and px of the screen */
export const HEAD = 0.92 * ROBOT_H;
export const HEAD_GAP = 8;

// ---------------------------------------------------------------- a room's plate
export interface PlateMetrics {
  /** the tag's writing */
  small: number;
  /** across the room's dot, and between it and the name */
  dot: number;
  gap: number;
  h: number;
  padX: number;
}
export function plateMetrics(big: number, tight: boolean): PlateMetrics {
  const h = big * (tight ? 1.75 : 2.05);
  return { small: Math.max(8, big * 0.82), dot: big * 0.5, gap: big * 0.45, h, padX: h * 0.42 };
}
/** the tag's own width by its writing's */
export const tagWidth = (m: PlateMetrics, text: number): number => text + m.small * 1.7;
/** name, tag: widths (tag: tagWidth, 0: none); mark: the small green dot of a lesson where there is no place for a tag */
export const plateWidth = (m: PlateMetrics, name: number, tag: number, mark: boolean): number =>
  m.padX + m.dot + m.gap + name + (tag ? m.gap * 1.2 + tag : 0) + (mark ? m.gap + m.dot * 0.8 : 0) + m.padX * (tag ? 0.6 : 1);

/** Is a plate with its middle here worth placing at all? */
export const plateInView = (sx: number, sy: number, W: number, H: number): boolean =>
  sx >= -300 && sx <= W + 300 && sy >= -120 && sy <= H + 120;

/**
 * Which of the plates are seen where none may lie over another: an earlier one wins. rects: x, y, w, h of each (not
 * rounded: else they blink while the map is dragged). exempt: with a card open or on its way: always seen, and hides
 * nobody. shown: 1 seen, 0 not.
 */
export function placeTight(rects: Float32Array, n: number, exempt: Uint8Array, shown: Uint8Array): void {
  for (let k = 0; k < n; k++) {
    shown[k] = 1;
    if (exempt[k]) continue;
    const x = rects[k * 4]!,
      y = rects[k * 4 + 1]!,
      w = rects[k * 4 + 2]!,
      h = rects[k * 4 + 3]!;
    for (let q = 0; q < k; q++) {
      if (!shown[q] || exempt[q]) continue;
      const a = rects[q * 4]!,
        b = rects[q * 4 + 1]!;
      if (x < a + rects[q * 4 + 2]! && a < x + w && y < b + rects[q * 4 + 3]! && b < y + h) {
        shown[k] = 0;
        break;
      }
    }
  }
}

// ---------------------------------------------------------------- a room's card
/** Over its plate, kept on the screen: sx the plate's middle, plateY its top; cw, ch the card's size. */
export function cardOver(W: number, H: number, hud: number, sx: number, plateY: number, cw: number, ch: number, out: Vec2): void {
  out[0] = Math.round(Math.max(8, Math.min(W - cw - 8, sx - cw / 2)));
  out[1] = Math.round(Math.max(8, Math.min(H - hud - ch, plateY - 4)));
}
/** a screen at least this wide has the card of the room looked at beside it */
export const WIDE = 900;
const BESIDE = 18,
  TOP = 12;
export interface ScreenBox {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}
export interface PanelBox {
  readonly on: boolean;
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}
/** Beside the room (box), to the right or else to the left, under the lessons' panel where the two would meet. false: no place. */
export function cardBeside(
  box: ScreenBox,
  W: number,
  H: number,
  hud: number,
  cw: number,
  ch: number,
  panel: PanelBox,
  out: Vec2,
): boolean {
  if (W < WIDE) return false;
  const foot = H - hud - ch - 8,
    y0 = Math.max(TOP, Math.min(foot, (box.y0 + box.y1) / 2 - ch / 2));
  for (let k = 0; k < 2; k++) {
    const x = k === 0 ? box.x1 + BESIDE : box.x0 - BESIDE - cw;
    if (x < 12 || x + cw > W - 12) continue;
    const meets =
      panel.on && x < panel.right + 8 && x + cw > panel.left - 8 && y0 < panel.bottom + 8 && y0 + ch > panel.top - 8;
    const y = meets ? panel.bottom + 12 : y0;
    if (y > foot) continue;
    out[0] = Math.round(x);
    out[1] = Math.round(y);
    return true;
  }
  return false;
}

// ---------------------------------------------------------------- over the heads
/** A name's pill, by its writing's size and width. */
export const nameWidth = (f: number, text: number): number => text + f * 1.3 + f * 0.45 + f * 0.4;
export const nameHeight = (f: number): number => f * 1.8;
/** ... before it is painted: about as wide as so many letters are */
export const nameAbout = (f: number, letters: number): number => nameWidth(f, letters * f * 0.62);

/** So many names of visitors' people a screen takes at once: more of them would hide the floor. */
export const namesMost = (W: number, H: number): number => clamp(Math.floor((W * H) / 45_000), 6, 20);
/** Under this zoom nobody is named: the floor is a small picture. (A phone opens at some 0.55, a large screen at 0.7.) */
export const NAMES_FROM = 0.4;
/** From this zoom on a student in the middle of the screen is looked at: so far to its sides, shares of the screen */
const STUDENTS_FROM = 1.3,
  MIDDLE = { x: 0.35, y: 0.3 };
/** Is a student with the name here looked at closely? had: it is written already, and stays a little longer. */
export function studentNamed(z: number, sx: number, sy: number, W: number, H: number, had: boolean): boolean {
  const more = had ? 0.05 : 0;
  return z >= STUDENTS_FROM - more && Math.abs(sx / W - 0.5) < MIDDLE.x + more && Math.abs(sy / H - 0.5) < MIDDLE.y + more;
}
/** Where names lie in this frame: a further one is written only where none is. */
export class NamesTaken {
  private rects = new Float32Array(4 * 64);
  private n = 0;
  clear(): void {
    this.n = 0;
  }
  /** x, y: the name's middle; gap: how far from the others it has to be */
  free(x: number, y: number, w: number, h: number, gap: number): boolean {
    const r = this.rects;
    for (let k = 0; k < this.n; k += 4)
      if (Math.abs(x - r[k]!) < (w + r[k + 2]!) / 2 + gap && Math.abs(y - r[k + 1]!) < (h + r[k + 3]!) / 2 + gap) return false;
    return true;
  }
  take(x: number, y: number, w: number, h: number): void {
    if (this.n === this.rects.length) {
      const more = new Float32Array(this.n * 2);
      more.set(this.rects);
      this.rects = more;
    }
    this.rects[this.n++] = x;
    this.rects[this.n++] = y;
    this.rects[this.n++] = w;
    this.rects[this.n++] = h;
  }
}

export interface BubbleMetrics {
  /** the opening quotes' width, a line's height */
  q: number;
  lh: number;
  w: number;
  h: number;
  /** the corners */
  r: number;
  tail: number;
}
/** lines: how many; text: the widest one's width */
export function bubbleMetrics(f: number, lines: number, text: number): BubbleMetrics {
  const q = f * 1.15,
    lh = f * 1.4,
    h = lines * lh + f * 1.05;
  return { q, lh, w: text + f * 1.9 + q, h, r: Math.min(f * 1.1, h / 2), tail: f * 0.85 };
}
/** a line of a bubble is this wide at most, times its writing's size */
export const BUBBLE_LINE = 15;
/** The text by lines no wider than max (a longer word has a line of its own), three at most, "…" where it is cut. */
export function wrap(text: string, max: number, width: (s: string) => number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && width(next) > max) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  lines.push(line);
  if (lines.length > 3) {
    lines.length = 3;
    lines[2] = `${lines[2]!.slice(0, -2)}…`;
  }
  return lines;
}
/** The bubble's box over a head: how far its foot is over the head's point (HEAD + HEAD_GAP up). nameH: of the name there, 0: none. */
export const bubbleOver = (nameH: number, tail: number): number => (nameH ? (nameH + 4) / 2 : -4) + 7 + tail - 4;
/** ... and it sways, everybody's to a beat of their own; no: Person.no */
export const bubbleBob = (ms: number, no: number): number => Math.sin(ms / 900 + no * 1.7) * 1.6;

// ---------------------------------------------------------------- both floors
export interface FloorPlateMetrics {
  f: number;
  pad: number;
  h: number;
  /** between the floor's name and the people's number */
  gap: number;
}
export function floorPlateMetrics(W: number): FloorPlateMetrics {
  const f = W < 700 ? 12 : 14;
  return { f, pad: f * 0.85, h: f * 2.1, gap: f * 0.7 };
}
/** Over the floor's left corner, clear of its edge, kept on the screen at the sides. box: the floor's, on the screen. */
export function floorPlateAt(box: ScreenBox, W: number, w: number, h: number, out: Vec2): void {
  out[0] = clamp(box.x0 - w * 0.45, 10, W - w - 10);
  out[1] = (box.y0 + box.y1) / 2 - h - Math.max(36, (box.y1 - box.y0) * 0.2);
}

// ---------------------------------------------------------------- the first moments
/** Has a plate this far from the floor's middle (camera px) come wholly? clock: of view/intro.ts, -1: everything stands. */
export const plateCame = (clock: number, px: number): boolean =>
  clock < 0 || clock - PLAN.plate.at - PLAN.plate.spread * Math.min(1, px / PLATE_REACH) >= PLAN.plate.time;
