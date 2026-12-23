// The office's laptop, a 13" MacBook, open: the numbers of the old v2/laptop.js. Metres in its own frame: x towards the lid,
// away from who sits at it, y across, z up from the table; 0, 0 is the middle of the base.
import type { Prim, Rgb } from "../types";
import { ModelBuilder } from "./kit";

export const MACBOOK = { W: 0.304, D: 0.215, base: 0.014, lid: 0.205 } as const;
/** The lit screen's number in laptopPrims(): what glows is its side towards the user, at the smaller x. */
export const LAPTOP_SCREEN = 10;

const ALU: Rgb = [196, 200, 207], ALU_LID: Rgb = [204, 208, 214], KEYS: Rgb = [28, 29, 32], PAD: Rgb = [176, 180, 187];
const BEZEL: Rgb = [14, 14, 16], SCREEN: Rgb = [62, 92, 132], LOGO: Rgb = [238, 239, 242];

let made: readonly Prim[] | null = null;
/** The laptop in its own frame (above), in tiles; turnPrims (chair.ts) with dir = NORMAL[lid] puts it on a table. Always the same array. */
export function laptopPrims(): readonly Prim[] {
  if (made) return made;
  const m = new ModelBuilder(), { W, D, base, lid } = MACBOOK, h = D / 2;
  m.box(-h, h, -W / 2, W / 2, 0, base, ALU);
  // the rows of keys, from the hinge on
  const rows = [[h - 0.028, h - 0.018], [h - 0.05, h - 0.032], [h - 0.072, h - 0.054], [h - 0.094, h - 0.076], [h - 0.116, h - 0.098]] as const;
  for (const [u0, u1] of rows) m.box(u0, u1, -0.128, 0.128, base, base + 0.0012, KEYS);
  m.box(-h + 0.012, h - 0.124, -0.066, 0.066, base, base + 0.0008, PAD); // the trackpad
  m.box(h, h + 0.006, -W / 2, W / 2, 0, lid, ALU_LID);
  m.box(h + 0.006, h + 0.0066, -0.013, 0.013, 0.1, 0.126, LOGO);
  m.box(h - 0.002, h, -W / 2 + 0.004, W / 2 - 0.004, base, lid - 0.004, BEZEL);
  m.box(h - 0.0035, h - 0.002, -W / 2 + 0.014, W / 2 - 0.014, base + 0.016, lid - 0.014, SCREEN);
  m.end();
  return (made = m.model.things.flatMap(t => t.prims));
}
