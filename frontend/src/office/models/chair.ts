// The chairs: the numbers of the old v2/chair.js. Metres in the chair's own frame, the old one: x (the old u) towards where
// its sitter looks, y (the old v) to the side, z up from the floor it stands on; 0, 0 is the middle people are seated by.
import type { Normal, Prim, Rgb } from "../types";
import { colourOf, ModelBuilder } from "./kit";
import type { ChairSpec, Colour } from "./kit";

const FRAME: Rgb = [32, 33, 37], SEAT: Rgb = [70, 72, 78], CUSHION: Rgb = [84, 86, 93], BACK: Rgb = [74, 76, 83], METAL: Rgb = [120, 124, 132];
const SIDES = [-1, 1] as const;
const times = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];

/** The office chair. tint: the colour of its back, with a pattern of two nested squares on it. */
export function officeChair(m: ModelBuilder, tint: Colour | null = null): void {
  m.box(-0.15, 0.165, -0.016, 0.016, 0.02, 0.07, FRAME);
  m.box(-0.016, 0.016, 0.016, 0.17, 0.02, 0.07, FRAME);
  m.box(-0.016, 0.016, -0.17, -0.016, 0.02, 0.07, FRAME);
  m.box(-0.022, 0.022, -0.022, 0.022, 0.07, 0.42, METAL);
  m.box(-0.16, 0.19, -0.2, 0.2, 0.42, 0.5, SEAT);
  for (const s of SIDES) {
    const v0 = s > 0 ? 0.2 : -0.23, v1 = s > 0 ? 0.23 : -0.2;
    m.box(-0.03, 0.01, v0, v1, 0.47, 0.62, FRAME);
    m.box(-0.11, 0.1, v0 - 0.005, v1 + 0.005, 0.62, 0.65, FRAME);
  }
  // the back piece: the spine up from behind the seat, the padded back leaning back a little and narrowing to its top
  m.box(-0.205, -0.175, -0.03, 0.03, 0.44, 0.55, FRAME);
  const own = tint && colourOf(tint), back = own ?? BACK, lit = own && times(own, 1.1);
  const mid: Rgb = lit ? [Math.min(255, lit[0]), Math.min(255, lit[1]), Math.min(255, lit[2])] : CUSHION;
  m.box(-0.212, -0.167, -0.19, 0.19, 0.55, 0.72, back);
  m.box(-0.218, -0.173, -0.185, 0.185, 0.72, 0.88, mid);
  m.box(-0.225, -0.18, -0.15, 0.15, 0.88, 0.96, back);
  if (own) {
    const dk = times(own, 0.62);
    for (const [w, z0, z1] of [[0.12, 0.735, 0.865], [0.06, 0.765, 0.835]] as const) {
      m.box(-0.173, -0.1715, -w, w, z1 - 0.014, z1, dk);
      m.box(-0.173, -0.1715, -w, w, z0, z0 + 0.014, dk);
      m.box(-0.173, -0.1715, -w, -w + 0.014, z0 + 0.014, z1 - 0.014, dk);
      m.box(-0.173, -0.1715, w - 0.014, w, z0 + 0.014, z1 - 0.014, dk);
    }
  }
}

const G_GREEN: Rgb = [52, 74, 60], G_DARK: Rgb = [36, 52, 42], G_QUILT: Rgb = [78, 104, 86], G_FRAME: Rgb = [26, 27, 29];
/** The racing seat of the studio: tall and slim, dark green leather, quilted. */
export function gamingChair(m: ModelBuilder): void {
  m.box(-0.19, 0.2, -0.018, 0.018, 0.02, 0.075, FRAME);
  m.box(-0.018, 0.018, 0.018, 0.2, 0.02, 0.075, FRAME);
  m.box(-0.018, 0.018, -0.2, -0.018, 0.02, 0.075, FRAME);
  m.box(-0.025, 0.025, -0.025, 0.025, 0.075, 0.4, METAL);
  m.box(-0.19, 0.22, -0.2, 0.2, 0.4, 0.46, G_FRAME); // the pan under the cushion
  m.box(-0.19, 0.22, -0.26, -0.2, 0.4, 0.53, G_DARK); // the bolsters
  m.box(-0.19, 0.22, 0.2, 0.26, 0.4, 0.53, G_DARK);
  m.box(-0.19, 0.22, -0.2, 0.2, 0.46, 0.5, G_GREEN); // the cushion
  for (let u = -0.14; u < 0.2; u += 0.08) m.box(u, u + 0.012, -0.18, 0.18, 0.5, 0.503, G_QUILT); // quilting, across
  for (const s of SIDES) {
    const v0 = s > 0 ? 0.27 : -0.31, v1 = s > 0 ? 0.31 : -0.27;
    m.box(-0.06, -0.02, v0, v1, 0.45, 0.64, FRAME); // the arm's post
    m.box(-0.16, 0.12, v0 - 0.005, v1 + 0.005, 0.64, 0.675, [44, 46, 50]); // its pad
  }
  // the back: tall, leaning back a little; black wings at its sides, the green middle quilted
  const blocks = [[0.5, 0.84, 0, 0.26], [0.84, 1.18, 0.014, 0.245], [1.18, 1.5, 0.028, 0.215]] as const; // [z0, z1, how far back, half width]
  for (const [z0, z1, b, w] of blocks) {
    const ua = -0.3 - b, ub = -0.2 - b;
    m.box(ua, ub, -w, -0.17, z0, z1, G_DARK); // the wings
    m.box(ua, ub, 0.17, w, z0, z1, G_DARK);
    m.box(ua, ub - 0.02, -0.17, 0.17, z0, z1, G_GREEN); // the middle (a little back from the wings)
  }
  for (let z = 0.6; z < 1.12; z += 0.09) m.box(-0.2195, -0.219, -0.16, 0.16, z, z + 0.012, G_QUILT); // quilting
  for (const s of SIDES) m.box(-0.2475, -0.247, s > 0 ? 0.05 : -0.12, s > 0 ? 0.12 : -0.05, 1.27, 1.36, [14, 14, 16]); // the slots
  m.box(-0.2475, -0.247, -0.04, 0.04, 1.4, 1.45, [120, 124, 130]); // the badge
}

const N_WHITE: Rgb = [236, 236, 232], N_SEAT: Rgb = [150, 150, 152], N_PAD: Rgb = [30, 30, 33], N_RIM: Rgb = [64, 66, 72];
/** The nesting chair of Donald Knuth and Claude Shannon. black: its mesh back. */
export function nestChair(m: ModelBuilder, black = false): void {
  for (const s of SIDES) {
    const v0 = s > 0 ? 0.185 : -0.215, v1 = v0 + 0.03;
    m.box(-0.15, -0.125, v0 + 0.005, v1 - 0.005, 0, 0.4, N_WHITE); // the rear leg
    m.box(0.145, 0.17, v0 + 0.005, v1 - 0.005, 0, 0.4, N_WHITE); // the front leg
    m.box(-0.16, 0.18, v0, v1, 0.4, 0.43, N_WHITE); // the rail
    m.box(-0.06, -0.035, v0 + 0.005, v1 - 0.005, 0.43, 0.62, N_WHITE); // the arm's post
    m.box(-0.13, 0.1, v0 - 0.008, v1 + 0.008, 0.62, 0.65, N_PAD); // its pad
  }
  m.box(-0.16, 0.18, -0.185, 0.185, 0.41, 0.48, N_SEAT); // the seat
  // the back: the white uprights at its sides, the rim, the mesh in it
  for (const s of SIDES) m.box(-0.215, -0.19, s > 0 ? 0.18 : -0.205, s > 0 ? 0.205 : -0.18, 0.43, 0.88, N_WHITE);
  m.box(-0.225, -0.2, -0.18, 0.18, 0.52, 0.9, black ? [26, 26, 29] : N_RIM); // the rim
  m.box(-0.2, -0.19, -0.15, 0.15, 0.55, 0.87, black ? [40, 40, 44] : [172, 174, 178]); // the mesh
}

const C_TUBE: Rgb = [196, 198, 204], C_WHITE: Rgb = [238, 238, 236], C_GREY: Rgb = [146, 148, 152];
/** The chair on a bent tube. black: Sirius's, all of it. */
export function cantileverChair(m: ModelBuilder, black = false): void {
  const TUBE: Rgb = black ? [34, 34, 37] : C_TUBE, SHELL: Rgb = black ? [28, 28, 31] : C_WHITE, PAD: Rgb = black ? [44, 44, 48] : C_GREY;
  for (const s of SIDES) {
    const v0 = s > 0 ? 0.19 : -0.215, v1 = v0 + 0.025;
    m.box(-0.155, 0.18, v0, v1, 0, 0.025, TUBE);
    m.box(0.15, 0.175, v0, v1, 0.025, 0.38, TUBE); // up at the front
    m.box(-0.12, 0.15, v0, v1, 0.355, 0.38, TUBE); // back under the seat
    m.box(-0.08, -0.055, v0, v1, 0.47, 0.6, SHELL); // the arm's post
    m.box(-0.13, 0.08, v0 - 0.005, v1 + 0.005, 0.6, 0.63, SHELL); // the arm
  }
  m.box(0.18, 0.205, -0.215, 0.215, 0, 0.025, TUBE); // the bar across
  m.box(-0.15, 0.17, -0.19, 0.19, 0.38, 0.4, SHELL); // the seat's shell
  m.box(-0.15, 0.17, -0.19, 0.19, 0.4, 0.47, PAD); // the seat
  // the back: the white shell, the grey panel in it (towards the sitter), the grey rim on top
  m.box(-0.23, -0.185, -0.2, 0.2, 0.42, 0.95, SHELL);
  m.box(-0.185, -0.175, -0.15, 0.15, 0.56, 0.9, PAD);
  m.box(-0.232, -0.183, -0.18, 0.18, 0.95, 0.975, PAD);
}

const S_CHROME: Rgb = [196, 198, 204], S_SHELL: Rgb = [240, 240, 238];
/** The kitchen's plastic shell on chrome legs. high: the bar stool on a sled. */
export function shellChair(m: ModelBuilder, shell: Colour = S_SHELL, high = false): void {
  const rgb = colourOf(shell), sh = times(rgb, 0.86), h = high ? 0.72 : 0.43;
  if (high) {
    for (const s of SIDES) {
      const v0 = s > 0 ? 0.17 : -0.19, v1 = v0 + 0.02;
      m.box(-0.15, 0.17, v0, v1, 0, 0.02, S_CHROME); // the sled's runner
      for (const u of [-0.14, 0.14]) m.box(u, u + 0.02, v0, v1, 0.02, h, S_CHROME); // its uprights
    }
    m.box(0.14, 0.16, -0.17, 0.17, 0.28, 0.3, S_CHROME); // the bar for the feet
  } else {
    for (const u of [-0.14, 0.13]) for (const v of [-0.18, 0.16]) m.box(u, u + 0.02, v, v + 0.02, 0, h, S_CHROME); // the legs
  }
  m.box(-0.16, 0.18, -0.2, 0.2, h, h + 0.04, rgb); // the shell's seat
  m.box(-0.16, 0.16, -0.18, 0.18, h + 0.04, h + 0.05, sh); // its dip
  const top = high ? 0.2 : 0.42;
  m.box(-0.205, -0.17, -0.19, 0.19, h + 0.02, h + top * 0.55, rgb);
  m.box(-0.215, -0.175, -0.21, 0.21, h + top * 0.55, h + top, rgb);
}

const A_OAK: Rgb = [196, 138, 74], A_SHELL: Rgb = [58, 60, 66], A_PAD: Rgb = [72, 74, 80];
/** The bay's upholstered shell on two oak A-frames. */
export function aFrameChair(m: ModelBuilder): void {
  const n = 6, step = 0.42 / n;
  for (const s of SIDES) {
    const v0 = s > 0 ? 0.18 : -0.215, v1 = v0 + 0.035;
    for (let k = 0; k < n; k++) {
      const front = 0.15 - k * 0.02, back = -0.14 + k * 0.018;
      m.box(front - 0.02, front + 0.02, v0, v1, k * step, (k + 1) * step, A_OAK);
      m.box(back - 0.02, back + 0.02, v0, v1, k * step, (k + 1) * step, A_OAK);
    }
    m.box(-0.104 + 0.02, 0.11 - 0.02, v0, v1, 0.15, 0.18, A_OAK); // the bar across
    m.box(-0.08, 0.1, v0, v1, 0.42, 0.45, A_OAK); // the rail
  }
  m.box(-0.16, 0.2, -0.235, 0.235, 0.45, 0.47, A_SHELL);
  m.box(-0.15, 0.19, -0.22, 0.22, 0.47, 0.5, A_PAD);
  // the back: the shell curving round (its middle further back and higher), the padding towards the sitter
  m.box(-0.235, -0.205, -0.15, 0.15, 0.47, 0.8, A_SHELL);
  for (const s of SIDES) m.box(-0.215, -0.185, s > 0 ? 0.15 : -0.245, s > 0 ? 0.245 : -0.15, 0.47, 0.75, A_SHELL);
  m.box(-0.205, -0.19, -0.14, 0.14, 0.52, 0.77, A_PAD);
}

/** What of a chair its shape and colours depend on; null and false: as it comes. */
export type ChairLook = Pick<ChairSpec, "style" | "tint" | "shell" | "high" | "black">;
const made = new Map<string, readonly Prim[]>();
/** A chair in its own frame (above), in tiles: x towards where it looks. The same array for the same look: not to be changed. */
export function chairPrims(spec: ChairLook): readonly Prim[] {
  const style = spec.style ?? "office", paint = style === "office" ? spec.tint : style === "shell" ? spec.shell : null;
  const key = `${style} ${paint ? colourOf(paint).join() : ""} ${style === "shell" && spec.high} ${spec.black}`;
  let prims = made.get(key);
  if (!prims) {
    const m = new ModelBuilder();
    if (style === "gaming") gamingChair(m);
    else if (style === "nest") nestChair(m, spec.black);
    else if (style === "cantilever") cantileverChair(m, spec.black);
    else if (style === "shell") shellChair(m, paint ?? S_SHELL, spec.high);
    else if (style === "aframe") aFrameChair(m);
    else officeChair(m, paint);
    m.end();
    prims = m.model.things.flatMap(t => t.prims);
    made.set(key, prims);
  }
  return prims;
}

/**
 * Prims of an own frame put on the floor (tiles): their 0, 0, 0 at (i, j, z), their x along dir, one of the four sides:
 * boxes stay boxes only in quarter turns.
 */
export function turnPrims(prims: readonly Prim[], i: number, j: number, z: number, dir: Normal): Prim[] {
  const [fx, fy] = dir;
  if (Math.abs(fx) + Math.abs(fy) !== 1 || fx * fy !== 0) throw new Error(`turnPrims: ${fx}, ${fy} is not one of the four sides`);
  // (+ 0: no minus zeros)
  const x = (u: number, v: number): number => u * fx - v * fy + 0, y = (u: number, v: number): number => u * fy + v * fx + 0;
  return prims.map((p): Prim => {
    if (p.rule) throw new Error("turnPrims: what goes by a wall stands where the wall does");
    if (p.k === "box") {
      const [u0, v0, u1, v1, z0, z1] = p.b, xa = x(u0, v0), xb = x(u1, v1), ya = y(u0, v0), yb = y(u1, v1);
      return { ...p, b: [i + Math.min(xa, xb), j + Math.min(ya, yb), i + Math.max(xa, xb), j + Math.max(ya, yb), z + z0, z + z1] };
    }
    if (p.k === "face")
      return {
        ...p,
        pts: p.pts.map(([u, v, h]) => [i + x(u, v), j + y(u, v), z + h]),
        n: [x(p.n[0], p.n[1]), y(p.n[0], p.n[1]), p.n[2]],
        ...(p.ln ? { ln: [x(p.ln[0], p.ln[1]), y(p.ln[0], p.ln[1]), p.ln[2]] } : {}),
      };
    if (p.k === "lathe")
      return {
        ...p,
        at: [i + x(p.at[0], p.at[1]), j + y(p.at[0], p.at[1]), z + p.at[2]],
        ...(p.axis ? { axis: [x(p.axis[0], p.axis[1]), y(p.axis[0], p.axis[1]), p.axis[2]] } : {}),
      };
    const pos = new Float32Array(p.pos.length);
    for (let k = 0; k < pos.length; k += 3) {
      const u = p.pos[k]!, v = p.pos[k + 1]!;
      pos[k] = i + x(u, v);
      pos[k + 1] = j + y(u, v);
      pos[k + 2] = z + p.pos[k + 2]!;
    }
    return { ...p, pos };
  });
}
