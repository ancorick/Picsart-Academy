// The furniture editor on the map: marks round the item chosen and the one about to be placed, and the item carried.
// Reads view/editor.ts in the frame, never through React; with the panel shut it does nothing.
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import { customObject, itemHeight } from "../../office/items";
import type { FloorModel, PlanObject } from "../../office/types";
import { M } from "../../config/types";
import { live, useEditor } from "../../view/editor";
import { sessionNow } from "../../view/session";
import { adminOpen, office } from "../../view/store";
import { overlay } from "../picture/overlay";
import { Carried } from "./carried";
import { EditorMarks, type MarkBox } from "./marks";

/** The old map's lines go round nothing thinner than this, tiles. */
const THIN = 0.03;
const boxOf = (o: PlanObject): MarkBox => ({ ci: o.ci, cj: o.cj, L: o.L, D: o.D, h: Math.max(itemHeight(o), THIN) });

class EditorScene {
  readonly marks = new EditorMarks();
  private carried: Carried | null = null;
  private rev = -1;
  private floor: FloorModel | null = null;
  private id: string | null = null;
  /** where the floor has the chosen one; null: it is not on the map (a room's own model stands there) */
  private chosen: MarkBox | null = null;
  private ghost: MarkBox | null = null;
  /** `chosen`, or as far off as the item is carried */
  private readonly now: MarkBox = { ci: 0, cj: 0, L: 0, D: 0, h: 0 };

  frame(): void {
    const session = sessionNow(),
      s = office();
    if (!session || !adminOpen(s)) {
      this.drop();
      this.marks.mesh.visible = false;
      return;
    }
    const n = s.floor,
      floor = session.floors[n],
      id = useEditor.getState().floors[n].selected;
    if (floor !== this.floor || id !== this.id || live.rev !== this.rev) this.follow(floor, id);
    this.carried?.update(session.sim.people);
    this.marks.show(n, this.chosen && this.now, this.ghost);
  }
  private follow(floor: FloorModel, id: string | null): void {
    const { apart, ghost } = live,
      { now } = this;
    if (floor !== this.floor || id !== this.id) {
      const o = id === null ? undefined : floor.objects.find((x) => x.custom && x.id === id);
      this.chosen = o ? boxOf(o) : null;
    }
    this.floor = floor;
    this.id = id;
    this.rev = live.rev;
    this.ghost = ghost && boxOf(customObject({ id: "", ...ghost }, floor));
    if (this.chosen) Object.assign(now, this.chosen);

    if (!apart || apart.n !== floor.n) return this.drop();
    const dx = apart.x - apart.x0,
      dy = apart.y - apart.y0;
    if (!this.carried?.is(apart.n, apart.id, floor)) {
      this.drop();
      this.carried = new Carried(floor, apart.id);
    }
    this.carried?.put(dx, dy);
    if (apart.id !== id) return;
    now.ci += dx * M;
    now.cj += dy * M;
  }
  private drop(): void {
    this.carried?.dispose();
    this.carried = null;
  }
  dispose(): void {
    this.drop();
    this.marks.dispose();
  }
}

export function Editor3d(): null {
  const scene = useRef<EditorScene | null>(null);
  useLayoutEffect(() => {
    const made = new EditorScene();
    scene.current = made;
    overlay.add(made.marks.mesh);
    return () => {
      scene.current = null;
      made.dispose();
    };
  }, []);
  // (after the camera at -100 and before the shadow map is asked at -20)
  useFrame(() => scene.current?.frame(), -30);
  return null;
}
