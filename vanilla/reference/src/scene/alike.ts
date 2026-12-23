// @ts-nocheck
// Things alike, while the camera turns (view.js). A frame of a turn makes and paints every thing afresh for its angle,
// and many of them are one thing standing in many places (a chair: the same nine boxes, moved). The view is flat (no
// perspective), so such a thing looks the same wherever it stands: in a frame of a turn the first of each kind is made
// and painted once, into a sheet of small pictures, and the others copy its picture to their own place (on whole
// pixels of the screen, as sharp as itself). What a thing is alike to is read once off its boxes (their places against
// its own corner, their colours), and in each frame off its laptops (open or shut). Not for things hung on walls
// (shown by the wall behind them), with drawings of their own among their boxes (riders), or on the first floor seen
// from the second (spread unevenly east-west).
import { solidShape } from "./shapes";
import { stage } from "./stage";
import { px, depth } from "../office/projection";
import { paint } from "./paint";

const SHEET = 2048, // the sheet's side, pixels
  PAD = 2; // room round each picture, pixels
// the sheet: its canvas, the frame and scale its pictures are of (gen: counted up each time it is cleared), where the
// next picture goes
/** @type {{ c: any, g: CanvasRenderingContext2D | null, frame: number, k: number, gen: number, x: number, y: number, row: number }} */
const sheet = { c: null, g: null, frame: -1, k: 0, gen: 0, x: 0, y: 0, row: 0 };
// the kinds made for the turn's angle now: key -> { parts, o, bb, pic }
const kinds = { a: NaN, map: new Map() };
const keys = new Map(); // a kind's boxes as text -> a short name for it

// The kind's picture on the sheet, at scale k, its corner o at the same part of a pixel as (X, Y) on the screen, lines
// lw wide; null when there is no room
function picture(K, k, X, Y, lw) {
  if (!sheet.c) {
    sheet.c = document.createElement("canvas");
    sheet.c.width = sheet.c.height = SHEET;
    sheet.g = sheet.c.getContext("2d");
  }
  const g = sheet.g;
  if (!g) return null;
  if (sheet.frame !== stage.frameNo || sheet.k !== k) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, SHEET, Math.min(SHEET, sheet.y + sheet.row + 1));
    Object.assign(sheet, { frame: stage.frameNo, k, gen: sheet.gen + 1, x: 0, y: 0, row: 0 });
  }
  const w = Math.ceil((K.bb[2] - K.bb[0]) * k) + PAD * 2 + 1,
    h = Math.ceil((K.bb[3] - K.bb[1]) * k) + PAD * 2 + 1;
  if (w > SHEET) return null;
  if (sheet.x + w > SHEET) {
    sheet.x = 0;
    sheet.y += sheet.row;
    sheet.row = 0;
  }
  if (sheet.y + h > SHEET) return null;
  const sx = Math.floor(sheet.x + PAD - K.bb[0] * k) + (X - Math.floor(X)),
    sy = Math.floor(sheet.y + PAD - K.bb[1] * k) + (Y - Math.floor(Y)),
    keep = stage.base;
  stage.base = [k, sx - K.o[0] * k, sy - K.o[1] * k];
  g.save();
  g.beginPath();
  g.rect(sheet.x, sheet.y, w, h);
  g.clip();
  g.setTransform(k, 0, 0, k, stage.base[1], stage.base[2]);
  g.lineWidth = lw;
  paint(K.parts, g);
  g.restore();
  stage.base = keep;
  const P = { k, gen: sheet.gen, x: sheet.x, y: sheet.y, w, h, sx, sy };
  sheet.x += w;
  sheet.row = Math.max(sheet.row, h);
  return P;
}

/** the kind of a thing made of boxes, without its laptops ("" for one that is not shared) */
function kindOf(s) {
  if (s.alike !== undefined) return s.alike;
  let key = "";
  if (s.kind === "mesh" && s.boxes && !s.onWall && !s.boxes.some(b => b.rider)) {
    const [x0, , y0, , z0] = s.fp,
      r = v => Math.round(v * 1000);
    const text = s.boxes
      .map(
        ({ b, rgb, edge, add = 0, grain, lap }) =>
          `${r(b[0] - x0)},${r(b[1] - y0)},${r(b[2] - x0)},${r(b[3] - y0)},${r(b[4] - z0)},${r(b[5] - z0)},${rgb},${edge || ""},${add},${grain ? 1 : 0},${lap ? 1 : 0}`,
      )
      .join(";");
    if (!keys.has(text)) keys.set(text, `k${keys.size}`);
    key = keys.get(text);
    // (its laptops, in the order of its boxes: each frame their open or shut is part of what it is alike to)
    s.alikeLaps = s.boxes.filter(b => b.lap).map(b => b.lap);
  }
  return (s.alike = key);
}

/**
 * The shape of a thing in a frame of a turn: the picture of its kind, painted by the first of them this frame and
 * copied; one alike to no other (or the sheet full) as it always was.
 * @param {any} s  @param {number} q  @returns {any}
 */
export function alikeShape(s, q) {
  let key = stage.lowerMode ? "" : kindOf(s);
  if (!key) return solidShape(s, q);
  if (s.alikeLaps.length) {
    key += "|";
    for (const l of s.alikeLaps) key += l.on ? "1" : "0";
  }
  const f = s.fp,
    o = px(f[0], f[2], f[4]);
  // (a new frame of the turn: the kinds made anew)
  if (kinds.a !== stage.cam.a) {
    kinds.a = stage.cam.a;
    kinds.map.clear();
  }
  let kind = kinds.map.get(key);
  if (!kind) {
    const sh = solidShape(s, q);
    if (!sh.parts.length) return sh;
    // (its parts, where its corner is, its reach on screen against the corner: camera space)
    kind = { parts: sh.parts, o, bb: [sh.bb[0] - o[0], sh.bb[1] - o[1], sh.bb[2] - o[0], sh.bb[3] - o[1]], pic: null };
    kinds.map.set(key, kind);
  }
  const K = kind;
  /** @type {any} */
  const sh = {
    d: depth((f[0] + f[1]) / 2, (f[2] + f[3]) / 2),
    bb: [o[0] + K.bb[0], o[1] + K.bb[1], o[0] + K.bb[2], o[1] + K.bb[3]],
    fp: f,
    parts: [
      {
        draw(g) {
          const [bk, be, bf] = stage.base,
            X = bk * o[0] + be,
            Y = bk * o[1] + bf;
          // the kind's picture, painted before the frame was drawn (paintAlike)
          const P = K.pic;
          if (!P || P.k !== bk || P.gen !== sheet.gen) {
            // (none, or not of this scale: the kind's parts painted here, moved from its first's place)
            const keep = stage.base;
            stage.base = [bk, X - bk * K.o[0], Y - bk * K.o[1]];
            g.setTransform(bk, 0, 0, bk, stage.base[1], stage.base[2]);
            paint(K.parts, g);
            stage.base = keep;
            g.setTransform(bk, 0, 0, bk, be, bf);
            return;
          }
          // (moved by whole pixels, so as sharp as the first: its corner within half a pixel of where it is, the
          // first exactly where it was painted)
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.drawImage(sheet.c, P.x, P.y, P.w, P.h, P.x + Math.round(X - P.sx), P.y + Math.round(Y - P.sy), P.w, P.h);
          g.setTransform(bk, 0, 0, bk, be, bf);
        },
      },
    ],
  };
  if (s.fpE) sh.fpE = s.fpE;
  return sh;
}

/**
 * Before a frame of a turn is drawn: the pictures of the kinds it shows, all at once (a canvas painted on after a copy
 * of it was taken is first copied whole: painted between the copies, the sheet was copied hundreds of times a frame).
 * Each at the frame's scale (base: stage.base as the frame will have it), its corner on a pixel where its first's is;
 * lines lw wide.
 * @param {number[]} base  @param {number} lw
 */
export function paintAlike(base, lw) {
  const [k, e, f] = base;
  for (const K of kinds.map.values()) K.pic = picture(K, k, k * K.o[0] + e, k * K.o[1] + f, lw);
}
