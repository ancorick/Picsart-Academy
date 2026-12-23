// What the editor carries: the item is taken out of its floor's meshes and drawn alone, in a group that goes with the
// pointer. The floor is made anew once, at the drop. A rug is a picture on the ground: it is moved where it lies.
import { Group, Mesh, type BufferAttribute, type BufferGeometry, type InstancedBufferGeometry, type Material } from "three";
import { M, type FloorNo } from "../../config/types";
import type { FloorModel } from "../../office/types";
import type { Person } from "../../sim/types";
import { askShadow } from "../Lights";
import { storeyGroups } from "../place";
import { SHARED } from "../shared";
import { storeyMaterials, type StoreyMaterials } from "../solids/floorSolids";
import { glassOrders, lineGeometry, quarterOf, risingGeometry, stillGeometry } from "../solids/geometries";
import { hideItem } from "../solids/hide";
import { Laptops } from "../solids/laptops";
import { leafGeometry } from "../solids/leaves";
import { ELSEWHERE, oneItem } from "./oneItem";

export class Carried {
  private readonly group = new Group();
  private readonly materials: StoreyMaterials | null = null;
  private readonly laptops: Laptops | null = null;
  private readonly glass: BufferGeometry | null = null;
  private readonly orders: readonly BufferAttribute[] = [];
  private readonly moveRug: ((dx: number, dz: number) => void) | null;
  private quarter = 0;

  constructor(
    private readonly floor: FloorModel,
    private readonly id: string,
  ) {
    const { n } = floor,
      one = oneItem(floor, id);
    this.moveRug = rugOf(floor, id);
    if (!one) return;
    const b = one.buffers,
      m = (this.materials = storeyMaterials(n));
    // (its panes are numbered anew: a table of its own)
    m.own.uPanes.value = b.panes;
    const put = (g: BufferGeometry, material: Material, order: number): Mesh => {
      const mesh = new Mesh(g, material);
      mesh.renderOrder = order;
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = false;
      this.group.add(mesh);
      return mesh;
    };
    // (as floorSolids.ts has them)
    const merged = (g: BufferGeometry, material: Material, order: number, { a, b: both }: { a: number; b: number }): Mesh => {
      g.setDrawRange(0, a + both);
      return put(g, material, order);
    };
    const still = merged(stillGeometry(b.still), m.still, 1, b.still);
    still.castShadow = true;
    still.customDepthMaterial = m.depth;
    merged(risingGeometry(b.rising), m.rising, 1, b.rising);
    merged(lineGeometry(b.lines), m.lines, 2, b.lines);
    this.glass = merged(risingGeometry(b.glass), m.glass, 8, b.glass).geometry;
    this.orders = glassOrders(b.glass);
    this.glass.setIndex(this.orders[0]!);
    merged(lineGeometry(b.glassLines), m.lines, 9, b.glassLines);
    const leaves = leafGeometry(b.leaves) as InstancedBufferGeometry;
    put(leaves, m.leaves, 1);
    this.laptops = new Laptops(n, one.laptops);
    this.laptops.hideOn(ELSEWHERE, true);
    put(this.laptops.geometry, m.laptops, 1);

    this.group.name = "carried";
    this.group.matrixAutoUpdate = false;
    storeyGroups[n].add(this.group);
    hideItem(n, id, true);
  }
  is(n: FloorNo, id: string, floor: FloorModel): boolean {
    return this.floor === floor && floor.n === n && this.id === id;
  }
  /** dx, dy: metres from where the floor has it. */
  put(dx: number, dy: number): void {
    this.moveRug?.(dx * M, dy * M);
    if (!this.materials) return;
    this.group.position.set(dx * M, 0, dy * M);
    this.group.updateMatrix();
    this.group.matrixWorldNeedsUpdate = true;
    askShadow();
  }
  /** Every frame: its glass far to near, its laptops with whoever sits at them. */
  update(people: readonly Person[]): void {
    if (!this.glass) return;
    const turn = SHARED.uTurn.value,
      q = quarterOf(turn.x, turn.y);
    if (q !== this.quarter) {
      this.quarter = q;
      this.glass.setIndex(this.orders[q]!);
    }
    this.laptops?.update(people, SHARED.uTime.value);
  }
  /** Back into its floor; one made anew meanwhile has it already. */
  dispose(): void {
    this.moveRug?.(0, 0);
    if (!this.materials) return;
    hideItem(this.floor.n, this.id, false);
    this.group.removeFromParent();
    for (const mesh of this.group.children) (mesh as Mesh).geometry.dispose();
    this.materials.dispose();
    askShadow();
  }
}

/** The rug's four corners in the ground's mesh are its middle, four times over (ground/rugs.ts): moved, it goes along. */
function rugOf(floor: FloorModel, id: string): Carried["moveRug"] {
  const flat = floor.flats.find((f) => f.itemId === id && f.rug);
  if (!flat) return null;
  const x = Math.fround((flat.rect[0] + flat.rect[2]) / 2),
    z = Math.fround((flat.rect[1] + flat.rect[3]) / 2),
    mesh = storeyGroups[floor.n].children.find((o): o is Mesh => o instanceof Mesh && o.name === `rugs-${flat.rug}-${floor.n}`),
    at = mesh?.geometry.getAttribute("position") as BufferAttribute | undefined;
  if (!at) return null;
  for (let v = 0; v < at.count; v += 4)
    if (at.getX(v) === x && at.getZ(v) === z)
      return (dx, dz) => {
        for (let k = v; k < v + 4; k++) at.setX(k, x + dx).setZ(k, z + dz);
        at.needsUpdate = true;
      };
  return null;
}
