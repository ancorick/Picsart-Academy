import { describe, expect, it } from "vitest";
import { FLIGHT, FLOOR2_AT, STOREY } from "../office/storeys";
import { M } from "../config/types";
import { type BuildingPoint, fitTiles, floorHeight, frameMode, hullInBuilding, inPart, isSeen, placeOf, unfitTiles } from "./storeys";

const at = (): BuildingPoint => [0, 0, 0];

describe("the two floors in one building", () => {
  it("shows one floor, the second over the first, or both", () => {
    expect([frameMode(1, false), frameMode(2, false), frameMode(1, true), frameMode(2, true)]).toEqual(["one", "two", "both", "both"]);
    expect([floorHeight(1, 9), floorHeight(2, 0), floorHeight(2, 5)]).toEqual([0, STOREY, STOREY + 5]);
  });

  it("stretches the part under floor 2 as the old map does but for the wall by the stairs, and back", () => {
    // metres of floor 1 -> how far it is moved, tiles (07-frame.md 2.3)
    const moved: [number, number][] = [
      [5.1, 0],
      [10, 0.706],
      [15.1, 1.442],
      [16.4, 1.76], // (Ada Lovelace's east wall: under the middle of the wall over it; it was 1.629)
      [17.025, 1.592],
      [17.575, 1.544],
      [21.75, 1.179],
      [24.99, 0.896],
    ];
    for (const [x, by] of moved) {
      expect(fitTiles(x * M) - x * M).toBeCloseTo(by, 3);
      expect(unfitTiles(fitTiles(x * M))).toBeCloseTo(x * M, 9);
    }
  });

  it("places points of each floor, x differing from z", () => {
    expect(placeOf(1, 3, 7, 1, 0, 0, at())).toEqual([3, 1, 7]);
    expect(placeOf(1, 3, 7, 1, 0, 40, at())).toEqual([3, 1, 7]);
    expect(placeOf(1, 20, 7, 1, 1, 0, at())).toEqual([fitTiles(20), 1, 7]);
    const p = placeOf(2, 3, 7, 1, 0, 40, at());
    expect(p[0]).toBeCloseTo(3 + 1.04, 9);
    expect(p[1]).toBeCloseTo(1 + 3.84 + 40, 9);
    expect(p[2]).toBeCloseTo(7 + 2.416, 9);
  });

  it("brings the top of the flight to floor 2's landing", () => {
    const top = placeOf(0, 17.025 * M, 12.25 * M, STOREY, 1, 0, at()),
      landing = placeOf(2, ((FLIGHT.x0 + FLIGHT.x1) / 2) * M, FLIGHT.top * M, 0, 1, 0, at());
    for (let k = 0; k < 3; k++) expect(Math.abs(top[k]! - landing[k]!)).toBeLessThan(0.03);
  });

  it("knows who of floor 1 is seen from floor 2", () => {
    expect(inPart(8.0, 20)).toBe(true); // a thing by its middle: .15 m over the edge
    expect(inPart(7.9, 20)).toBe(false);
    expect(isSeen(1, 8.0, 20, "two")).toBe(false); // a person: by the bare edge
    expect(isSeen(1, 8.2, 20, "two")).toBe(true);
    expect(isSeen(2, 8.0, 20, "one")).toBe(false);
    expect(isSeen(0, 0, 0, "two")).toBe(true);
    expect(isSeen(1, 0, 0, "both") && isSeen(2, 0, 0, "both")).toBe(true);
  });

  it("moves only floor 2's corners", () => {
    expect([...hullInBuilding(1, [1, 2])]).toEqual([1, 2]);
    expect([...hullInBuilding(2, [1, 2])]).toEqual([1 + FLOOR2_AT[0], 2 + FLOOR2_AT[1]]);
  });
});
