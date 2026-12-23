// @ts-nocheck
// The small map in the corner (on a phone over the buttons): the shown floor's rooms as the camera sees them (turned
// with it), the rooms with a lesson on marked green, and the frame of what is on the screen; a tap or a drag on it
// takes the camera there. It shows only while the whole floor is not on the screen. app.js's state: state.js.
import { stage } from "./stage";
import { px } from "../office/projection";
import { FEATURES } from "../config/features";
import { bothShown } from "./both";

const PAD = 8;
/** @type {HTMLCanvasElement} */
let el = null;
/** @type {CanvasRenderingContext2D} */
let g = null;
let shown = false,
  drawn = "";
// the rooms' outlines in camera space and how they fit the small map, made again when the floor or the turn changes
let kept = { key: "", rooms: [], s: 1, ox: 0, oy: 0 };

export function setupMinimap() {
  if (!FEATURES.minimap) return;
  el = document.createElement("canvas");
  el.className = "minimap";
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", "Мини-карта этажа: нажмите, чтобы перейти туда");
  document.body.append(el);
  g = el.getContext("2d");
  let held = false;
  const go = e => {
    const r = el.getBoundingClientRect();
    stage.camera.stop();
    stage.cam.x = (e.clientX - r.left - kept.ox) / kept.s;
    stage.cam.y = (e.clientY - r.top - kept.oy) / kept.s;
    stage.camera.clampCam();
  };
  el.addEventListener("pointerdown", e => {
    if (!shown) return;
    held = true;
    el.setPointerCapture(e.pointerId);
    go(e);
  });
  el.addEventListener("pointermove", e => held && go(e));
  el.addEventListener("pointerup", () => (held = false));
  el.addEventListener("pointercancel", () => (held = false));
}

// after a frame is drawn (the projection is the shown floor's, turned as the camera is)
export function drawMinimap() {
  if (!el || !stage.view || !stage.world) return;
  const { cam, W, H, HUD } = stage,
    z = cam.z,
    bb = stage.view.bb;
  // what is on the screen, in camera space (the buttons' strip at the bottom left out)
  const v = [cam.x - W / 2 / z, cam.y - H / 2 / z, cam.x + W / 2 / z, cam.y + (H / 2 - HUD) / z];
  // (both floors at once, both.js: no small map of one of them)
  const whole = bothShown() || (v[0] <= bb[0] + 4 && v[1] <= bb[1] + 4 && v[2] >= bb[2] - 4 && v[3] >= bb[3] - 4);
  if (whole === shown) {
    shown = !whole;
    el.classList.toggle("on", shown);
  }
  if (!shown) return;
  const dpr = stage.dpr,
    cw = el.clientWidth,
    ch = el.clientHeight;
  if (el.width !== Math.round(cw * dpr) || el.height !== Math.round(ch * dpr)) {
    el.width = Math.round(cw * dpr);
    el.height = Math.round(ch * dpr);
    drawn = "";
  }
  const key = `${stage.world.n}|${cam.a}|${cw}|${ch}|${bb.join(",")}`;
  if (kept.key !== key) {
    const rooms = stage.world.L.rooms
      .filter(r => r.w > 0 && r.d > 0)
      .map(r => ({
        name: r.name,
        hue: r.tint ? r.tint.slice(0, 7) : "#cfd6e3",
        pts: [
          [r.i0, r.j0],
          [r.i0 + r.w, r.j0],
          [r.i0 + r.w, r.j0 + r.d],
          [r.i0, r.j0 + r.d],
        ].map(([i, j]) => px(i, j, 0)),
      }));
    const s = Math.min((cw - 2 * PAD) / (bb[2] - bb[0]), (ch - 2 * PAD) / (bb[3] - bb[1]));
    kept = {
      key,
      rooms,
      s,
      ox: (cw - s * (bb[2] - bb[0])) / 2 - s * bb[0],
      oy: (ch - s * (bb[3] - bb[1])) / 2 - s * bb[1],
    };
  }
  const live = stage.world.live || new Map();
  const now = `${key}|${v.map(Math.round).join(",")}|${[...live.keys()].join(",")}`;
  if (now === drawn) return;
  drawn = now;
  const { s, ox, oy } = kept;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, cw, ch);
  g.lineJoin = "round";
  for (const r of kept.rooms) {
    g.beginPath();
    r.pts.forEach(([x, y], k) => (k ? g.lineTo(ox + x * s, oy + y * s) : g.moveTo(ox + x * s, oy + y * s)));
    g.closePath();
    g.fillStyle = r.hue;
    g.globalAlpha = 0.9;
    g.fill();
    g.globalAlpha = 1;
    const on = live.has(r.name);
    g.strokeStyle = on ? "#4ade80" : "rgba(22, 35, 59, 0.55)";
    g.lineWidth = on ? 1.6 : 0.7;
    g.stroke();
  }
  // the screen's frame (cut to the small map's edges)
  const x0 = Math.max(1, ox + v[0] * s),
    y0 = Math.max(1, oy + v[1] * s),
    x1 = Math.min(cw - 1, ox + v[2] * s),
    y1 = Math.min(ch - 1, oy + v[3] * s);
  if (x1 > x0 && y1 > y0) {
    g.fillStyle = "rgba(255, 255, 255, 0.16)";
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.strokeStyle = "#ffffff";
    g.lineWidth = 1.6;
    g.strokeRect(x0, y0, x1 - x0, y1 - y0);
  }
}
