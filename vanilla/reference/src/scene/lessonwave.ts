// @ts-nocheck
// A lesson beginning (FEATURES.lessonWave; on its own switch: false there takes just this away): a wave runs along the
// room, its tables, chairs and people hopping one after another from one end to the other, and the room's plate jumps
// as it gets its green "till" tag. Only for a lesson that begins while the map is open (one found going on shows
// nothing), on the floor shown. Drawn as always under a canvas moved up for the moment (building.js). Not with "reduce
// motion".
import { M } from "../office/storeys";
import { stage } from "./stage";
import { FEATURES } from "../config/features";
import { ZPX } from "../office/projection";

const calm = matchMedia("(prefers-reduced-motion: reduce)"),
  RUN = 650, // ms the wave takes from end to end
  HOP = 400, // ms one hop takes
  HIGH = 0.28; // metres
// the floors' lessons as last looked at (world -> the rooms' names), the waves going
const seen = new WeakMap();
/** @type {{ room: string, at: number, rects: number[][], alongX: boolean, lo: number, len: number }[]} */
let waves = [];
let looked = 0;

/** Once a frame: a lesson begun on the floor shown starts its wave. Is one going? */
export function waveTick() {
  const now = performance.now(),
    w = stage.world;
  if (now - looked > 400 && w && w.live) {
    looked = now;
    const had = seen.get(w),
      names = new Set(w.live.keys());
    if (had && FEATURES.lessonWave && !calm.matches)
      for (const room of names) {
        if (had.has(room)) continue;
        const rs = w.L.rooms.filter(r => r.name === room);
        if (!rs.length) continue;
        const x0 = Math.min(...rs.map(r => r.i0)),
          x1 = Math.max(...rs.map(r => r.i0 + r.w)),
          y0 = Math.min(...rs.map(r => r.j0)),
          y1 = Math.max(...rs.map(r => r.j0 + r.d)),
          alongX = x1 - x0 >= y1 - y0;
        waves.push({
          room,
          at: now,
          rects: rs.map(r => [r.i0, r.j0, r.i0 + r.w, r.j0 + r.d]),
          alongX,
          lo: alongX ? x0 : y0,
          len: Math.max(1, alongX ? x1 - x0 : y1 - y0),
        });
      }
    seen.set(w, names);
  }
  if (waves.length) waves = waves.filter(v => now - v.at < RUN + HOP * 1.6);
  return waves.length > 0;
}

// a hop: up and down, then a small one after it (p: 0..1.5 of a hop's time)
const hop = p => (p <= 0 || p >= 1.5 ? 0 : p < 1 ? Math.sin(Math.PI * p) : 0.22 * Math.sin(Math.PI * (p - 1) * 2));

/**
 * How far up (camera pixels) what stands at (i, j) of the floor (tiles) is now, in a wave: 0 for none.
 * @param {number} i @param {number} j
 */
export function waveLift(i, j) {
  const now = performance.now();
  for (const v of waves) {
    if (!v.rects.some(r => i > r[0] + 0.25 && i < r[2] - 0.25 && j > r[1] + 0.25 && j < r[3] - 0.25)) continue;
    const far = ((v.alongX ? i : j) - v.lo) / v.len;
    return hop((now - v.at - far * RUN) / HOP) * HIGH * M * ZPX;
  }
  return 0;
}

/** A room's plate in its lesson's first moment: how big (1: as it is). @param {string} room */
export function wavePlate(room) {
  for (const v of waves)
    if (v.room === room) {
      const p = (performance.now() - v.at) / 520;
      return p >= 1 ? 1 : 1 + 0.32 * Math.exp(-3.5 * p) * Math.sin(2.5 * Math.PI * p);
    }
  return 1;
}
