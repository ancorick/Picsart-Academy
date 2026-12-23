// @ts-nocheck
// A closed room under a roof (FEATURES.roofs): the lid over a Staff Only room drawn as a seamed metal roof (a field of
// slate with standing seams across its shorter side, a paler flashing round it), the padlock on it as before; it was a
// plain grey block, which read as a room not drawn yet.
import { FEATURES } from "../../config/features";

export const ROOFS = FEATURES.roofs;
// the lid's own colour: the flashing round the field (the plain block's grey without the roof)
export const LID = ROOFS ? "#99a2b1" : "#8b8e93";
const FIELD = "#6f7989",
  SEAM = 0.62, // metres between the seams
  RIM = 0.16; // metres of flashing round the field

/**
 * The roof on a box's top: what is painted over its plain top face.
 * @param {(x: number, y: number, z?: number) => number[]} px the projection
 * @param {number[]} b the box's footprint [x0, y0, x1, y1] (tiles) @param {number} z its top (tiles)
 * @param {number} M tiles per metre @param {number} PX pixels per tile
 * @returns {{ path: Path2D, fill?: string, stroke?: string, lw?: number }[]}
 */
export function roofParts(px, [x0, y0, x1, y1], z, M, PX) {
  const rim = Math.min(RIM * M, (x1 - x0) / 6, (y1 - y0) / 6),
    a = x0 + rim,
    b = y0 + rim,
    c = x1 - rim,
    d = y1 - rim;
  const field = new Path2D(),
    edge = new Path2D();
  [
    [a, b],
    [c, b],
    [c, d],
    [a, d],
  ].forEach(([i, j], k) => {
    const [x, y] = px(i, j, z);
    if (k) field.lineTo(x, y);
    else field.moveTo(x, y);
  });
  field.closePath();
  edge.addPath(field);
  // the seams: across the shorter side, evenly along the longer one; each a pale line with a dark one beside it (its
  // shade), so it stands up from the sheet
  const alongX = c - a >= d - b,
    len = alongX ? c - a : d - b,
    n = Math.max(2, Math.round(len / (SEAM * M))),
    light = new Path2D(),
    dark = new Path2D(),
    off = 0.045 * M;
  for (let k = 1; k < n; k++) {
    const u = (alongX ? a : b) + (len * k) / n;
    for (const [path, w] of /** @type {[Path2D, number][]} */ ([
      [light, u],
      [dark, u + off],
    ])) {
      const p = alongX ? px(w, b, z) : px(a, w, z),
        q = alongX ? px(w, d, z) : px(c, w, z);
      path.moveTo(p[0], p[1]);
      path.lineTo(q[0], q[1]);
    }
  }
  const lw = 0.04 * M * PX;
  return [
    { path: field, fill: FIELD },
    { path: dark, stroke: "rgba(22, 30, 48, .3)", lw },
    { path: light, stroke: "rgba(255, 255, 255, .34)", lw },
    { path: edge, stroke: "rgba(22, 30, 48, .35)", lw: lw * 0.8 },
  ];
}
