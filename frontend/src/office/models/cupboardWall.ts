// Study Place's north wall: a cupboard is built into it, its doors flush with the wall's face towards the hall, as the
// owner drew it. From the corner by Staff Only: one narrow door, two pairs, and the wall's own end, white and standing out
// before the doors, or it would be taken for one more of them; a row of short doors over the tall ones. It rises as the outer walls do when it is looked at (walls.ts, fitWalls). Metres.
import type { ModelBuilder } from "./kit";

/** the editor's item it is */
export const CUPBOARD_WALL = "d24";

const WALL = "#e9edf3", DOOR = "#cdd3de", POST = "#a4abb8", SEAM = "#939bab", HANDLE = "#141416";
/** the posts between the sections, parts of the wall's length from the corner: the first section is one door, the others two */
const POSTS = [0.158, 0.547, 0.936] as const;
const HIGH = 2.4, POST_W = 0.03, SEAM_W = 0.008, OUT = 0.003;
/** how far the wall's end stands out before the doors */
const END = 0.06;
/** where the short doors begin */
const SPLIT = 1.87;
/** the handles of the tall doors and of the short ones, from, to; how far from the door's edge */
const HANDLES = [[0.84, 1.24], [1.99, 2.24]] as const, ASIDE = 0.065;

/** y: the wall's north face; x0, x1: its ends, x1 in the corner. */
export function cupboardWall(m: ModelBuilder, y: number, x0: number, x1: number): void {
  const at = POSTS.map(p => x1 - p * (x1 - x0)) as [number, number, number];
  const line = (u0: number, u1: number, z0: number, z1: number, c: string, out: number): void =>
    void m.face([[u0, y - out, z0], [u1, y - out, z0], [u1, y - out, z1], [u0, y - out, z1]], [0, -1, 0], c, { wall: "s" });
  // (flat: what stands out of the wall is seen over it from behind, while it is low)
  const handles = (x: number): void => {
    for (const [z0, z1] of HANDLES) line(x - 0.01, x + 0.01, z0, z1, HANDLE, 4 * OUT);
  };
  m.lining(x0, at[2] - POST_W / 2, y - END, y, WALL, "s");
  line(at[2], x1, 0, HIGH, DOOR, OUT);
  line(at[2], x1, SPLIT - SEAM_W / 2, SPLIT + SEAM_W / 2, SEAM, 2 * OUT);
  for (const x of at) line(x - POST_W / 2, x + POST_W / 2, 0, HIGH, POST, 3 * OUT);
  handles(at[0] + ASIDE);
  for (const mid of [(at[0] + at[1]) / 2, (at[1] + at[2]) / 2]) {
    line(mid - SEAM_W / 2, mid + SEAM_W / 2, 0, HIGH, SEAM, 2 * OUT);
    handles(mid - ASIDE);
    handles(mid + ASIDE);
  }
  // (from the second floor this side of it is never seen)
  m.end({ wall: "s", layer: "own" });
}
