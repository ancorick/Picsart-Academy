// The small map in the corner (on a phone over the buttons): the shown floor's rooms as the camera sees them (turned with
// it), the rooms with a lesson on marked green, and the frame of what is on the screen; a tap or a drag on it takes the
// camera there. It shows only while the whole floor is not on the screen, and not with both floors.
import { tr } from "../../config/lang";
import { useEffect, useRef } from "react";
import { FEATURES } from "../../config/features";
import type { Vec2 } from "../../config/types";
import type { FloorModel } from "../../office/types";
import { makeTurn, project, setTurn } from "../../view/camera/projection";
import { commands } from "../../view/commands";
import { onFrame, screen } from "../../view/screen";
import { sessionNow } from "../../view/session";

const PAD = 8;

/** Draws itself into el from now on; gives back what ends it. */
function live(el: HTMLCanvasElement, g: CanvasRenderingContext2D): () => void {
  const turn = makeTurn(),
    at: Vec2 = [0, 0],
    /** what is on the screen, camera px (the buttons' strip at the foot left out) */
    seen = new Float64Array(4),
    /** what the drawn one was made of */
    was = new Float64Array(13);
  let shown = false,
    held = false,
    plan: FloorModel | null = null,
    // the rooms' corners in camera px, 8 numbers each, and how they fit into the small map
    corners = new Float64Array(0),
    s = 1,
    ox = 0,
    oy = 0,
    life = -1,
    lessons = "";

  /** Is it all as it was drawn? Remembers what it is now. */
  const same = (k: number, v: number): boolean => {
    if (was[k] === v) return true;
    was[k] = v;
    return false;
  };
  function lay(cw: number, ch: number): void {
    const { bb } = screen,
      rooms = plan!.rooms;
    setTurn(turn, screen.a, plan!.centre);
    if (corners.length !== rooms.length * 8) corners = new Float64Array(rooms.length * 8);
    rooms.forEach((r, k) => {
      for (let c = 0; c < 4; c++) {
        project(turn, r.i0 + (c === 1 || c === 2 ? r.w : 0), r.j0 + (c > 1 ? r.d : 0), 0, at);
        corners[k * 8 + c * 2] = at[0];
        corners[k * 8 + c * 2 + 1] = at[1];
      }
    });
    const w = bb[2]! - bb[0]!,
      h = bb[3]! - bb[1]!;
    s = Math.min((cw - 2 * PAD) / w, (ch - 2 * PAD) / h);
    ox = (cw - s * w) / 2 - s * bb[0]!;
    oy = (ch - s * h) / 2 - s * bb[1]!;
  }
  function draw(cw: number, ch: number, on: ReadonlyMap<string, unknown>): void {
    const { dpr } = screen;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, cw, ch);
    g.lineJoin = "round";
    plan!.rooms.forEach((r, k) => {
      if (r.w <= 0 || r.d <= 0) return;
      g.beginPath();
      for (let c = 0; c < 4; c++) g.lineTo(ox + corners[k * 8 + c * 2]! * s, oy + corners[k * 8 + c * 2 + 1]! * s);
      g.closePath();
      g.fillStyle = r.color.slice(0, 7) || "#cfd6e3";
      g.globalAlpha = 0.9;
      g.fill();
      g.globalAlpha = 1;
      const lesson = on.has(r.name);
      g.strokeStyle = lesson ? "#4ade80" : "rgba(22, 35, 59, 0.55)";
      g.lineWidth = lesson ? 1.6 : 0.7;
      g.stroke();
    });
    // the screen's frame (cut to the small map's edges)
    const x0 = Math.max(1, ox + seen[0]! * s),
      y0 = Math.max(1, oy + seen[1]! * s),
      x1 = Math.min(cw - 1, ox + seen[2]! * s),
      y1 = Math.min(ch - 1, oy + seen[3]! * s);
    if (x1 <= x0 || y1 <= y0) return;
    g.fillStyle = "rgba(255, 255, 255, 0.16)";
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.strokeStyle = "#ffffff";
    g.lineWidth = 1.6;
    g.strokeRect(x0, y0, x1 - x0, y1 - y0);
  }

  const off = onFrame(() => {
    const session = sessionNow();
    if (!session) return;
    const { x, y, z, W, H, hud, bb, dpr } = screen;
    seen[0] = x - W / 2 / z;
    seen[1] = y - H / 2 / z;
    seen[2] = x + W / 2 / z;
    seen[3] = y + (H / 2 - hud) / z;
    const whole =
      screen.both || (seen[0] <= bb[0]! + 4 && seen[1] <= bb[1]! + 4 && seen[2] >= bb[2]! - 4 && seen[3] >= bb[3]! - 4);
    if (whole === shown) {
      shown = !whole;
      el.classList.toggle("on", shown);
    }
    if (!shown) return;
    const cw = el.clientWidth,
      ch = el.clientHeight,
      w = Math.round(cw * dpr),
      h = Math.round(ch * dpr),
      { floor } = screen,
      now = session.floors[floor],
      on = session.sim.floors[floor].live;
    let fits = plan === now,
      still = true;
    if (el.width !== w || el.height !== h) {
      el.width = w;
      el.height = h;
      still = false;
    }
    fits = same(0, screen.a) && fits;
    fits = same(1, cw) && fits;
    fits = same(2, ch) && fits;
    for (let k = 0; k < 4; k++) fits = same(3 + k, bb[k]!) && fits;
    if (!fits) {
      plan = now;
      lay(cw, ch);
      still = false;
    }
    for (let k = 0; k < 4; k++) still = same(7 + k, Math.round(seen[k]!)) && still;
    if (life !== session.sim.version) {
      life = session.sim.version;
      const names = [...on.keys()].join();
      if (names !== lessons) still = false;
      lessons = names;
    }
    if (!still) draw(cw, ch, on);
  });

  const go = (e: PointerEvent): void => {
    const r = el.getBoundingClientRect();
    commands.lookAt((e.clientX - r.left - ox) / s, (e.clientY - r.top - oy) / s);
  };
  const down = (e: PointerEvent): void => {
    if (!shown) return;
    held = true;
    el.setPointerCapture(e.pointerId);
    go(e);
  };
  const move = (e: PointerEvent): void => {
    if (held) go(e);
  };
  const up = (): void => {
    held = false;
  };
  el.addEventListener("pointerdown", down);
  el.addEventListener("pointermove", move);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
  return () => {
    off();
    el.removeEventListener("pointerdown", down);
    el.removeEventListener("pointermove", move);
    el.removeEventListener("pointerup", up);
    el.removeEventListener("pointercancel", up);
  };
}

export function Minimap() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    return ref.current && g ? live(ref.current, g) : undefined;
  }, []);
  if (!FEATURES.minimap) return null;
  return (
    <canvas className="minimap" role="img" aria-label={tr("Мини-карта этажа: нажмите, чтобы перейти туда")} ref={ref} />
  );
}
