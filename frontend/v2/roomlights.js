// @ts-check
// The rooms' light in the evening (FEATURES.roomLights). As the day darkens (light.js) the lights go on room after room
// in a wave across the floor, each lamp a little too bright for a moment and settling; at the day's end they go out
// the same way. A lit room: a warm light over its floor and the walls behind it, the stronger the darker the hour
// (drawn over the hour's tint, building.js). Not the closed rooms. The hour is the one shown (the time button, else
// now). With "reduce motion" the lights are just on or off.
import { FEATURES } from "./features.js";
import { app } from "./state.js";
import { px, depth, ZPX } from "./projection.js";

const calm = matchMedia("(prefers-reduced-motion: reduce)"),
  ON = 1155, // the minute of the day the lights go on (19:15) …
  OFF = 1320, // … and out (22:00)
  GAP = 130, // ms between a room and the next
  TIME = 520, // ms a room's light takes to come (a third of it to go)
  WARM = "rgb(255, 205, 140)",
  CLOSED = /staff only|storage/i;
/** @type {WeakMap<object, { on: boolean, rooms: { rects: number[][], holes: number[][], ci: number, cj: number, lv: number, from: number,
 *   to: number, at: number }[] }>} */
const floors = new WeakMap();
let shown = 0, // (0 while a floor is being built, then coming: intro.js)
  last = 0;

function stateOf(w) {
  let st = floors.get(w);
  if (st) return st;
  /** @type {Map<string, any>} */
  const by = new Map();
  for (const r of w.L.rooms) {
    if (CLOSED.test(`${r.caption || r.plan || ""} ${r.name || ""}`)) continue;
    const key = r.name || r.id;
    let g = by.get(key);
    if (!g) by.set(key, (g = { rects: [], holes: [], ci: 0, cj: 0, lv: 0, from: 0, to: 0, at: 0 }));
    g.rects.push([r.i0, r.j0, r.i0 + r.w, r.j0 + r.d]);
  }
  for (const g of by.values()) {
    g.ci = g.rects.reduce((s, r) => s + (r[0] + r[2]) / 2, 0) / g.rects.length;
    g.cj = g.rects.reduce((s, r) => s + (r[1] + r[3]) / 2, 0) / g.rects.length;
  }
  // (the rooms that stand inside another room's floor, the glass rooms in the hall: holes in its light)
  for (const g of by.values()) {
    g.holes = [];
    for (const o of by.values())
      if (o !== g)
        for (const q of o.rects)
          if (g.rects.some(r => q[0] >= r[0] - 0.1 && q[1] >= r[1] - 0.1 && q[2] <= r[2] + 0.1 && q[3] <= r[3] + 0.1))
            g.holes.push(q);
  }
  floors.set(w, (st = { on: false, rooms: [...by.values()] }));
  return st;
}
/**
 * A room's floor and the walls behind it, added to the path: the floor's outline with its far corners a wall's height
 * up. @param {CanvasRenderingContext2D} c @param {number[]} r [x0, y0, x1, y1] (tiles) @param {number} up
 * @param {boolean} back the other way round (a hole in what is filled)
 */
function outline(c, [x0, y0, x1, y1], up, back) {
  const pts = [px(x0, y0), px(x1, y0), px(x1, y1), px(x0, y1)],
    top = pts.reduce((m, p, n) => (p[1] < pts[m][1] ? n : m), 0),
    a = pts[(top + 3) % 4],
    b = pts[top],
    d = pts[(top + 1) % 4],
    low = pts[(top + 2) % 4],
    line = [
      [a[0], a[1]],
      [a[0], a[1] - up],
      [b[0], b[1] - up],
      [d[0], d[1] - up],
      [d[0], d[1]],
      [low[0], low[1]],
    ];
  if (back) line.reverse();
  line.forEach(([x, y], n) => (n ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}
// a lamp coming on: past its light and back (it ends on 1)
const lamp = p => (p >= 1 ? 1 : 1 - Math.exp(-4.2 * p) * Math.cos(2.5 * Math.PI * p));

/**
 * Once a frame, over the hour's tint: the lit rooms' light.
 * @param {number} minute the minute of the day shown @param {number} sun how bright the day is, 0..1 (light.js)
 * @param {boolean} going a floor being built now (intro.js): no light yet
 * @param {number} wallH the walls' height (tiles)
 */
export function roomLights(minute, sun, going, wallH) {
  if (!FEATURES.roomLights || !app.world) return;
  const now = performance.now(),
    dt = last ? Math.min(100, now - last) : 0,
    st = stateOf(app.world),
    on = minute >= ON && minute < OFF;
  last = now;
  shown = going ? 0 : Math.min(1, shown + dt / 500);
  if (on !== st.on && !going) {
    st.on = on;
    // the wave: from the far rooms to the near ones as the camera stands now
    const order = [...st.rooms].sort((a, b) => depth(a.ci, a.cj) - depth(b.ci, b.cj));
    order.forEach((g, k) => {
      g.from = g.lv;
      g.to = on ? 1 : 0;
      g.at = now + (calm.matches ? 0 : k * GAP);
    });
  }
  // how strong a lamp's light is on the picture: the darker the hour, the more it shows
  const dark = Math.max(0, Math.min(1, (0.62 - sun) / 0.62)),
    power = (0.2 + 0.3 * dark) * shown;
  let any = false;
  for (const g of st.rooms) {
    if (g.lv !== g.to && now >= g.at) {
      const p = (now - g.at) / (g.to ? TIME : TIME / 3);
      g.lv = calm.matches || p >= 1 ? g.to : g.to ? g.from + (1 - g.from) * lamp(p) : g.from * (1 - p);
    }
    if (g.lv > 0.01) any = true;
  }
  if (!any || power <= 0) return;
  const c = app.ctx,
    [k, e, f] = app.base,
    up = wallH * ZPX;
  c.save();
  c.setTransform(k, 0, 0, k, e, f);
  c.globalCompositeOperation = "overlay";
  c.fillStyle = WARM;
  for (const g of st.rooms) {
    if (g.lv <= 0.01) continue;
    c.globalAlpha = Math.min(0.6, power * g.lv);
    c.beginPath();
    for (const r of g.rects) outline(c, r, up, false);
    // (a room standing in this one has its own lamp: not lit twice)
    for (const r of g.holes) outline(c, r, up, true);
    c.fill("nonzero");
  }
  c.restore();
}
