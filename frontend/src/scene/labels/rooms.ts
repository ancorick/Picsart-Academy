// The rooms' plates of the shown floor: where each is, which of them are seen, which open.
import type { FloorNo } from "../../config/types";
import type { FloorModel, PlateInfo } from "../../office/types";
import { dim, focusedRoom } from "../../view/focus";
import { lessonWaves } from "../../view/lessonWaves";
import { screen } from "../../view/screen";
import { office } from "../../view/store";
import { plateTag } from "../../view/texts";
import { cardOf, placeCard } from "./cards";
import { place, placeOver, type LabelFrame } from "./frame";
import { addHit, clearHits } from "./hits";
import { Label } from "./label";
import { PLATE_MAX, plateInView, plateSize, placeTight } from "./layout";
import { plateShape } from "./paint";

/** how much of the other rooms' plates goes while one is looked at */
const PALE = 0.55;
/** ... painted so pale by so many steps: paled as a whole, a plate's writing would sink into its pill */
const STEPS = 8;

class PlateLabel extends Label {
  tag = "";
  live = false;
  tight = false;
  fade = 1;
  sx = 0;
  sy = 0;
  k = 1;
  pop = 1;
  constructor(readonly plate: PlateInfo) {
    super();
  }
}
interface Kept {
  of: FloorModel | null;
  labels: PlateLabel[];
}

export class RoomPlates {
  private readonly kept: Record<FloorNo, Kept> = { 1: { of: null, labels: [] }, 2: { of: null, labels: [] } };
  /** of this frame, in the order they are drawn */
  private readonly inView: PlateLabel[] = [];
  private rects = new Float32Array(0);
  private exempt = new Uint8Array(0);
  private shown = new Uint8Array(0);

  private labelsOf(model: FloorModel): PlateLabel[] {
    const kept = this.kept[model.n];
    if (kept.of !== model) {
      kept.of = model;
      kept.labels = model.plates.map((p) => new PlateLabel(p));
      const n = Math.max(this.shown.length, model.plates.length);
      this.rects = new Float32Array(n * 4);
      this.exempt = new Uint8Array(n);
      this.shown = new Uint8Array(n);
    }
    return kept.labels;
  }

  draw(f: LabelFrame): void {
    clearHits();
    const labels = this.labelsOf(f.model),
      { inView, rects } = this,
      lit = focusedRoom(),
      paled = lit === null ? 0 : PALE * dim(),
      step = 1 - (PALE * Math.floor((paled / PALE) * STEPS + 1e-6)) / STEPS;
    let n = 0;
    for (let q = 0; q < labels.length; q++) {
      const l = labels[q]!,
        { plate } = l;
      placeOver(f, plate.i, plate.j, plate.h);
      if (!plateInView(place.sx, place.sy, screen.W, screen.H)) continue;
      const pop = place.grown * lessonWaves.plate(f.floor, plate.key, f.now);
      if (pop <= 0) continue;
      l.sx = place.sx;
      l.sy = place.sy;
      l.pop = pop;
      this.paint(f, l, plate.key === lit ? 1 : step);
      const s = l.sprite!,
        w = s.w * l.k,
        h = s.h * l.k;
      rects[n * 4] = l.sx - w / 2;
      rects[n * 4 + 1] = l.sy - h / 2;
      rects[n * 4 + 2] = w;
      rects[n * 4 + 3] = h;
      // (one opening into its card is always seen, and hides nobody)
      this.exempt[n] = !f.tight || cardOf(plate.key) ? 1 : 0;
      inView[n++] = l;
    }
    placeTight(rects, n, this.exempt, this.shown);
    for (let q = 0; q < n; q++) if (this.shown[q]) this.put(f, inView[q]!, q, paled, step, lit);
  }

  private paint(f: LabelFrame, l: PlateLabel, fade: number): void {
    const { painting, tight } = f,
      lesson = f.sim.live.get(l.plate.key)?.lesson,
      tag = tight ? "" : plateTag(lesson),
      live = lesson !== undefined;
    if (l.tag !== tag || l.live !== live || l.tight !== tight || l.fade !== fade) {
      l.tag = tag;
      l.live = live;
      l.tight = tight;
      l.fade = fade;
      l.stale = true;
    }
    const size = plateSize(screen.z);
    if (l.wants(painting, size, screen.dpr)) {
      const look = { name: l.plate.name, hue: l.plate.hue, tag, live };
      l.put(painting, plateShape(painting.atlas.g, size, tight, look, fade), size, screen.dpr, PLATE_MAX * (tight ? 1.25 : 1));
    }
    l.k = size / l.sprite!.size;
  }

  private put(f: LabelFrame, l: PlateLabel, q: number, paled: number, step: number, lit: string | null): void {
    const { plate } = l,
      x = this.rects[q * 4]!,
      y = this.rects[q * 4 + 1]!,
      w = this.rects[q * 4 + 2]!,
      h = this.rects[q * 4 + 3]!,
      rx = Math.round(x),
      ry = Math.round(y);
    let alpha = plate.key === lit ? 1 : (1 - paled) / step;
    if (!plate.plain) {
      addHit(plate.key, rx, ry, w, h);
      const card = cardOf(plate.key);
      if (card) {
        placeCard(card, rx, ry, w, h, l.sx);
        // (it pales as the card grows out of it)
        alpha *= 1 - card.e;
        if (alpha <= 0) return;
      }
    }
    f.quads.addPopped(l.sprite!, x, y, l.k, alpha, true, l.pop);
  }
}

/** The plate that opens into the card asked for; null: none is, or it has no plate on this floor. */
export function plateOpen(model: FloorModel): PlateInfo | null {
  const { openRoom } = office();
  if (openRoom === null) return null;
  for (let k = 0; k < model.plates.length; k++) {
    const p = model.plates[k]!;
    if (p.key === openRoom && !p.plain) return p;
  }
  return null;
}
