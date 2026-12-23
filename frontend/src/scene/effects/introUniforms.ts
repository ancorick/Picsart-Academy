// The intro's clock told to the shaders, for each storey its own: going up, floor 1's part stays as it is while floor 2
// is built over it. Written once a frame, before anything is drawn (scene/FrameDriver).
import type { FloorNo } from "../../config/types";
import type { IntroHow } from "../../view/intro";
import { castGrown } from "../../view/timeline";
import { storeyU } from "../shared";

/** clock: view/intro.ts, -1: everything stands. shown: the floor that comes; the other one, if seen, is the part under it. */
export function writeIntro(clock: number, how: IntroHow, shown: FloorNo): void {
  storey(1, clock, how, shown === 1);
  storey(2, clock, how, shown === 2);
}
function storey(n: FloorNo, clock: number, how: IntroHow, shown: boolean): void {
  const u = storeyU[n],
    grows = clock >= 0 && (shown || how.lower);
  u.uIntro.value = grows ? clock : -1;
  // (what was seen from above stands; the floor itself too: how.floor is false just then)
  u.uStand.value = grows && how.standPart ? 1 : 0;
  // the shadow map is taken once with everything in place: over a bare floor its shades would lie with nothing to cast them
  u.uShade.value = grows ? castGrown(clock) : 1;
}
