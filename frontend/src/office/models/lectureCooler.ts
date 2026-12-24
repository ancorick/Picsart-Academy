// The lecture room's water corner: the cooler with its tube of cups and the bin under it. It stands in Ada Lovelace by the
// north wall on the right of the glass board (lecture.ts), its back to the wall. (The hall's cooler is another: index.ts.)
import type { ModelBuilder } from "./kit";

/** x: its west end, y: the face of the wall behind it; it looks south, the bin and the cups are on its west side. Metres. */
export function lectureCooler(m: ModelBuilder, { x, y }: { x: number; y: number }): void {
  const side = x + 0.31, mid = y + 0.01 + 0.33 / 2;
  m.cooler(side, y + 0.01, { face: "s" });
  m.cupHolder(side, mid, { dir: -1, lift: -0.44 });
  m.cupBin(side - 0.155, mid);
  m.block(side - 0.01, side + 0.32, y, y + 0.36);
  m.block(x, side - 0.01, mid - 0.15, mid + 0.15);
}
