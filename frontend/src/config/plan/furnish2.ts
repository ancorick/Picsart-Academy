// The second floor's people. Its chairs are the editor's items (items2.ts), so only those who walk round the floor are here.
import type { Furnish, FurnishStep } from "./types";

const walker = (x: number, y: number): FurnishStep => ({ k: "person", who: "student", x, y, patrol: true });

export const FURNISH2: Furnish = {
  seed: 20261125,
  draws: [],
  chairsOfItems: true,
  // spread along the hallway
  steps: [walker(3.3, 7.0), walker(10.0, 6.9), walker(20.5, 7.5), walker(27.5, 7.5)],
};
