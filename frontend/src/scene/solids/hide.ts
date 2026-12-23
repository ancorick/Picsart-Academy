// An item of the editor taken out of its floor's meshes while it is carried: its triangles are made points, its leaves
// and laptops left out, nothing is built anew. Put back the same way; a floor made anew has everything again.
import type { BufferAttribute, BufferGeometry } from "three";
import type { FloorNo } from "../../config/types";
import type { FloorBuffers, ItemRange, MeshName } from "../../office/geom/types";
import { LEAF_OFF } from "./leaves";

/** A floor's meshes as hide.ts reaches them. */
export interface Hideable {
  readonly buffers: FloorBuffers;
  readonly geometries: Readonly<Record<MeshName | "leaves", BufferGeometry>>;
  readonly orders: readonly BufferAttribute[];
  hideLaptops(thing: number, hidden: boolean): void;
}
const floors = new Map<FloorNo, Hideable>();
/** What was in an index before, to be put back. */
type Undo = () => void;
const hidden = new Map<string, Undo[]>();

export function putHideable(n: FloorNo, floor: Hideable): () => void {
  floors.set(n, floor);
  return () => {
    if (floors.get(n) !== floor) return;
    floors.delete(n);
    for (const key of [...hidden.keys()]) if (key.startsWith(`${n}/`)) hidden.delete(key);
  };
}

/** hide: true takes it out of the picture, false puts it back. An item without anything drawn: nothing happens. */
export function hideItem(n: FloorNo, id: string, hide: boolean): void {
  const floor = floors.get(n),
    item = floor?.buffers.items.get(id),
    key = `${n}/${id}`,
    was = hidden.get(key);
  if (!floor || !item || hide === !!was) return;
  if (was) {
    was.forEach((back) => back());
    hidden.delete(key);
  } else hidden.set(key, [...takeSpans(floor, item), ...takeInstances(floor, item)]);
}

function blank(index: BufferAttribute, start: number, count: number): Undo {
  const data = index.array as Uint32Array,
    had = data.slice(start, start + count);
  const sent = (): void => {
    index.addUpdateRange(start, count);
    index.needsUpdate = true;
  };
  data.fill(0, start, start + count);
  sent();
  return () => {
    data.set(had, start);
    sent();
  };
}
function takeSpans(floor: Hideable, item: ItemRange): Undo[] {
  const undo: Undo[] = [];
  for (const s of item.spans) {
    if (s.mesh !== "glass") undo.push(blank(floor.geometries[s.mesh].index!, s.start, s.count));
    // (the glass is sorted by depth: its triangles lie anywhere in each of the four orders)
    else
      for (const order of floor.orders)
        for (let k = 0; k < order.count; k += 3) {
          const v = order.getX(k);
          if (v >= s.vertex && v < s.vertex + s.vertices) undo.push(blank(order, k, 3));
        }
  }
  return undo;
}
function takeInstances(floor: Hideable, item: ItemRange): Undo[] {
  const things = new Set(item.things),
    { aThing, size } = floor.buffers.leaves,
    attribute = floor.geometries.leaves.getAttribute("aSize") as BufferAttribute,
    undo: Undo[] = [];
  aThing.forEach((t, k) => {
    if (!things.has(t)) return;
    const at = 4 * k + 3,
      had = size[at]!;
    size[at] = LEAF_OFF;
    undo.push(() => {
      size[at] = had;
      attribute.needsUpdate = true;
    });
  });
  if (undo.length) attribute.needsUpdate = true;
  for (const t of things) {
    floor.hideLaptops(t, true);
    undo.push(() => floor.hideLaptops(t, false));
  }
  return undo;
}
