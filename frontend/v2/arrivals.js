// A lesson's students coming in (FEATURES.arrivals): while they are on their way to its room, its doorways are lit (a
// warm light falls out of them onto the floor). A lesson found going on when the map opens (its people put in place at
// once) shows nothing. app.js's state: state.js.
import { app } from "./state.js";
import { px } from "./projection.js";
import { FEATURES } from "./features.js";

const FADE = 600; // ms the light comes and goes in
// room name -> { coming: seen on their way, done: when all were in, light: 0..1 }
const rooms = new Map();
let lastAt = 0;

/** who of a lesson's students is in its room (sat or standing still), of how many (the shown floor) */
function countOf(room) {
  let all = 0,
    inside = 0;
  for (const rb of app.world.robots) {
    if (rb.lesson !== room || rb.lessonTeacher || rb.ghost || rb.absent || rb.gone) continue;
    all++;
    const r = app.world.L.byId[rb.room];
    if (!rb.moving && r && r.name === room) inside++;
  }
  return { all, inside };
}

/** Once a frame, before the floor is drawn: the rooms' counts and their lights. @param {number} now ms */
function update(now) {
  const dt = Math.min(100, now - (lastAt || now));
  lastAt = now;
  const live = app.world.live || new Map();
  for (const room of live.keys()) if (!rooms.has(room)) rooms.set(room, { coming: false, done: 0, light: 0, n: null });
  for (const [room, s] of rooms) {
    s.n = live.has(room) ? countOf(room) : null;
    const on = !!s.n && s.n.all > 0 && s.n.inside < s.n.all;
    if (on) {
      s.coming = true;
      s.done = 0;
    } else if (s.coming && s.n && !s.done) s.done = now;
    const lit = on && s.coming;
    s.light = Math.max(0, Math.min(1, s.light + ((lit ? 1 : -1) * dt) / FADE));
    if (!s.n && s.light === 0) rooms.delete(room);
  }
}

/** The doorways' light, on the floor (camera space; after the ground, before what stands). @param {number} t seconds */
export function drawDoorLights(t) {
  if (!FEATURES.arrivals || !app.world) return;
  update(performance.now());
  const g = app.ctx,
    M = app.M;
  for (const [room, s] of rooms) {
    if (s.light <= 0) continue;
    const a = s.light * (0.8 + 0.2 * Math.sin(t * 2.4));
    for (const r of app.world.L.rooms) {
      if (r.name !== room) continue;
      for (const d of r.doors) {
        if (d.open) continue;
        const half = d.w || 1,
          n = { j0: [0, -1], j1: [0, 1], i0: [-1, 0], i1: [1, 0] }[d.side];
        if (!n) continue;
        // the door's middle on the wall line, and along the wall
        const c =
          d.side[0] === "j"
            ? [r.i0 + d.at, d.side === "j0" ? r.j0 : r.j0 + r.d]
            : [d.side === "i0" ? r.i0 : r.i0 + r.w, r.j0 + d.at];
        const u = [Math.abs(n[1]), Math.abs(n[0])],
          IN = 0.35 * M,
          OUT = 1.1 * M;
        const P = (along, out) => px(c[0] + u[0] * along + n[0] * out, c[1] + u[1] * along + n[1] * out, 0);
        const q = [P(-half, -IN), P(half, -IN), P(half * 1.25, OUT), P(-half * 1.25, OUT)],
          from = P(0, -IN),
          to = P(0, OUT),
          door = (IN / (IN + OUT)).toFixed(3);
        const grad = g.createLinearGradient(from[0], from[1], to[0], to[1]);
        grad.addColorStop(0, `rgba(255, 214, 140, ${(0.3 * a).toFixed(3)})`);
        grad.addColorStop(+door, `rgba(255, 214, 140, ${(0.72 * a).toFixed(3)})`);
        grad.addColorStop(1, "rgba(255, 214, 140, 0)");
        g.beginPath();
        q.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.closePath();
        g.fillStyle = grad;
        g.fill();
      }
    }
  }
}
