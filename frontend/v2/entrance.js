// The hall's south wall by Study Place, for v2's first floor, as the user drew it (sizes in metres; the wall's inner
// face at y 19.49 m, Study Place's open edge at x 21.75 m):
// - the main entrance: an opening in the wall (x 17.9..18.75 m, 2.12 m high) with a glass door in a black steel frame
//   standing in it, a long handle on both faces; the wall goes on over it while it stands that high;
// - the white column beside it against the wall (x 18.83..19.49 m, 0.5 m deep), as tall as the wall;
// - a glass board in place of the white board on wheels: a pane of glass in a thin black frame (0.8..1.9 m up)
//   between two black steel uprights on feet, a little out from the wall, parallel to it.
// Every piece is one whole object; the board's two stands lie wholly beyond the glass's ends, so they sort apart.
import { boxMesh } from "./stairs.js";
import { pane } from "./glass.js";

const WALL = 19.6,
  FACE = 19.49,
  DOOR = [17.9, 18.75],
  DOOR_H = 2.12,
  COLUMN = [18.83, 19.49, FACE - 0.5, FACE];
const BOARD = { x0: 20.0, x1: 21.55, y: FACE - 0.45, z0: 0.8, z1: 1.9, foot: 0.28 };
const STEEL = [24, 24, 27],
  GLASS = [168, 190, 198];

export function makeEntrance(M) {
  const T = v => v * M;
  let boxes = [];
  const B = (x0, x1, y0, y1, z0, z1, rgb, extra = {}) =>
    boxes.push({
      b: [
        T(Math.min(x0, x1)),
        T(Math.min(y0, y1)),
        T(Math.max(x0, x1)),
        T(Math.max(y0, y1)),
        T(Math.min(z0, z1)),
        T(Math.max(z0, z1)),
      ],
      rgb,
      ...extra,
    });
  const whole = () => {
    const p = boxMesh(boxes);
    boxes = [];
    return p;
  };
  const solids = [],
    blockers = [];
  const block = (x0, x1, y0, y1) =>
    blockers.push({ ci: T((x0 + x1) / 2), cj: T((y0 + y1) / 2), L: T(x1 - x0), D: T(y1 - y0) });

  // the door: an opening cut in the wall (doorLine, app.js), a glass leaf in a black steel frame standing in it (a
  // pane: the frame round it, the kick rail, a rail across, the long handle on both faces), the wall going on over it
  // (lintel) while it stands up to there
  {
    const [a, b] = DOOR;
    solids.push(
      pane(M, {
        ax: 1,
        c: WALL,
        lo: a,
        hi: b,
        t: 0.05,
        z1: DOOR_H,
        n: [0, 1],
        zMax: DOOR_H,
        tint: "#b9cdd4",
        alpha: 0.55,
        bottom: 0.1,
        topRail: 0.06,
        topFrom: 0,
        ends: 0.06,
        rails: [[1.02, 1.06]],
        handles: [{ u: b - 0.16, z0: 0.75, z1: 1.55 }],
      }),
    );
  }

  // the board: the glass in its thin black frame (a pane, 0.8..1.9 m up), the two stands beyond its ends
  {
    const { x0, x1, y, z0, z1, foot } = BOARD;
    solids.push(
      pane(M, {
        ax: 1,
        c: y,
        lo: x0,
        hi: x1,
        z0,
        z1,
        t: 0.012,
        tint: "#cfe4ea",
        alpha: 0.5,
        bottom: 0.025,
        topRail: 0.025,
        topFrom: 0,
        ends: 0.025,
      }),
    );
    for (const [u0, u1] of [
      [x0 - 0.045, x0 - 0.005],
      [x1 + 0.005, x1 + 0.045],
    ]) {
      const m = (u0 + u1) / 2;
      B(u0, u1, y - 0.02, y + 0.02, 0.075, 2.0, STEEL); // the upright
      B(m - 0.02, m + 0.02, y - foot, y + foot, 0.045, 0.075, STEEL); // the foot across
      for (const s of [-1, 1])
        B(m - 0.018, m + 0.018, y + s * (foot - 0.04) - 0.02, y + s * (foot - 0.04) + 0.02, 0, 0.045, [40, 40, 44]); // its castors
      solids.push(whole());
    }
    block(x0 - 0.05, x1 + 0.05, y - foot, y + foot);
  }

  return {
    solids,
    blockers,
    column: COLUMN,
    board: BOARD,
    doorLine: [T(DOOR[0]), T(DOOR[1]), T(WALL)],
    lintel: [DOOR[0], DOOR[1], DOOR_H],
  };
}
