// @ts-nocheck
// Colours: a shade of a "#rrggbb" for a lit or a shaded face, and a colour as [r, g, b] to mix and to write out.

const shades = new Map();
/**
 * "#rrggbb" made k times as bright (k under 1: darker), as an "rgb(...)"; kept, the same few are asked all the time.
 * @param {string} hex  @param {number} k
 * @returns {string}
 */
export const shade = (hex, k) => {
  const key = hex + k;
  let v = shades.get(key);
  if (v) return v;
  const n = parseInt(hex.slice(1, 7), 16),
    f = x => Math.max(0, Math.min(255, Math.round(x * k)));
  v = `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
  shades.set(key, v);
  return v;
};

/**
 * "#rrggbb" as [r, g, b] (anything else: a slate grey).
 * @param {string} [h]
 * @returns {number[]}
 */
export const rgbOf = h =>
  /^#[0-9a-f]{6}$/i.test(h || "") ? [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)) : [148, 163, 184];
/** @param {number[]} a  @param {number[]} b  @param {number} t  0: a .. 1: b */
export const mixRgb = (a, b, t) => a.map((v, k) => Math.round(v + (b[k] - v) * t));
/** @param {number[]} c  @param {number} [a] */
export const rgba = (c, a = 1) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;
