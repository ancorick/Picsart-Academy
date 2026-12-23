// What the building is made of, as data. Everything here is in TILES of the floor's own plan (1.6 to a metre), angles by
// normals. No React, no three.js, no page, no functions inside the data: a FloorModel can be compared, frozen and kept.
import type { Box6, FloorNo, Normal, Rect, Rgb, Side, Vec3 } from "../config/types";

export type { Box6, FloorNo, Normal, Rect, Rgb, Side, Vec2, Vec3 } from "../config/types";

// ---------------------------------------------------------------- the plan
/** A side of a room as the plan's data name it: i0 west, i1 east, j0 north, j1 south. */
export type RoomSide = "i0" | "i1" | "j0" | "j1";
export interface Door {
  side: RoomSide;
  /** the middle, along the side */
  at: number;
  /** HALF the width */
  half: number;
  to: string | null;
  open: boolean;
}
export interface Room {
  id: string;
  group: string;
  name: string;
  plan: string;
  caption: string;
  noName: boolean;
  /** "#RRGGBB"; the floor's wash is this at 0x1c / 255 */
  color: string;
  i0: number;
  j0: number;
  w: number;
  d: number;
  walls: boolean;
  nested: string | null;
  doors: Door[];
  label: readonly [number, number] | null;
  sub: boolean;
  tiled: boolean;
  /** nobody goes in: storage, cleaning */
  closed: boolean;
  classroom: boolean;
}
/** A place to be: seats and spots alike. Looks along i when flip, else along j; back: to the minus side. */
export interface Place {
  /** its number in FloorModel.places */
  id: number;
  kind: "desk" | "stand" | "coffee";
  room: string;
  i: number;
  j: number;
  flip: boolean;
  back: boolean;
  teacher: boolean;
  standing: boolean;
  /** at ease on the hall's sofa or a bean bag */
  sofa: boolean;
  /** the laptops open while somebody sits here: indices in FloorModel.laptops */
  laptops: readonly number[];
}
export interface PlanPerson {
  id: string;
  label: string;
  teacher: boolean;
  standing: boolean;
  stay: boolean;
  patrol: boolean;
  color: string;
}
export interface Seat extends Place {
  person: PlanPerson;
}
/** What keeps people out and what the editor picks: a piece of furniture, a wall or a glass of the plan. */
export interface PlanObject {
  piece: string;
  /** the editor's own name of it; null: not one of the editor's items */
  id: string | null;
  custom: boolean;
  /** middle and size */
  ci: number;
  cj: number;
  L: number;
  D: number;
  room: string;
  /** height in the plan's old units, 0.03 m each */
  H: number;
  z: number;
  flip: boolean;
  /** lies on the floor */
  flat: boolean;
  wallLike: boolean;
  glass: boolean;
  /** a door of glass: walked through */
  passable: boolean;
  seat: boolean;
  /** false: a room's own model draws it, it only keeps people out */
  drawn: boolean;
  /** false: people walk through it (chairs, rugs, doors) */
  solid: boolean;
}
/** A long seat people slide along. */
export interface Bench {
  rect: Rect;
  flip: boolean;
  back: boolean;
}

// ---------------------------------------------------------------- things and what they are made of
/**
 * How a colour is shaded (01-solids.md 2.3): "plain" the walls', columns' and plan tables' boxes (model 0), "thing" the
 * models' boxes and faces (1), "asis" its colour as given (2), "bag" (3), "velvet" (4, puff by the cell), "round" lathes
 * (0 round a cylinder, smooth).
 */
export type Shade = "plain" | "thing" | "asis" | "bag" | "velvet" | "round";
/** What the surface has on it, on High and Medium. */
export type Surface = "none" | "grain" | "marble";
/** A thin line round it: css colour split, alpha 0..1. */
export interface Edge {
  c: Rgb;
  a: number;
}
/**
 * What the camera's turn does to it. The shader works the heights out from the normals: rise(n), frontness(n).
 * wall: its upper corners stand at the wall's top. cut: it hangs on a wall and ends where the wall ends now.
 * fold: its upper corners go down when its front faces the camera (the booths). roof: fades by the same. pane: glass.
 */
export type Rule =
  | { m: "wall"; n: Normal; n2?: Normal; raise?: 0 | 1 | 2 }
  | { m: "cut"; n: Normal; n2?: Normal }
  | { m: "fold"; facing: Normal }
  | { m: "roof"; facing: Normal }
  | { m: "pane"; n: Normal | null; part: "glass" | "post" | "topRail" | "text"; zMax: number; topRail: number; topFrom: number };
interface PrimBase {
  c: Rgb;
  shade?: Shade;
  surface?: Surface;
  edge?: Edge;
  rule?: Rule;
  /** see-through: goes to the glass mesh, 0..1 */
  a?: number;
  /** brighter than it is lit: only the reception's sign and its lines (1 = not) */
  glow?: number;
}
/** A box: four sides and a top (there are no bottoms: the camera is always above). */
export interface BoxPrim extends PrimBase {
  k: "box";
  b: Box6;
}
/** A flat convex polygon seen from its normal's side. Points and normal: (i, j, height). both: from behind too. */
export interface FacePrim extends PrimBase {
  k: "face";
  pts: readonly Vec3[];
  n: Vec3;
  /** the normal it is lit by, when another one (felt pleats) */
  ln?: Vec3;
  both?: boolean;
  /** alpha of each corner instead of `a` (light cones) */
  alphas?: readonly number[];
}
/** A thing turned round an axis (up unless said): [along the axis, radius] from one end to the other. */
export interface LathePrim extends PrimBase {
  k: "lathe";
  at: Vec3;
  axis?: Vec3;
  profile: readonly (readonly [number, number])[];
  cap?: Rgb;
  seg?: number;
}
/** A sheet of points with a colour a cell, smooth normals: the sofa, a bean bag, a round board. */
export interface SheetPrim extends PrimBase {
  k: "sheet";
  cols: number;
  rows: number;
  /** (cols + 1) * (rows + 1) points, i, j, height each; closed: the last column is the first again */
  pos: Float32Array;
  /** cols * rows cells, r, g, b, puff (0..255: 255 = 1); a cell with puff 0 is left out */
  cells: Uint8Array;
}
export type Prim = BoxPrim | FacePrim | LathePrim | SheetPrim;

/** Where a thing is seen: everywhere; only while its floor is itself (own); only as the part under floor 2 (lower). */
export type Layer = "both" | "own" | "lower";
/** One whole object: pops, hops and is picked as one. */
export interface Thing {
  prims: readonly Prim[];
  /** the point it grows from: the footprint's middle and its foot */
  at: Vec3;
  /** its footprint and height */
  box: Box6;
  /** "wall": grows upwards only. "never": there from the start */
  grow: "thing" | "wall" | "never";
  /** hops when a lesson begins in its room */
  hops: boolean;
  layer: Layer;
  room: string | null;
  itemId: string | null;
  /** throws a shadow (never what has a rule) */
  casts: boolean;
}
/** A box of wall; b's top is its height while low (WALL_H). */
export interface WallBox {
  b: Box6;
  c: Rgb;
  grain: boolean;
  /** outward normals: null: never rises; n2: a corner */
  n: Normal | null;
  n2: Normal | null;
  /** always at BACK_H */
  tall: boolean;
  /** what the part of floor 1 under floor 2 does with it (01-solids.md 3.5) */
  raise: 0 | 1 | 2;
  /** sides without a line round the top: bits 1 y0, 2 x1, 4 y1, 8 x0 */
  cut: number;
  itemId: string | null;
}
export interface Laptop {
  i: number;
  j: number;
  z: number;
  /** the side its lid is on */
  lid: Side;
  /** the tile point its user sits at */
  user: readonly [number, number];
  /** the thing it stands on, index in FloorModel.things (it hops and grows with it), -1: none */
  thing: number;
  /** open whoever sits where */
  always: boolean;
}
export interface Leaf {
  shape: "oval" | "heart" | "arrow" | "blade" | "sword" | "stem";
  base: Vec3;
  mid: Vec3 | null;
  tip: Vec3;
  w: number;
  c: Rgb;
  line: Rgb | null;
  gloss: boolean;
  /** of its plant: how it sways, and the pot's rim (height) it sways from */
  seed: number;
  rim: number;
  thing: number;
  layer: Layer;
}
export interface Steam {
  at: Vec3;
  h: number;
  seed: number;
}
/** What lies on the floor and is part of it. Later ones over earlier. */
export interface Flat {
  rect: Rect;
  c: Rgb;
  a: number;
  room: string | null;
  /** an editor's rug or mat: round, rounded; null: a plain rectangle */
  rug: "round" | "square" | null;
  itemId: string | null;
}
export interface ClosedRoom {
  room: string;
  lid: Rect;
  lock: { i: number; j: number; z: number };
}
/** The white sign of the reception: one picture on a wall (scene/ paints it once). */
export interface SignPlate {
  text: string;
  wall: Side;
  /** the plate's left end as seen by a reader, its bottom, on the wall's face */
  at: Vec3;
  w: number;
  h: number;
}
/** A room's plate or a mark. */
export interface PlateInfo {
  key: string;
  name: string;
  plan: string;
  /** "#rrggbb" */
  hue: string;
  i: number;
  j: number;
  h: number;
  plain: boolean;
}

/** A floor, made once by buildFloor and never changed. What changes (who sits, which laptop is lit) is in the sim. */
export interface FloorModel {
  readonly n: FloorNo;
  readonly rooms: readonly Room[];
  readonly byId: ReadonlyMap<string, Room>;
  /** the walking grid's and the editor's */
  readonly objects: readonly PlanObject[];
  readonly seats: readonly Seat[];
  readonly spots: readonly Place[];
  /** the seats, then the spots: Place.id is the index */
  readonly places: readonly Place[];
  readonly benches: readonly Bench[];
  /** a resident's place by the hall's sofa */
  readonly bySofa: { i: number; j: number; face: readonly [number, number] } | null;
  readonly walls: readonly WallBox[];
  readonly things: readonly Thing[];
  readonly flats: readonly Flat[];
  readonly laptops: readonly Laptop[];
  readonly leaves: readonly Leaf[];
  readonly steam: readonly Steam[];
  readonly closed: readonly ClosedRoom[];
  readonly signs: readonly SignPlate[];
  readonly plates: readonly PlateInfo[];
  readonly bounds: Rect;
  readonly centre: readonly [number, number];
  /** height of the lecture's steps, 0 elsewhere */
  heightAt(i: number, j: number): number;
}
