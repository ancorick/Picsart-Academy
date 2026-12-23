// What a floor's plan is written in. Rooms and doors are in the PDF's points (units.ts turns them), all else in metres.
// office/ makes a FloorModel of it; nothing here is worked out.
import type { FloorNo, Vec2 } from "../types";
import type { FurnitureItem } from "./items";

/** A room as people know it: one or more pieces of the plan. */
export interface RoomGroup {
  id: string;
  /** what the plan calls it */
  plan: string;
  /** its own name at the Academy */
  title?: string;
  /** what the room is, under its name on the map */
  caption?: string;
  /** no plate over it */
  noName?: boolean;
  /** "#RRGGBB" */
  color: string;
  /** title, or "Аудитория n" */
  name: string;
  /** its number: floor 2 counts on from floor 1 */
  n: number;
}

/** A rectangle of a room. */
export interface RoomPiece {
  id: string;
  /** the group it is a part of, when not its own id */
  group?: string;
  /** PDF points: x0, y0, x1, y1. Shared edges have the same number on both sides */
  box: readonly [x0: number, y0: number, x1: number, y1: number];
  /** where the plate stands, METRES of the plan */
  label?: Vec2;
  /** has a card of its own */
  card?: boolean;
  /** the group's plate stands here, not at its first piece */
  sub?: boolean;
  /** the kitchen's tiled floor */
  tiles?: boolean;
  /** false: an open zone */
  walls?: false;
  /** the room it lies in */
  nested?: string;
}

/** A gap in a wall between two rooms, PDF points. "v": the wall is at x = line, "h": at y = line; b null: no room there. */
export type Gap = readonly [a: string, b: string | null, axis: "v" | "h", line: number, from: number, to: number];

export type Who = "student" | "teacher";
/** The way somebody on a chair looks: "+i" east, "-i" west, "+j" south, "-j" north. */
export type Look = "+i" | "-i" | "+j" | "-j";

/** Some chairs of a group are taken: `take` of `of`, drawn by the floor's generator. */
export interface Draw {
  of: number;
  take: number;
  who: Who;
}

/** Furniture of the plan itself (not the editor's). */
export interface PlanPiece {
  k: "piece";
  piece: string;
  x: number;
  y: number;
  L: number;
  D: number;
  flip?: true;
  /** a table made of boxes: heights in the plan's units (0.03 m), laptops [x, y, the sitter's side] */
  table?: { H: number; legs: number; top: string; laptops: readonly (readonly [x: number, y: number, face: "w"])[] };
}
export interface PlanChair {
  k: "chair";
  x: number;
  y: number;
  look: Look;
  /** the chair (or bench) is one of the editor's items: only the place is made here */
  item: boolean;
  /** the chair alone is moved by this, its sitter is not */
  tuck?: Vec2;
  /** who sits there whatever is drawn; null: `draw` says, or nobody */
  who: Who | null;
  /** its draw (index in Furnish.draws) and its number in it */
  draw: readonly [draw: number, chair: number] | null;
}
/** Somebody with no chair, who never leaves; patrol: walks round the floor. */
export interface PlanStander {
  k: "person";
  who: Who;
  x: number;
  y: number;
  patrol: boolean;
}
/** A place to stand. */
export interface PlanSpot {
  k: "spot";
  kind: "stand" | "coffee";
  x: number;
  y: number;
}
export type FurnishStep = PlanPiece | PlanChair | PlanStander | PlanSpot;

export interface Furnish {
  /** of the floor's generator (mulberry32) */
  seed: number;
  /** drawn one after another, in this order, from that one generator */
  draws: readonly Draw[];
  /**
   * The places come from the standard items' chairs, before the steps: the nearest table's side says the look, a
   * teacher's desk gives a teacher, every other chair a student at rng() < 0.5, in the items' order.
   */
  chairsOfItems: boolean;
  /** in this order people are numbered, objects and spots are kept */
  steps: readonly FurnishStep[];
}

export interface FloorSource {
  n: FloorNo;
  groups: readonly RoomGroup[];
  pieces: readonly RoomPiece[];
  /** doorways */
  doors: readonly Gap[];
  /** edges with no wall at all */
  open: readonly Gap[];
  furnish: Furnish;
  /** the standard furniture; shared: defaultItems(n) gives a copy to change */
  items: readonly FurnitureItem[];
}
