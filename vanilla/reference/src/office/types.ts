// What the building is made of, as data: the plan of a floor, the things that stand on it, a thing's shape for a turn of
// the camera. No React, no three.js, no page here or anywhere in office/.

/** 1 the first floor, 2 the second */
export type FloorNo = 1 | 2;
export type Vec2 = [number, number];
export type Vec3 = [number, number, number];
/** a colour, 0..255 each */
export type Rgb = readonly [number, number, number];
/** x0, y0, x1, y1 */
export type Rect = [number, number, number, number];
/** a box of the floor: x0, y0, x1, y1, z0, z1 (tiles) */
export type Box6 = [number, number, number, number, number, number];
/** a footprint, as order.ts reads it: x0, x1, y0, y1, z0, z1 (tiles; not a Box6: x's first) */
export type Footprint = [number, number, number, number, number, number];
/** the outward normal of a wall, on the floor */
export type Normal = readonly number[];
export type RoomSide = "i0" | "i1" | "j0" | "j1";

// ---------- the plan ----------
export interface Door {
  side: RoomSide;
  at: number;
  w?: number;
  [more: string]: unknown;
}
export interface Room {
  id: string;
  group: string;
  kind: string;
  name: string;
  plan?: string;
  caption?: string;
  noName: boolean;
  color: string;
  tint: string;
  tag: string;
  platform: string;
  i0: number;
  j0: number;
  w: number;
  d: number;
  doors: Door[];
  walls: boolean;
  nested: string | null;
  label: Vec2 | null;
  order: number;
  sub: boolean;
  card: boolean;
  kitchen?: { i0: number; j0: number; w: number; d: number };
  [more: string]: unknown;
}
/** A place to be: at (i, j), looking along i (flip) or j, to the plus side or (back) the minus one. */
export interface Spot {
  kind: "desk" | "stand" | "coffee" | (string & {});
  i: number;
  j: number;
  room: string;
  flip?: boolean;
  back?: boolean;
  teacher?: boolean;
  standing?: boolean;
  /** at ease on the hall's sofa */
  sofa?: boolean;
  [more: string]: unknown;
}
export interface DeskCard {
  id: string;
  role: string;
  label: string;
  short: string;
  state: string;
  gear?: string;
}
/** A person's place of the plan, with who sits there. */
export interface Seat {
  desk: DeskCard;
  id: string;
  room: string;
  i: number;
  j: number;
  flip: boolean;
  back: boolean;
  standing: boolean;
  stay: boolean;
  patrol: boolean;
  sprite: string;
  backSprite: string | null;
  color: string;
  tag: string;
  platform: string;
  person: string;
  teacher: boolean;
  [more: string]: unknown;
}
/** A piece of furniture, a wall or a glass of the plan (or of the admin panel: custom). Middle ci, cj; size L by D. */
export interface PlanItem {
  piece: string;
  ci: number;
  cj: number;
  L: number;
  D: number;
  room?: string;
  id?: string;
  /** its height in v1's units (0.03 m each) */
  H?: number;
  z?: number;
  flip?: boolean;
  /** lies on the floor */
  flat?: boolean;
  wall?: boolean;
  wallLike?: boolean;
  /** glass */
  alpha?: number | boolean;
  /** one can walk through it (a door) */
  passable?: boolean;
  /** drawn by a room's own model: it only keeps people out */
  noDraw?: boolean;
  /** drawn in code elsewhere */
  code?: boolean;
  gone?: boolean;
  seat?: boolean;
  custom?: boolean;
  legs?: boolean;
  top?: string;
  tint?: string;
  filter?: string;
  legColor?: string;
  grain?: boolean;
  n?: Normal;
  cut?: number;
  style?: string;
  laptops?: { x: number; y: number; face: string }[];
  [more: string]: unknown;
}
export interface FloorPlan {
  rooms: Room[];
  byId: Record<string, Room>;
  objects: PlanItem[];
  seats: Seat[];
  spots: Spot[];
  /** the benches people slide along (floor.ts) */
  benches?: Solid[];
  /** a resident's place by the hall's sofa */
  bySofa?: { i: number; j: number; face: Vec2 };
  [more: string]: unknown;
}

// ---------- the things, as solids ----------
/** What keeps people out, without being drawn: middle and size (tiles). */
export interface Blocker {
  ci: number;
  cj: number;
  L: number;
  D: number;
  [more: string]: unknown;
}
/** A laptop on a table: at, who it stands before, open (on) when somebody sits there. */
export interface Laptop {
  at: Vec2;
  user: Vec2;
  on?: boolean;
  [more: string]: unknown;
}
/** What all the things have. */
export interface SolidBase {
  fp?: Footprint;
  /** how much of its footprint may lie over another's before the two are one inside the other */
  fpE?: number;
  /** a wall or a part of one: its height follows the camera */
  wall?: boolean;
  n?: Normal | null;
  n2?: Normal;
  /** hangs on a wall with this outward normal: seen only while the wall stands up to it */
  onWall?: Normal | null;
  /** seen only from below / only on its own floor (the flight between the floors) */
  lowerOnly?: boolean;
  mainOnly?: boolean;
  seatPiece?: boolean;
  [more: string]: unknown;
}
export interface BoxSolid extends SolidBase {
  kind: "box";
  b: Box6;
  c: string;
  cut?: number;
  grain?: boolean;
  glass?: boolean;
  tall?: boolean;
  raise?: Normal;
  raiseAlways?: boolean;
  fold?: string | boolean;
  facing?: Normal;
  block?: boolean;
  roof?: unknown;
  /** the boxes against each of its sides (shapes.ts linkWalls) */
  adj?: { s: BoxSolid; a: number; b: number; line: boolean }[][];
  joins?: unknown;
}
/** A polygon of a mesh: its corners, its outward normal, its colour or the name of its material. */
export interface Face {
  pts: Vec3[];
  n: Vec3 | number[];
  mat: string | Rgb | number[];
  [more: string]: unknown;
}
/** A box of a mesh. */
export interface MeshBox {
  b: Box6;
  rgb?: Rgb | number[];
  [more: string]: unknown;
}
export interface MeshSolid extends SolidBase {
  kind: "mesh";
  faces?: Face[];
  boxes?: MeshBox[];
  fp: Footprint;
  laps?: Laptop[];
}
export interface PaneSolid extends SolidBase {
  kind: "pane";
  ax: 0 | 1;
  c: number;
  lo: number;
  hi: number;
  t: number;
  z0: number;
  z1: number;
}
export interface TableSolid extends SolidBase {
  kind: "table";
  laps: { l: Laptop; [more: string]: unknown }[];
}
/** A thing that draws itself on a 2D canvas for a turn of the camera. */
export interface CustomSolid extends SolidBase {
  kind: "custom";
  shape: (view: ShapeView) => Shape | null;
}
export interface SpriteSolid extends SolidBase {
  kind: "sprite";
  o: PlanItem;
  at: Vec2;
}
export interface OtherSolid extends SolidBase {
  kind: "cyl" | "sofa" | "vase" | "recwall" | "recend";
}
export type Solid =
  | BoxSolid
  | MeshSolid
  | PaneSolid
  | TableSolid
  | CustomSolid
  | SpriteSolid
  | OtherSolid;
/** What lies flat on the floor: a rug, a mark, a picture. */
export interface Flat {
  b?: Rect;
  c?: string;
  round?: boolean;
  sprite?: PlanItem;
  [more: string]: unknown;
}

// ---------- a thing's shape for a turn of the camera (camera space: pixels at zoom 1) ----------
export type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type Project = (x: number, y: number, z?: number) => Vec2;
/** The projection as a thing's shape is asked with it (projection.ts). */
export interface ShapeView {
  px: Project;
  depth: (x: number, y: number) => number;
  VC: number;
  VS: number;
  PX: number;
  ZPX: number;
  CX?: number;
  CY?: number;
  ctx?: Ctx2D;
  grain?: CanvasPattern | null;
  exact?: boolean;
  /** the camera is turning: things smaller than this on the screen are left out */
  lod?: number;
  [more: string]: unknown;
}
/** A piece of a shape: a filled or stroked path, or its own drawing. */
export interface Part {
  p?: Path2D;
  f?: string | CanvasPattern | CanvasGradient | null;
  s?: string;
  w?: number;
  draw?: (g: Ctx2D, ...more: any[]) => void;
  [more: string]: unknown;
}
export interface Shape {
  /** how near the eye */
  d: number;
  bb: Rect;
  parts: Part[] | null;
  fp?: Footprint;
  fpE?: number;
  plane?: { ax: 0 | 1; c: number; lo: number; hi: number };
  bake?: boolean;
  [more: string]: unknown;
}

// ---------- a room's own furniture (models/) ----------
/** What a room's model gives the floor: what it draws, what keeps people out, where they sit. */
export interface RoomModel {
  solids: Solid[];
  flats: Flat[];
  blockers: Blocker[];
  chairs: Partial<PlanItem>[];
  area: Rect;
  [more: string]: unknown;
}

// ---------- a floor made (floor.ts) ----------
export interface Mark {
  x: number;
  y: number;
  z: number;
  name: string;
}
export interface FloorModel {
  n: FloorNo;
  L: FloorPlan;
  marks: Mark[];
  solids: Solid[];
  flats: Flat[];
  /** the laptops by the tile their user sits on, "i|j" */
  laptops: Map<string, Laptop[]>;
  centre: Vec2;
  /** the shapes kept per turn (scene/turnview.ts) */
  views: Map<unknown, any>;
  /** the pictures of furniture to load (config/pieces.ts names) */
  needs: string[];
  heightAt: (i: number, j: number) => number;
}
