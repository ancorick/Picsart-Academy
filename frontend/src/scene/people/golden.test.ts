// One person's row of pictures as the old site gave it (tools/golden.mjs), each asked after the one before.
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { FRAMES } from "../../config/robotFrames";
import { POSE } from "../../sim/types";
import { Sides } from "./pose";

type Row = readonly [pose: "stand" | "coffee" | "walk" | "sit" | "sofa", way: number, gone: number, turn: number, ms: number, name: string];
const POSES = { stand: POSE.stand, coffee: POSE.cup, walk: POSE.walk, sit: POSE.sit, sofa: POSE.sofa };

it("shows the pictures the old site showed", () => {
  const rows = JSON.parse(readFileSync(new URL("../../office/golden/poses.json", import.meta.url), "utf8")) as Row[],
    sides = new Sides(),
    names = rows.map(([pose, way, gone, turn, ms]) => FRAMES[sides.frame(0, POSES[pose], way, gone, turn, ms)]!.name.replace("master3d-", ""));
  expect(rows.length).toBeGreaterThan(100);
  expect(names).toEqual(rows.map((r) => r[5]));
});
