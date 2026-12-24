// The lecture room's water corner: the cooler with its tube of cups and the bin before it. It stood in Ada Lovelace between
// the last north pillar and the wall; since 2026-12-24 the glass board stands there (glassBoard.ts) and this is PUT AWAY: no
// floor has it. To bring it back: lectureCooler(m, { x, y }) in a room's build. (The hall's cooler is another: index.ts.)
import type { ModelBuilder } from "./kit";

/** x: its west side, y: the face of the wall behind it; it looks east. Metres. */
export function lectureCooler(m: ModelBuilder, { x, y }: { x: number; y: number }): void {
  m.cooler(x + 0.02, y + 0.01, { face: "e" });
  m.cupHolder(y + 0.01 + 0.31, x + 0.185, { dir: 1, lift: -0.44, axis: "y" });
  m.cupBin(x + 0.17, y + 0.62);
  m.block(x, x + 0.35, y, y + 0.36);
  m.block(x, x + 0.32, y + 0.47, y + 0.77);
}
