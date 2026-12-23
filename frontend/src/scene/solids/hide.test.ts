import type { BufferAttribute } from "three";
import { describe, expect, it } from "vitest";
import { buildFloor } from "../../office/floor";
import { compile } from "../../office/geom/compile";
import { glassOrders, lineGeometry, risingGeometry, stillGeometry } from "./geometries";
import { hideItem, putHideable, type Hideable } from "./hide";
import { LEAF_OFF, leafGeometry } from "./leaves";

const buffers = compile(buildFloor(2)),
  orders = glassOrders(buffers.glass),
  off = new Set<number>();
const floor: Hideable = {
  buffers,
  orders,
  geometries: {
    still: stillGeometry(buffers.still),
    rising: risingGeometry(buffers.rising),
    glass: risingGeometry(buffers.glass),
    lines: lineGeometry(buffers.lines),
    glassLines: lineGeometry(buffers.glassLines),
    leaves: leafGeometry(buffers.leaves),
  },
  hideLaptops: (thing, hidden) => void (hidden ? off.add(thing) : off.delete(thing)),
};
/** every number that hiding may touch */
const all = (): number[] => {
  const { still, rising, lines, glassLines } = floor.geometries;
  return [...[still, rising, lines, glassLines].map((g) => g.index!), ...orders].flatMap((a: BufferAttribute) => [...a.array]).concat([...buffers.leaves.size]);
};
const changed = (a: readonly number[], b: readonly number[]): number => a.reduce((n, v, k) => n + (v === b[k] ? 0 : 1), 0);

describe("hideItem", () => {
  const ids = [...buffers.items.keys()],
    before = all();

  it("takes each item out and puts it back as it was", () => {
    const forget = putHideable(2, floor);
    expect(ids.length).toBeGreaterThan(5);
    for (const id of ids.slice(0, 12)) {
      hideItem(2, id, true);
      const spans = buffers.items.get(id)!.spans,
        now = all();
      if (spans.length) expect(changed(before, now), id).toBeGreaterThan(0);
      for (const s of spans)
        if (s.mesh !== "glass") {
          const index = floor.geometries[s.mesh].index!.array.subarray(s.start, s.start + s.count);
          expect(index.every((v) => v === 0)).toBe(true);
        }
      hideItem(2, id, true);
      expect(changed(now, all()), `${id} twice`).toBe(0);
      hideItem(2, id, false);
      expect(changed(before, all()), `${id} back`).toBe(0);
      expect(off.size).toBe(0);
    }
    forget();
  });
  it("leaves no triangle of a pane in any of the four orders", () => {
    const glassy = ids.find((id) => buffers.items.get(id)!.spans.some((s) => s.mesh === "glass"));
    if (!glassy) return;
    const forget = putHideable(2, floor);
    hideItem(2, glassy, true);
    for (const s of buffers.items.get(glassy)!.spans)
      if (s.mesh === "glass") for (const o of orders) expect([...o.array].some((v) => v >= s.vertex && v < s.vertex + s.vertices && v !== 0)).toBe(false);
    hideItem(2, glassy, false);
    forget();
  });
  it("takes a plant's leaves too, and does nothing for a floor made anew", () => {
    const leafy = ids.find((id) => buffers.items.get(id)!.things.some((t) => buffers.leaves.aThing.includes(t)));
    const forget = putHideable(2, floor);
    if (leafy) {
      hideItem(2, leafy, true);
      expect([...buffers.leaves.size].filter((v) => v === LEAF_OFF).length).toBeGreaterThan(0);
      hideItem(2, leafy, false);
    }
    forget();
    hideItem(2, ids[0]!, true);
    expect(changed(before, all())).toBe(0);
  });
});
