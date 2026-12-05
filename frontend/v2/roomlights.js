// @ts-check
// The rooms' light in the evening (FEATURES.roomLights). As the day darkens (light.js) the lights go on room after room
// in a wave across the floor, and at the day's end they go out the same way. A lit room: a warm light on its floor, the
// stronger the darker the hour. It is painted on the floor, under everything that stands on it (building.js: after the
// floor, before the walls, the furniture and the people), so nothing is cut by it and no wall is painted over. Not the
// closed rooms (they are under a roof). The hour is the one shown (the time button, else now). With "reduce motion" the
// lights are just on or off.
import { FEATURES } from "./features.js";
import { app } from "./state.js";
import { px, depth } from "./projection.js";

const calm = matchMedia("(prefers-reduced-motion: reduce)"),
  ON = 1155, // the minute of the day the lights go on (19:15) …
  OFF = 1320, // … and out (22:00)
  GAP = 110, // ms between a room and the next
  TIME = 700, // ms a room's light takes to come or go
  WARM = "rgb(255, 196, 112)",
  CLOSED = /staff only|storage/i;
/** @typedef {{ rects: number[][], holes: number[][], ci: number, cj: number, lv: number, from: number, to: number,
 *   at: number }} Room */
/** @type {WeakMap<object, { on: boolean, shown: number, last: number, rooms: Room[] }>} */
const floors = new WeakMap();

function stateOf(w) {
  let st = floors.get(w);
  if (st) return st;
  /** @type {Map<string, Room>} */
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
    // (the rooms that stand inside this one's floor, the glass rooms in the hall, have their own lamps: holes in its
    // light, so their floors are not lit twice)
    for (const o of by.values())
      if (o !== g)
        for (const q of o.rects)
          if (g.rects.some(r => q[0] >= r[0] - 0.1 && q[1] >= r[1] - 0.1 && q[2] <= r[2] + 0.1 && q[3] <= r[3] + 0.1))
            g.holes.push(q);
  }
  floors.set(w, (st = { on: false, shown: 0, last: 0, rooms: [...by.values()] }));
  return st;
}
/**
 * A floor's outline added to the path. @param {CanvasRenderingContext2D} c @param {number[]} r [x0, y0, x1, y1] (tiles)
 * @param {boolean} back the other way round (a hole in what is filled)
 */
function outline(c, [x0, y0, x1, y1], back) {
  const pts = [px(x0, y0), px(x1, y0), px(x1, y1), px(x0, y1)];
  if (back) pts.reverse();
  pts.forEach(([x, y], n) => (n ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}
const ease = p => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - (1 - p) * (1 - p) * (1 - p));

/**
 * Once a frame, on the floor just painted (the camera's canvas): the lit rooms' light.
 * @param {number} minute the minute of the day shown @param {number} sun how bright the day is, 0..1 (light.js)
 * @param {boolean} coming the floor being built now (intro.js): no light on it yet
 */
export function roomLights(minute, sun, coming) {
  if (!FEATURES.roomLights || !app.world) return;
  const now = performance.now(),
    st = stateOf(app.world),
    dt = st.last ? Math.min(100, now - st.last) : 0,
    on = minute >= ON && minute < OFF;
  st.last = now;
  st.shown = coming ? 0 : Math.min(1, st.shown + dt / 600);
  if (on !== st.on && !coming) {
    st.on = on;
    // the wave: from the far rooms to the near ones as the camera stands now
    const order = [...st.rooms].sort((a, b) => depth(a.ci, a.cj) - depth(b.ci, b.cj));
    order.forEach((g, k) => {
      g.from = g.lv;
      g.to = on ? 1 : 0;
      g.at = now + (calm.matches ? 0 : k * GAP);
    });
  }
  // how strong the light is on the floor: the darker the hour, the more it shows
  const dark = Math.max(0, Math.min(1, (0.62 - sun) / 0.62)),
    power = (0.13 + 0.17 * dark) * st.shown;
  let any = false;
  for (const g of st.rooms) {
    if (g.lv !== g.to && now >= g.at) {
      const p = calm.matches ? 1 : (now - g.at) / TIME;
      g.lv = p >= 1 ? g.to : g.from + (g.to - g.from) * ease(p);
    }
    if (g.lv > 0.005) any = true;
  }
  if (!any || power <= 0) return;
  const c = app.ctx;
  c.save();

  c.fillStyle = WARM;
  for (const g of st.rooms) {
    if (g.lv <= 0.005) continue;
    c.globalAlpha = power * g.lv;
    c.beginPath();
    for (const r of g.rects) outline(c, r, false);
    for (const r of g.holes) outline(c, r, true);
    c.fill("nonzero");
  }
  c.restore();
}
