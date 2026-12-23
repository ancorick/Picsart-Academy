// @ts-nocheck
// A room or a person looked at closely (FEATURES.focus: false there takes all of this away, the map is as it was).
// A room: a click or a tap on its plate, or the camera taken to it from the lessons' panel or by a link. The camera
// goes to it (names.js goRoom), the rest of the floor dims, a thin line of the room's colour runs round it, and its
// card stays open, beside the room where the screen has the width (cardPlace), over its plate as always where not.
// A person: a click or a tap on them. The camera goes with them (names.js trackPerson: on to the other floor if they
// take the stairs), a ring lies under their feet and the way they are walking is dotted to where they go, both on the
// floor, behind whatever stands on it (drawn with the floor and with the person: wayUnder, ringUnder), and a small
// plate over their head says who they are and what they are doing.
// Left by Escape, by a click on the map elsewhere, by the same plate again; a person also when the hand takes the map
// (a drag, the arrows) and when they leave the building; a room when the floor is changed. A room left, its card
// shuts with it.
// Drawn over the map and under the plates, in screen pixels (building.js: drawFocus before drawNames). Nothing here
// moves by itself: the dimming comes and goes over a short time, the rest stands or follows the person.
import { M } from "../office/storeys";
import { stage } from "./stage";
import { sim } from "../view/session";
import { FEATURES, LQ, SHOW_TEACHER_NAMES } from "../config/features";
import { ROBOT_H, px } from "../office/projection";
import { rgbOf, mixRgb, rgba } from "../config/colour";
import { overHead } from "./pictures";
import { hopLift } from "./taphop";

export const FOCUS = !!FEATURES.focus;
const DIM = 0.5, // how dark the rest of the floor goes (0..1)
  TIME = 0.22, // seconds the dimming takes to come and to go
  SIDE = 330, // the width kept free beside a room for its card, screen pixels (none on a narrow screen)
  WIDE = 900; // a screen at least this wide has the card beside the room
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const INK = [27, 33, 48],
  WHITE = [255, 255, 255];

/** @type {{ key: string, n: number, on: boolean, v: number } | null} the room: its name, its floor, how far dimmed */
let room = null;
/** @type {{ rb: any } | null} the person followed */
let who = null;
let clock = 0;
// the room's outline on the screen this frame (its reach, for the card), and the outline kept per view
/** @type {number[] | null} */
let box = null;
let kept = { view: null, key: "", pieces: /** @type {number[][][]} */ ([]), holes: /** @type {number[][][]} */ ([]) };

/** The room looked at (its name), or null. */
export const focusedRoom = () => (room && room.on ? room.key : null);
/** The person followed, or null. */
export const focusedPerson = () => (who ? who.rb : null);
/** How far the floor is dimmed for a room now, 0..1 (the other rooms' plates pale with it: names.js). */
export const focusDim = () => (room ? ease(room.v) : 0);
/** The width to keep free beside a room looked at, for its card (names.js goRoom). */
export const focusSide = () => (FOCUS && stage.W >= WIDE ? SIDE : 0);
const ease = t => t * t * (3 - 2 * t);

/** A room looked at: the rest dims (the camera is taken there by names.js goRoom). @param {string} key its name */
export function focusRoom(key) {
  if (!FOCUS) return;
  who = null;
  room = { key, n: stage.world.n, on: true, v: room && room.key === key ? room.v : 0 };
}
// The room is let go: the floor comes back, and its card is no longer kept open (it was open for being looked at; a
// finger has no hover to shut it by, and it stayed open over a floor no longer dimmed). A mouse on its plate opens it
// again (input.js hover).
function leaveRoom() {
  if (!room || !room.on) return;
  room.on = false;
  if (stage.plateHover === room.key) stage.plateHover = null;
}
/** A person followed (the camera is set on them by names.js trackPerson). @param {any} rb */
export function followPerson(rb) {
  if (!FOCUS) return;
  leaveRoom();
  who = { rb };
}
/** Nothing looked at closely any more (the camera stays where it is, and lets go of a person followed). */
export function unfocus() {
  leaveRoom();
  if (who) {
    who = null;
    if (stage.camera.tracking) stage.camera.stopPan();
  }
}

// a person's floor now: 1 or 2 (on the stairs: the one they are nearer), 0 when gone from the building
function floorOf(rb) {
  for (const w of sim.worlds.values()) if (w.robots.includes(rb)) return rb.gone || rb.out ? 0 : w.n;
  const f = sim.flyers.find(f => f.rb === rb);
  return f ? (f.s > sim.flights.FLIGHT_UPPER ? 2 : 1) : 0;
}
// the convex outline of points [x, y]
function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]),
    cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [],
    hi = [];
  for (const q of p) {
    while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
    lo.push(q);
  }
  for (const q of p.reverse()) {
    while (hi.length > 1 && cross(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop();
    hi.push(q);
  }
  return [...lo.slice(0, -1), ...hi.slice(0, -1)];
}
// The room's outlines in camera space. A room is a few rectangles of floor (the Hall six), and other rooms may lie
// inside it (Green Space, Work Space and Grace Hopper in the Hall): one outline for each of its pieces (one round
// them all would take in the rooms between them) and one for each room inside it, which is not of it. An outline goes
// round the piece's floor, a person's height up from it (whoever stands in it is inside), and round what stands in
// it or along its sides, as high as each is (the part of a long wall that runs along it). Kept while the view is the
// same (the camera standing).
function outlinesOf(key) {
  if (kept.view === stage.view && kept.key === key) return kept;
  const rooms = stage.world.L.rooms,
    rs = rooms.filter(r => r.name === key && !r.hole),
    ids = new Set(rs.map(r => r.id)),
    inner = rooms.filter(r => r.nested && ids.has(r.nested) && r.name !== key && !r.hole),
    tol = 0.2 * M,
    up = ROBOT_H * 1.12;
  const round = r => {
    const pts = [];
    for (const [i, j] of [
      [r.i0, r.j0],
      [r.i0 + r.w, r.j0],
      [r.i0, r.j0 + r.d],
      [r.i0 + r.w, r.j0 + r.d],
    ]) {
      const [x, y] = px(i, j, 0);
      pts.push([x, y], [x, y - up]);
    }
    for (const s of stage.view.shapes) {
      const f = s && s.fp;
      if (!f) continue;
      const x0 = Math.max(f[0], r.i0 - tol),
        x1 = Math.min(f[1], r.i0 + r.w + tol),
        y0 = Math.max(f[2], r.j0 - tol),
        y1 = Math.min(f[3], r.j0 + r.d + tol);
      if (x0 > x1 || y0 > y1) continue;
      for (const i of [x0, x1]) for (const j of [y0, y1]) pts.push(px(i, j, f[5]));
    }
    return hull(pts);
  };
  kept = { view: stage.view, key, pieces: rs.map(round), holes: inner.map(round) };
  return kept;
}
// an outline moved d pixels out from its middle (in, for a d below 0)
function grown(pts, d) {
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length,
    cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  return pts.map(([x, y]) => {
    const l = Math.hypot(x - cx, y - cy) || 1;
    return [x + ((x - cx) / l) * d, y + ((y - cy) / l) * d];
  });
}
// The dimming's own sheet, the size of the map's canvas: all of it dark, the room cut out of it in one piece (its
// pieces together, less the rooms inside it), so no seam shows where two outlines meet; put over the map as dark as
// the dimming is now. Made again only when the camera or the room has changed.
/** @type {{ c: HTMLCanvasElement | null, g: CanvasRenderingContext2D | null, key: string }} */
const sheet = { c: null, g: null, key: "" };
const poly = (g, pts) => {
  pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
};
// (what is drawn next on g: only outside this outline)
const outside = (g, pts) => {
  g.beginPath();
  g.rect(0, 0, stage.W, stage.H);
  poly(g, pts);
  g.clip("evenodd");
};
function dimSheet(pieces, holes, key) {
  if (!sheet.c) {
    sheet.c = document.createElement("canvas");
    sheet.g = sheet.c.getContext("2d");
  }
  const { c, g } = sheet,
    w = stage.cv.width,
    h = stage.cv.height;
  if (!g) return null;
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
    sheet.key = "";
  }
  if (sheet.key === key) return c;
  sheet.key = key;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = "source-over";
  g.fillStyle = "rgb(7, 12, 30)";
  g.fillRect(0, 0, w, h);
  g.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0);
  g.save();
  for (const o of holes) outside(g, o);
  g.globalCompositeOperation = "destination-out";
  g.beginPath();
  for (const p of pieces) poly(g, p);
  g.fill("nonzero");
  g.restore();
  return c;
}

// the lessons' panel on the screen (the card keeps off it), looked at a few times a second
let panel = { at: 0, r: /** @type {DOMRect | null} */ (null) };
function panelBox() {
  const now = performance.now();
  if (now - panel.at > 300) {
    const el = document.querySelector(".now");
    panel = { at: now, r: el ? el.getBoundingClientRect() : null };
  }
  return panel.r;
}
/**
 * Where the card of the room looked at stands: beside the room (to its right, else to its left), level with its
 * middle, clear of the lessons' panel; null: over its plate, as a card always is (a narrow screen, no room beside).
 * @param {string} key  @param {number} cw  @param {number} ch  the card's size  @returns {number[] | null} [x, y]
 */
export function cardPlace(key, cw, ch) {
  if (!room || !room.on || room.key !== key || !box || stage.W < WIDE) return null;
  const gap = 18,
    top = 12,
    foot = stage.H - stage.HUD - ch - 8,
    mid = (box[1] + box[3]) / 2 - ch / 2,
    p = panelBox();
  for (const x of [box[2] + gap, box[0] - gap - cw]) {
    if (x < 12 || x + cw > stage.W - 12) continue;
    let y = Math.max(top, Math.min(foot, mid));
    // (under the lessons' panel where the two would meet)
    if (p && x < p.right + 8 && x + cw > p.left - 8 && y < p.bottom + 8 && y + ch > p.top - 8) y = p.bottom + 12;
    if (y <= foot) return [Math.round(x), Math.round(y)];
  }
  return null;
}

// the ring under a person's feet at (x, y); k: the canvas's pixels per camera pixel there, lw: its line's width
function ring(g, x, y, k, lw, hue) {
  g.beginPath();
  g.ellipse(x, y, 17 * k, 8.5 * k, 0, 0, Math.PI * 2);
  g.fillStyle = rgba(hue, 0.22);
  g.fill();
  g.lineWidth = lw;
  g.strokeStyle = rgba(mixRgb(hue, WHITE, 0.25), 0.95);
  g.stroke();
}
const hueOf = rb => rgbOf(rb.worker || !rb.color ? "#94a3b8" : rb.color);
// (sitting: no ring; the floor under a seat is well below the person on it, the ring lay apart from them)
const seated = rb => !!rb.sitAt && !rb.moving;
// The way a person is walking: dots a step apart from where they go back to their feet (so the dots lie still on the
// floor as the person comes along them), a small ring where it ends. k: the canvas's pixels per camera pixel; at: a
// point of camera space on the canvas.
function way(g, rb, k, at) {
  if (!rb.moving || !rb.path || rb.pathAt >= rb.path.length) return;
  const hue = hueOf(rb),
    pts = [];
  for (let n = rb.path.length - 1; n >= rb.pathAt; n--) {
    const [x, y] = px(rb.path[n][0], rb.path[n][1], 0);
    pts.push(at(x, y));
  }
  const [fx, fy] = px(rb.i, rb.j, 0);
  pts.push(at(fx, fy));
  g.beginPath();
  pts.forEach(([x, y], n) => (n ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.lineCap = "round";
  g.lineJoin = "round";
  g.lineWidth = 3.2 * k;
  g.setLineDash([0.01, 11 * k]);
  g.strokeStyle = rgba(mixRgb(hue, WHITE, 0.25), 0.95);
  g.stroke();
  g.setLineDash([]);
  g.lineCap = "butt";
  const [ex, ey] = pts[0];
  g.lineWidth = 2 * k;
  g.beginPath();
  g.ellipse(ex, ey, 9 * k, 4.5 * k, 0, 0, Math.PI * 2);
  g.fillStyle = rgba(hue, 0.25);
  g.fill();
  g.stroke();
}
/**
 * The floor painted and nothing standing on it yet (building.js, in camera space): the followed person's way on it,
 * so what stands on the floor stands over it.
 */
export function wayUnder() {
  if (!who || LQ || !stage.world.robots.includes(who.rb) || who.rb.out) return;
  way(stage.ctx, who.rb, 1, (x, y) => [x, y]);
}
/**
 * A person being drawn (paint.js drawRobot, in camera space, before their shadow): the ring under the feet of the
 * one followed, so what stands in front of them stands in front of it too. It stays on the floor when they hop
 * (taphop.js: the hop lifts all that is drawn of them).
 * @param {any} rb  @param {number} x  @param {number} y  their feet
 */
export function ringUnder(rb, x, y) {
  if (!who || who.rb !== rb || LQ || seated(rb)) return;
  ring(stage.ctx, x, y + hopLift(rb), 1, Math.max(1.5 / stage.cam.z, 2.2), hueOf(rb));
}
// screen pixels of a point of camera space
const onScreen = (x, y) => [stage.W / 2 + (x - stage.cam.x) * stage.cam.z, stage.H / 2 + (y - stage.cam.y) * stage.cam.z];
const font = (w, size) => `${w} ${size}px "Golos Text", Inter, "Segoe UI", sans-serif`;

/** Each frame, over the map and under the plates: the floor dimmed round the room, the followed person's marks. */
export function drawFocus() {
  if (!FOCUS || (!room && !who)) return;
  const now = performance.now(),
    dt = Math.min(0.1, (now - clock) / 1000);
  clock = now;
  const g = stage.ctx;
  g.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0);
  box = null;
  if (room) {
    // (another floor shown: the room is let go)
    if (room.n !== stage.world.n) leaveRoom();
    const step = calm.matches ? 1 : dt / TIME;
    room.v = Math.max(0, Math.min(1, room.v + (room.on ? step : -step)));
    const o = room.n === stage.world.n ? outlinesOf(room.key) : null,
      toScreen = h => h.map(p => onScreen(p[0], p[1])),
      pieces = o ? o.pieces.map(toScreen) : [],
      holes = o ? o.holes.map(toScreen) : [];
    if (!room.on && room.v <= 0) room = null;
    else if (pieces.length) {
      const e = ease(room.v),
        r = stage.world.L.rooms.find(q => q.name === room.key),
        hue = rgbOf(r && r.tint ? r.tint.slice(0, 7) : "#ffffff"),
        { cam } = stage;
      // the floor dimmed round the room
      const dim = dimSheet(pieces, holes, [room.key, cam.x, cam.y, cam.z, cam.a, stage.W, stage.H, stage.view.made].join());
      if (dim) {
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalAlpha = DIM * e;
        g.drawImage(dim, 0, 0);
        g.globalAlpha = 1;
        g.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0);
      }
      // The line round the room: each piece's outline where it is not inside another piece nor along a room inside
      // it, and each of those rooms' outlines where it runs through the room (not along its outer side, where the
      // two outlines lie on one another: there neither is drawn).
      g.lineJoin = "round";
      g.lineWidth = 2;
      g.strokeStyle = rgba(mixRgb(hue, WHITE, 0.35), 0.9 * e);
      const wider = holes.map(h => grown(h, 2.5)),
        tighter = pieces.map(p => grown(p, -2.5));
      pieces.forEach((p, k) => {
        g.save();
        pieces.forEach((q, n) => n !== k && outside(g, q));
        for (const h of wider) outside(g, h);
        g.beginPath();
        poly(g, p);
        g.stroke();
        g.restore();
      });
      holes.forEach((h, k) => {
        g.save();
        holes.forEach((q, n) => n !== k && outside(g, q));
        g.beginPath();
        for (const p of tighter) poly(g, p);
        g.clip("nonzero");
        g.beginPath();
        poly(g, h);
        g.stroke();
        g.restore();
      });
      box = [Infinity, Infinity, -Infinity, -Infinity];
      for (const p of pieces)
        for (const [x, y] of p) {
          box[0] = Math.min(box[0], x);
          box[1] = Math.min(box[1], y);
          box[2] = Math.max(box[2], x);
          box[3] = Math.max(box[3], y);
        }
    }
  }
  if (who) drawPerson(g);
}

// The person followed: let go when they are gone from the building or the camera no longer goes with them; else the
// ring under their feet, their way dotted to where they go, the plate over their head.
function drawPerson(g) {
  const { rb } = who,
    n = floorOf(rb);
  if (!n || !stage.camera.tracking) {
    who = null;
    return;
  }
  // (on the stairs, or on the floor not shown for a moment: nothing to mark)
  if (n !== stage.world.n || !rb.at || !stage.world.robots.includes(rb)) return;
  const z = stage.cam.z,
    [sx, sy] = onScreen(rb.at[0], rb.at[1]),
    hue = hueOf(rb);
  // Their way and the ring once more, over everything and faint: what of them lies behind a desk or a wall shows
  // through it a little. (The light version: its floor and its people are one picture, so they are drawn only here,
  // in full.)
  g.globalAlpha = LQ ? 1 : 0.45;
  way(g, rb, z, onScreen);
  if (!seated(rb)) ring(g, sx, sy, z, Math.max(1.5, 2.2 * z), hue);
  g.globalAlpha = 1;
  // the plate over the head (over a teacher's name, where there is one): who, and what they are doing
  const named = (rb.me || (SHOW_TEACHER_NAMES && (rb.lessonTeacher || (rb.teacher && rb.realName)))) && rb.person,
    whoIs = rb.staff ? rb.staff.name : rb.worker || named ? rb.person : rb.teacher ? "Учитель" : "Студент",
    here = stage.world.L.byId[rb.room],
    to = rb.place && stage.world.L.byId[rb.place.room];
  const does =
    rb.moving && to && to.name && (!here || to.name !== here.name)
      ? `идёт в ${to.name}`
      : rb.moving
        ? "идёт"
        : rb.lesson
          ? "на уроке"
          : rb.sitAt
            ? "сидит"
            : here && here.name
              ? here.name
              : "";
  const text = named ? does : does ? `${whoIs} · ${does}` : whoIs;
  if (!text) return;
  const f = 12,
    nameH = named ? Math.min(13, Math.max(9, 10 * z)) * 1.8 + 5 : 0,
    h = f * 1.9,
    d = f * 0.5;
  g.font = font(600, f);
  g.textAlign = "left";
  g.textBaseline = "middle";
  const w = g.measureText(text).width + f * 1.5 + d + f * 0.45,
    x = Math.round(Math.max(6, Math.min(stage.W - w - 6, sx - w / 2))),
    y = Math.round(sy - overHead(rb) * z - 8 - nameH - h / 2);
  g.fillStyle = "rgba(8, 16, 38, .18)";
  g.beginPath();
  g.roundRect(x - 1, y + 1.5, w + 2, h + 2, h / 2 + 1);
  g.fill();
  g.fillStyle = rgba(mixRgb(INK, hue, 0.12), 0.94);
  g.beginPath();
  g.roundRect(x, y, w, h, h / 2);
  g.fill();
  g.fillStyle = rgba(mixRgb(hue, WHITE, 0.2));
  g.beginPath();
  g.arc(x + f * 0.75 + d / 2, y + h / 2, d / 2, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#ffffff";
  g.fillText(text, x + f * 0.75 + d + f * 0.45, y + h / 2 + 0.5);
}
