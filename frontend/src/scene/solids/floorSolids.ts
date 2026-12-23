// All meshes of one floor, made of its model, in its storey's group: nine draw calls at most. The materials live as long
// as the page's scene (an editor's step must not compile them again), all else goes with the floor.
import { Mesh, type BufferAttribute, type BufferGeometry, type InstancedBufferGeometry, type Material } from "three";
import type { FloorNo } from "../../config/types";
import { compile } from "../../office/geom/compile";
import { PANE_ROWS, type Blocks } from "../../office/geom/types";
import type { FloorModel } from "../../office/types";
import type { Person } from "../../sim/types";
import { putThings } from "../effects/things";
import { followMode, onMode, storeyGroups } from "../place";
import { SHARED } from "../shared";
import { glassOrders, lineGeometry, quarterOf, risingGeometry, stillGeometry } from "./geometries";
import { putHideable } from "./hide";
import { Laptops, laptopMaterial } from "./laptops";
import { leafGeometry, leafMaterial } from "./leaves";
import { lineMaterial } from "./lines";
import { depthMaterial, risingMaterial, stillMaterial, type FloorOwn } from "./material";
import { platesOf } from "./plates";

export interface StoreyMaterials {
  own: FloorOwn;
  still: Material;
  rising: Material;
  glass: Material;
  lines: Material;
  leaves: Material;
  laptops: Material;
  depth: Material;
  dispose(): void;
}
export function storeyMaterials(n: FloorNo): StoreyMaterials {
  const own: FloorOwn = { uPanes: { value: new Float32Array(4 * PANE_ROWS) } };
  const all = {
    still: stillMaterial(n),
    rising: risingMaterial(n, own, false),
    glass: risingMaterial(n, own, true),
    lines: lineMaterial(n, own),
    leaves: leafMaterial(n),
    laptops: laptopMaterial(n),
    depth: depthMaterial(n),
  };
  return { own, ...all, dispose: () => Object.values(all).forEach((m) => m.dispose()) };
}

/** 90-gaps-contradictions.md 4.10 */
const ORDER = { solid: 1, lines: 2, glass: 8, glassLines: 9 } as const;

export class FloorSolids {
  private readonly laptops: Laptops;
  private readonly glass: BufferGeometry;
  private readonly orders: readonly BufferAttribute[];
  private quarter = 0;
  private readonly undo: (() => void)[] = [];

  constructor(model: FloorModel, m: StoreyMaterials) {
    const { n } = model,
      b = compile(model),
      group = storeyGroups[n],
      { undo } = this;
    m.own.uPanes.value = b.panes;
    undo.push(putThings(n, b.things, model));

    const put = (name: string, geometry: BufferGeometry, material: Material, order: number): Mesh => {
      const mesh = new Mesh(geometry, material);
      mesh.name = `${name}-${n}`;
      mesh.renderOrder = order;
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
      undo.push(() => {
        group.remove(mesh);
        geometry.dispose();
      });
      return mesh;
    };
    const merged = (name: string, geometry: BufferGeometry, material: Material, order: number, blocks: Blocks): Mesh => {
      const mesh = put(name, geometry, material, order);
      undo.push(followMode(n, mesh, blocks));
      return mesh;
    };
    const still = merged("still", stillGeometry(b.still), m.still, ORDER.solid, b.still);
    still.castShadow = true;
    still.customDepthMaterial = m.depth;
    const rising = merged("rising", risingGeometry(b.rising), m.rising, ORDER.solid, b.rising);
    const lines = merged("lines", lineGeometry(b.lines), m.lines, ORDER.lines, b.lines);
    this.glass = merged("glass", risingGeometry(b.glass), m.glass, ORDER.glass, b.glass).geometry;
    this.orders = glassOrders(b.glass);
    this.glass.setIndex(this.orders[0]!);
    const glassLines = merged("glass-lines", lineGeometry(b.glassLines), m.lines, ORDER.glassLines, b.glassLines);

    const leaves = put("leaves", leafGeometry(b.leaves), m.leaves, ORDER.solid).geometry as InstancedBufferGeometry;
    this.laptops = new Laptops(n, b.laptops);
    put("laptops", this.laptops.geometry, m.laptops, ORDER.solid);
    undo.push(
      onMode((mode) => {
        const part = n === 1 && mode === "two";
        leaves.instanceCount = part ? b.leaves.inPart : b.leaves.count;
        this.laptops.setPart(part);
      }),
    );
    const plates = platesOf(model, b.things, m.own);
    for (const mesh of plates.meshes) {
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
    }
    undo.push(() => {
      group.remove(...plates.meshes);
      plates.dispose();
    });
    undo.push(
      putHideable(n, {
        buffers: b,
        geometries: { still: still.geometry, rising: rising.geometry, glass: this.glass, lines: lines.geometry, glassLines: glassLines.geometry, leaves },
        orders: this.orders,
        hideLaptops: (thing, hidden) => this.laptops.hideOn(thing, hidden),
      }),
    );
  }

  /** Before a frame is drawn: the glass far to near for this turn, the laptops of those who sit now. */
  update(people: readonly Person[]): void {
    const turn = SHARED.uTurn.value,
      q = quarterOf(turn.x, turn.y);
    if (q !== this.quarter) {
      this.quarter = q;
      this.glass.setIndex(this.orders[q]!);
    }
    this.laptops.update(people, SHARED.uTime.value);
  }
  dispose(): void {
    for (const f of this.undo.reverse()) f();
  }
}
