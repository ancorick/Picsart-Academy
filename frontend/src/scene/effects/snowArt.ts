// The pictures of the snow, each drawn once: a soft speck, and three flakes with six arms. White with a soft cool shade
// round it, no drawn rim: it shows over the light floors and reads as light on snow.
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from "three";

/** a cell's side, and a unit of the drawing, in px of the sheet: a small flake is drawn smaller, never larger */
const CELL = 128,
  UNIT = 2;
export const CELLS = 4;
/** half of a flake's drawing (units), and the cell's half over it: the margin keeps the neighbours out of the mipmaps */
const R = 28;
export const MARGIN = CELL / UNIT / 2 / R;

function speck(g: CanvasRenderingContext2D): void {
  const shade = g.createRadialGradient(0, 0, 0, 0, 0, R);
  shade.addColorStop(0, "rgba(255,255,255,1)");
  shade.addColorStop(0.35, "rgba(255,255,255,.85)");
  shade.addColorStop(0.6, "rgba(150,175,220,.3)");
  shade.addColorStop(1, "rgba(150,175,220,0)");
  g.fillStyle = shade;
  g.beginPath();
  g.arc(0, 0, R, 0, 2 * Math.PI);
  g.fill();
}
interface Flake {
  /** the arms' length; the twigs: how far along, how long; the middle's radius, and how it is turned */
  arm: number;
  twigs: readonly (readonly [number, number])[];
  middle: number;
  turned: number;
}
const FLAKES: readonly Flake[] = [
  { arm: 19, twigs: [[8, 5], [13, 4]], middle: 3, turned: 0 },
  { arm: 19, twigs: [[12, 5]], middle: 5, turned: Math.PI / 6 },
  { arm: 15, twigs: [[11, 3.5]], middle: 7, turned: 0 },
];
function arms(g: CanvasRenderingContext2D, { arm, twigs, middle, turned }: Flake): void {
  g.beginPath();
  for (let k = 0; k < 6; k++) {
    const c = Math.cos((k * Math.PI) / 3),
      s = Math.sin((k * Math.PI) / 3),
      line = (d0: number, d1: number, w: number): void => {
        g.moveTo(c * d0, s * d0);
        g.lineTo(c * d1 - s * w, s * d1 + c * w);
      };
    line(0, arm, 0);
    for (const [d, t] of twigs) {
      line(d, d + t * 0.75, t);
      line(d, d + t * 0.75, -t);
    }
  }
  for (let k = 0; k <= 6; k++) {
    const a = (k * Math.PI) / 3 + turned;
    g[k ? "lineTo" : "moveTo"](Math.cos(a) * middle, Math.sin(a) * middle);
  }
  g.stroke();
}
function flake(g: CanvasRenderingContext2D, kind: Flake): void {
  g.lineCap = g.lineJoin = "round";
  g.strokeStyle = "#ffffff";
  g.shadowColor = "rgba(70, 100, 165, .7)";
  g.shadowBlur = 5 * UNIT; // (a blur does not go with the scale)
  g.lineWidth = 2.3;
  arms(g, kind);
  g.shadowBlur = 0;
  g.lineWidth = 2;
  arms(g, kind);
}

/** The sheet: the cells side by side, the speck first. */
export function snowSheet(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = CELL * CELLS;
  canvas.height = CELL;
  const g = canvas.getContext("2d");
  if (!g) throw new Error("scene/effects/snowArt.ts: no canvas");
  [null, ...FLAKES].forEach((kind, k) => {
    g.setTransform(UNIT, 0, 0, UNIT, (k + 0.5) * CELL, CELL / 2);
    if (kind) flake(g, kind);
    else speck(g);
  });
  const sheet = new CanvasTexture(canvas);
  sheet.flipY = false;
  sheet.premultiplyAlpha = true;
  sheet.minFilter = LinearMipmapLinearFilter;
  sheet.magFilter = LinearFilter;
  return sheet;
}
