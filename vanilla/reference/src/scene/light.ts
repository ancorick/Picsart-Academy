// @ts-nocheck
// The light of an hour of the day (Yerevan time): how bright the windows' light lies on the floor (sun, 0..1) and the
// tint over the whole picture (null by day: none), between the hours below.

/** @type {[number, number[], number][]}  [minute of the day, tint (multiplied over the picture), sun] */
const HOURS = [
  [0, [190, 200, 236], 0],
  [330, [190, 200, 236], 0],
  [420, [234, 236, 241], 0.55],
  [540, [255, 255, 255], 1],
  [960, [255, 255, 255], 1],
  [1080, [255, 255, 255], 0.85],
  [1170, [240, 242, 247], 0.35],
  [1230, [216, 221, 239], 0.08],
  [1290, [190, 200, 236], 0],
  [1440, [190, 200, 236], 0],
];

/**
 * @param {number} m  the minute of the day, 0..1440
 * @returns {{ sun: number, tint: string | null }}
 */
export function lightAt(m) {
  let k = 1;
  while (k < HOURS.length - 1 && HOURS[k][0] <= m) k++;
  const [m0, c0, s0] = HOURS[k - 1],
    [m1, c1, s1] = HOURS[k],
    t = Math.max(0, Math.min(1, (m - m0) / (m1 - m0)));
  const c = c0.map((v, i) => Math.round(v + (c1[i] - v) * t));
  return { sun: s0 + (s1 - s0) * t, tint: c.every(x => x >= 252) ? null : `rgb(${c.join(",")})` };
}
