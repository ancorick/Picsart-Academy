// @ts-nocheck
// The white robots (everyone, features.js whiteRobots; else floor.js's worker "master" only): which of their pictures is
// shown now, for both maps (paint.js, gl/people.js). It is rendered from its 3D model (robots/master3d: tools/walk.py, tools/to_site.py) from
// eight sides, in each standing and at eight moments of a walk. The side is the way it goes on the floor as the camera
// is turned now, the moment is by how far it has gone, not by the clock: a foot put down stays at its point of the
// floor. Its sway and the rise and fall of its body are in the pictures. It stands turned the way it was walking, a
// lesson's teacher towards the class. Sitting, at a table or at ease on a sofa, it looks along the tiles, so it has these
// pictures from the four slanting sides only; and one with a cup in hand from each side.
import { PX, ROBOT_H, VC, VS } from "../office/projection";
import { FEATURES } from "../config/features";
/** Is this person drawn as the white robot? */
export const isWhite = rb => FEATURES.whiteRobots || rb.sprite === "master";

// (from the way to the camera, by eighths of a turn towards the right of the screen)
const SIDES = ["front", "front-right", "right", "back-right", "back", "back-left", "left", "front-left"];
const FRAMES = 8;
/** Every picture of its walk, by name (house-pieces.js), and those of its other poses. */
export const MASTER = SIDES.flatMap(s => [
  `master3d-${s}-stand`,
  ...Array.from({ length: FRAMES }, (_, k) => `master3d-${s}-walk${k}`),
]);
export const POSES = [
  ...SIDES.map(s => `master3d-${s}-coffee`),
  ...["sit", "sofa"].flatMap(p => SIDES.filter((_, k) => k % 2).map(s => `master3d-${s}-${p}`)),
];
// The pictures' scale: the robot itself is TALL of their pixels high, ROBOT_H on screen, whatever room a picture has
// round it for a leg or an arm put out. A cycle of the walk (two steps) goes on by CYCLE of their pixels (walk.py:
// STRIDE 0.8 of the helmet's height, 181.3 pixels), which is STRIDE tiles of the floor.
const TALL = 465,
  CYCLE = 0.8 * 181.3,
  STRIDE = (CYCLE * ROBOT_H) / TALL / (PX * Math.SQRT2);
const EIGHTH = Math.PI / 4,
  HOLD = EIGHTH * 0.72, // a side is kept until the way is this far from its middle (half an eighth: at once, flickering)
  TURN = 0.16, // tiles: it turns to a new way over about so much of it, side by side, not at once
  SEAT = 0.84, // (sitting, smaller and lifted onto the seat, as v1's people)
  LIFT = 9,
  STEP = 70, // ms: standing, it turns round side by side, one in so long
  JUMP = 1; // tiles: gone so far since the last frame, it was put there, or was off the screen: not walked
const near = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)); // the same angle, -PI..PI

// the way someone put somewhere looks, by the plan's marks (flip: along i, back: to the minus side)
const facing = p => (p.flip ? (p.back ? Math.PI : 0) : ((p.back ? -1 : 1) * Math.PI) / 2);
// a way on the floor as the camera is turned: from the one to the camera, towards the right of the screen
function onScreen(way) {
  const x = Math.cos(way),
    y = Math.sin(way),
    u = x * VC - y * VS,
    v = x * VS + y * VC;
  return Math.atan2(u - v, u + v);
}

/**
 * The robot's picture now: its name, the one of the same side to show while that is not loaded, how high on the screen
 * a picture of `h` pixels is, and how far up it is lifted. Asked at every frame it is drawn at: how far it has gone is
 * counted here.
 * @param {any} rb
 * @returns {{ name: string, stand: string, height: (h: number) => number, lift: number, seated: boolean }}
 */
export function masterPose(rb) {
  const m = rb.walk3d || (rb.walk3d = { i: rb.i, j: rb.j, way: null, gone: 0, side: 0, on: false, at: 0 });
  const di = rb.i - m.i,
    dj = rb.j - m.j,
    d = Math.hypot(di, dj),
    seat = rb.moving ? rb.scoot : rb.sitAt,
    first = m.way === null;
  m.i = rb.i;
  m.j = rb.j;
  const scale = seat ? SEAT : 1,
    height = h => (scale * ROBOT_H * h) / TALL;
  if (seat) {
    // (at a chair it faces its table; on the way along a bench it sits on it, facing its table)
    m.on = false;
    m.way = facing(seat);
    m.side = (2 * Math.round((onScreen(m.way) / EIGHTH - 1) / 2) + 9) % 8;
    const at = `master3d-${SIDES[m.side]}-`;
    return { name: at + (seat.sofa ? "sofa" : "sit"), stand: `${at}stand`, height, lift: LIFT, seated: true };
  }
  if (rb.moving) {
    // (it sets off from the moment its feet pass each other, the nearest to standing)
    if (!m.on) m.gone = STRIDE / 4;
    m.on = true;
    if (d > 1e-5 && d < JUMP) {
      const to = Math.atan2(dj, di);
      m.way = first ? to : near(m.way + near(to - m.way) * (1 - Math.exp(-d / TURN)));
      m.gone = (m.gone + d) % STRIDE;
    }
  } else {
    m.on = false;
    const p = rb.place;
    if (p && (p.front || p.stay)) m.way = facing(p);
    else if (first && rb.flip !== undefined) m.way = facing(rb);
  }
  if (m.way !== null) {
    const a = onScreen(m.way);
    if (Math.abs(near(a - m.side * EIGHTH)) > HOLD) {
      const to = (Math.round(a / EIGHTH) + 8) % 8,
        now = performance.now();
      if (m.on || first) m.side = to;
      else if (now - m.at > STEP) {
        m.side = (m.side + (near((to - m.side) * EIGHTH) > 0 ? 1 : 7)) % 8;
        m.at = now;
      }
    }
  }
  const at = `master3d-${SIDES[m.side]}-`,
    stand = `${at}stand`;
  return {
    name: m.on
      ? `${at}walk${Math.floor((m.gone / STRIDE) * FRAMES + 0.5) % FRAMES}`
      : rb.cup && FEATURES.whiteRobots
        ? `${at}coffee`
        : stand,
    stand,
    height,
    lift: 0,
    seated: false,
  };
}
