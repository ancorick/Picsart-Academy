// @ts-check
// Small life on the map (FEATURES.life): steam rising now and then over the kitchen's kettle and coffee press, the
// plants swaying a little, the screens of the open laptops lit for the person at them (seen past their back).
import { FEATURES, LQ } from "./features.js";
import { px, depth } from "./projection.js";

export const LIFE = FEATURES.life;

/**
 * How far a plant leans now: the shift on the screen per unit of height over its pot (each plant in its own time).
 * @param {number} seed @param {number} t seconds
 */
export function swayOf(seed, t) {
  if (!LIFE || LQ) return 0; // (the light version: all still)
  const p = seed * 1.7;
  return 0.028 * Math.sin(t * 1.25 + p) + 0.01 * Math.sin(t * 2.9 + p * 2.3);
}

/**
 * Steam over a hot thing at (x, y, z) metres: a shape of its own drawn afresh every frame, in its place in the order.
 * It rises most of the time, and stops for a little while now and then (the kettle cooling), each one in its own time.
 * @param {{ x: number, y: number, z: number }} at @param {number} M tiles per metre @param {number} seed
 */
export function steamOver({ x, y, z }, M, seed = 1) {
  const T = v => v * M,
    H = 0.42;
  const fp = [T(x - 0.08), T(x + 0.08), T(y - 0.08), T(y + 0.08), T(z), T(z + H)];
  return {
    kind: "custom",
    steam: true,
    fp,
    at: [T(x), T(y)],
    build(/** @type {any} */ V) {
      const b = V.px(T(x), T(y), T(z)),
        top = V.px(T(x), T(y), T(z + H)),
        rise = b[1] - top[1],
        w = rise * 0.22;
      const draw = (/** @type {CanvasRenderingContext2D} */ g) => {
        if (LQ) return;
        const t = performance.now() / 1000,
          on = Math.min(1, Math.max(0, Math.sin(t * 0.13 + seed * 2.4) * 2 + 1.3));
        if (on <= 0) return;
        // (white puffs with a faint grey rim: plain white was lost on the pale floor behind them)
        g.fillStyle = "#ffffff";
        g.strokeStyle = "#8f9bb0";
        g.lineWidth = Math.max(0.15, w * 0.12);
        for (let k = 0; k < 4; k++) {
          const p = (t * 0.3 + k / 4 + seed * 0.13) % 1;
          g.globalAlpha = 0.6 * on * Math.sin(Math.PI * p);
          g.beginPath();
          g.arc(
            b[0] + Math.sin(t * 1.7 + k * 2.1 + seed) * w * p,
            b[1] - rise * p,
            w * (0.3 + 0.7 * p),
            0,
            Math.PI * 2,
          );
          g.fill();
          g.globalAlpha *= 0.45;
          g.stroke();
        }
        g.globalAlpha = 1;
      };
      return {
        d: V.depth(T(x), T(y)),
        bb: [b[0] - 2 * w, top[1] - 2 * w, b[0] + 2 * w, b[1] + 2],
        fp,
        parts: [{ draw }],
      };
    },
  };
}

const SCREEN = "#3e5c84"; // laptop.js's screen
/**
 * An open laptop's screen lit (drawn before the person sitting at it, so they stand in front of it): only while its
 * face is towards the camera. Now and then it brightens for a moment (the picture on it changes).
 * @param {CanvasRenderingContext2D} g @param {any} l a laptop (tables.js) @param {number} t seconds
 */
export function screenGlow(g, l, t) {
  if (!LIFE || LQ) return;
  // (the laptops of a table: their pieces; those of a whole desk drawn otherwise have none, and stay as they are)
  if (l.screen === undefined) l.screen = (l.parts || []).find(q => q.role === "front" && q.c === SCREEN) || null;
  const p = l.screen;
  if (!p || !p.facing) return;
  const [x0, y0, x1, y1, z0, z1] = p.b,
    n = p.facing,
    cx = (x0 + x1) / 2,
    cy = (y0 + y1) / 2;
  if (depth(cx + n[0], cy + n[1]) <= depth(cx, cy)) return; // its back to the camera
  const pts = n[1]
    ? [x0, x1, x1, x0].map((x, k) => [x, n[1] > 0 ? y1 : y0, k < 2 ? z0 : z1])
    : [y0, y1, y1, y0].map((y, k) => [n[0] > 0 ? x1 : x0, y, k < 2 ? z0 : z1]);
  const ph = (l.at[0] * 7.1 + l.at[1] * 3.7) % 6.28;
  let a = 0.4 + 0.12 * Math.sin(t * 1.7 + ph);
  if (Math.sin(t * 0.9 + ph * 3) > 0.985) a += 0.25;
  g.beginPath();
  pts.forEach(([i, j, z], k) => {
    const [sx, sy] = px(i, j, z);
    if (k) g.lineTo(sx, sy);
    else g.moveTo(sx, sy);
  });
  g.closePath();
  g.fillStyle = `rgba(170, 210, 255, ${a.toFixed(3)})`;
  g.fill();
}
