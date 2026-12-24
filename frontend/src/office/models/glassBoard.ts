// The glass board on two stands with castors. It stood by the main entrance; since 2026-12-24 the New Year tree stands
// there (tree.ts) and the board is PUT AWAY: no floor has it. To bring it back: a line in MODELS (index.ts), as
// `build: m => glassBoard(m, { x, y })`, and one in HALLS (extras.ts) with its room.
import type { Rgb } from "../types";
import type { ModelBuilder } from "./kit";

const BOARD = { half: 0.775, z0: 0.8, z1: 1.9, foot: 0.28 } as const;
const STEEL: Rgb = [24, 24, 27];

/** It stands along x with its middle at (x, y), metres. */
export function glassBoard(m: ModelBuilder, at: { x: number; y: number }): void {
  const { z0, z1, foot } = BOARD, { y } = at, x0 = at.x - BOARD.half, x1 = at.x + BOARD.half;
  m.pane({ ax: 1, c: y, lo: x0, hi: x1, z0, z1, t: 0.012, tint: "#cfe4ea", alpha: 0.5, bottom: 0.025, topRail: 0.025, topFrom: 0, ends: 0.025 });
  // its two stands, wholly beyond the glass's ends
  for (const [u0, u1] of [[x0 - 0.045, x0 - 0.005], [x1 + 0.005, x1 + 0.045]] as const) {
    const um = (u0 + u1) / 2;
    m.box(u0, u1, y - 0.02, y + 0.02, 0.075, 2.0, STEEL); // the upright
    m.box(um - 0.02, um + 0.02, y - foot, y + foot, 0.045, 0.075, STEEL); // the foot across
    for (const s of [-1, 1])
      m.box(um - 0.018, um + 0.018, y + s * (foot - 0.04) - 0.02, y + s * (foot - 0.04) + 0.02, 0, 0.045, [40, 40, 44]); // its castors
    m.end();
  }
  m.block(x0 - 0.05, x1 + 0.05, y - foot, y + foot);
}
