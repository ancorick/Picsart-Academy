import { describe, expect, it } from "vitest";
import { buildFloor } from "../../office/floor";
import { compile } from "../../office/geom/compile";
import { ELSEWHERE, oneItem } from "./oneItem";

describe("oneItem", () => {
  const floor = buildFloor(2),
    whole = compile(floor),
    ids = [...whole.items.keys()];

  it("is what the item is in its floor, nobody's, at the same place", () => {
    expect(ids.length).toBeGreaterThan(20);
    for (const id of ids) {
      const { buffers } = oneItem(floor, id)!,
        spans = whole.items.get(id)!.spans.filter((s) => s.mesh === "still");
      const vertices = spans.reduce((n, s) => n + s.vertices, 0);
      // (alone it may have a face more: one its neighbour hid)
      expect(buffers.still.vertices).toBeGreaterThanOrEqual(vertices);
      expect(buffers.still.aThing.every((t) => t === 0)).toBe(true);
      if (!vertices) continue;
      const first = 3 * spans[0]!.vertex;
      expect(Math.abs(buffers.still.position[0]! - whole.still.position[first]!)).toBeLessThan(0.02);
    }
  });
  it("takes its own laptops and leaves along, and leaves the others their numbers", () => {
    const laptop = floor.laptops.findIndex((l) => l.thing >= 0 && floor.things[l.thing]!.itemId),
      id = floor.things[floor.laptops[laptop]!.thing]!.itemId!,
      one = oneItem(floor, id)!;
    expect(one.laptops).toHaveLength(floor.laptops.length);
    expect(one.laptops[laptop]!.thing).toBe(0);
    expect(one.laptops.filter((l) => l.thing !== ELSEWHERE).length).toBe(floor.laptops.filter((l) => floor.things[l.thing]?.itemId === id).length);
    const leaf = floor.leaves.find((l) => floor.things[l.thing]?.itemId);
    if (leaf) expect(oneItem(floor, floor.things[leaf.thing]!.itemId!)!.buffers.leaves.count).toBeGreaterThan(0);
  });
  it("nothing for what a room's own model stands for", () => {
    expect(oneItem(floor, "no such")).toBeNull();
  });
});
