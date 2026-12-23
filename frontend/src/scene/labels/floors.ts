// Both floors at once: a plate by each, which floor it is and how many people are on it.
import type { FloorNo, Vec2 } from "../../config/types";
import type { OfficeSim } from "../../sim/types";
import { both, easeBoth, gapPx } from "../../view/both";
import { screen } from "../../view/screen";
import { countIn, floorName, peopleCount } from "../../view/texts";
import { camera, floorsBoxes } from "../camera/mapCamera";
import type { LabelFrame } from "./frame";
import { Label } from "./label";
import { floorPlateAt, floorPlateMetrics } from "./layout";
import { floorShape } from "./paint";

class FloorLabel extends Label {
  count = -1;
  over = false;
}
const a: Vec2 = [0, 0],
  b: Vec2 = [0, 0],
  box = { x0: 0, y0: 0, x1: 0, y1: 0 };

export class FloorPlates {
  private readonly labels: Record<FloorNo, FloorLabel> = { 1: new FloorLabel(), 2: new FloorLabel() };

  draw(f: LabelFrame, sim: OfficeSim): void {
    if (!both.on) return;
    const alpha = easeBoth(both.e),
      full = floorsBoxes(null)?.full;
    if (alpha <= 0.02 || full === undefined) return;
    const boxes = floorsBoxes(gapPx(both, full));
    if (!boxes) return;
    this.one(f, 2, boxes.b2, countIn(sim.floors[2].robots), alpha);
    this.one(f, 1, boxes.b1, countIn(sim.floors[1].robots), alpha);
  }
  private one(f: LabelFrame, n: FloorNo, on: ArrayLike<number>, count: number, alpha: number): void {
    const l = this.labels[n],
      over = both.over === n,
      { painting } = f,
      size = floorPlateMetrics(screen.W).f;
    if (l.count !== count || l.over !== over) {
      l.count = count;
      l.over = over;
      l.stale = true;
    }
    if (l.wants(painting, size, screen.dpr))
      l.put(painting, floorShape(painting.atlas.g, screen.W, floorName(n), peopleCount(count), over), size, screen.dpr, size * 1.1);
    const s = l.sprite!;
    camera.toScreen(on[0]!, on[1]!, a);
    camera.toScreen(on[2]!, on[3]!, b);
    box.x0 = a[0];
    box.y0 = a[1];
    box.x1 = b[0];
    box.y1 = b[1];
    floorPlateAt(box, screen.W, s.w, s.h, a);
    f.quads.add(s, a[0], a[1], size / s.size, alpha, both.e >= 1);
  }
}
