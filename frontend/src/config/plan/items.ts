// The furniture of the admin panel: what can be placed, what an item is, the standard list of each floor.
import type { FloorNo } from "../types";
import { ITEMS1 } from "./items1";
import { ITEMS2 } from "./items2";

export type ItemGroup = "Стены" | "Мебель" | "Растения и пол" | "Декор на стену";
/** line: a drag draws a strip of thickness t; rect: a drag draws a box; sprite: a click places it at its own size */
export type ItemMode = "line" | "rect" | "sprite";
export type ItemTypeId =
  | "white"
  | "low"
  | "glass"
  | "gdoor"
  | "wood"
  | "column"
  | "table"
  | "cowork"
  | "bench"
  | "counter"
  | "desk"
  | "desk-front"
  | "boss"
  | "pod"
  | "round"
  | "coffee"
  | "chair"
  | "sofa"
  | "armchair"
  | "bookshelf"
  | "sideboard"
  | "kitchen"
  | "fridge"
  | "cooler"
  | "board"
  | "backdrop"
  | "ring"
  | "plant-s"
  | "plant-m"
  | "plant-t"
  | "rug"
  | "mat"
  | "window"
  | "pictures"
  | "notice"
  | "photos"
  | "screen"
  | "cards";

/** Sizes in metres, L along x (west-east), D along y (north-south); H, legs, lift in units of 0.03 m. */
export interface ItemType {
  group: ItemGroup;
  name: string;
  mode: ItemMode;
  /** what stands on the map: the boxes' own shape ("box") or a piece of furniture */
  piece: string;
  L?: number;
  D?: number;
  /** a strip's thickness */
  t?: number;
  /** a box's side when only clicked */
  size?: number;
  H?: number;
  legs?: number;
  /** colour of its top, as given */
  top?: string;
  alpha?: number;
  /** drawn like the building's own walls */
  wallLike?: boolean;
  /** people walk through it */
  passable?: boolean;
  /** a long table with a divider and laptops, `seats` a side */
  cowork?: boolean;
  seats?: number;
  /** lies on the floor or hangs flat on a wall */
  flat?: boolean;
  /** hangs on a wall: L along it, D its thickness, `lift` over the floor */
  wall?: boolean;
  lift?: number;
}

/** A laptop on a table: from its middle, metres, and the side its user sits at. */
export type ItemLaptop = readonly [dx: number, dy: number, face: "n" | "s" | "e" | "w"];

/** A thing placed on a floor: metres, (x, y) its middle. Other keys an import brings are kept as they are. */
export interface FurnitureItem {
  id: string;
  type: ItemTypeId;
  x: number;
  y: number;
  L: number;
  D: number;
  /** height, over the type's own */
  H?: number;
  lift?: number;
  /** a sprite looks along x (east), else along y (south) */
  flip?: boolean;
  /** laptops a side, on a cowork */
  seats?: number;
  color?: "green";
  /** only a cowork's count: the tables' laptops stand by their chairs */
  laptops?: readonly ItemLaptop[];
}

const PLASTER = "#e8f8f5";
const WOODEN = "#e08a3c";
const GLASS = "#bfe7f2";
const sprite = (
  group: ItemGroup,
  name: string,
  piece: string,
  L: number,
  D: number,
  extra: Partial<ItemType> = {},
): ItemType => ({ group, name, piece, L, D, mode: "sprite", ...extra });
const decor = (name: string, piece: string, L: number, lift = 8): ItemType =>
  sprite("Декор на стену", name, piece, L, 0.1, { flat: true, lift, wall: true });

/** In the order of the panel's list. */
export const ITEM_TYPES: Readonly<Record<ItemTypeId, ItemType>> = {
  white: { group: "Стены", name: "Белая стена", piece: "box", H: 74, t: 0.4, mode: "line", wallLike: true, top: PLASTER },
  low: { group: "Стены", name: "Низкая стена", piece: "box", H: 18, t: 0.3, mode: "line", wallLike: true, top: PLASTER },
  glass: {
    group: "Стены",
    name: "Стеклянная перегородка",
    piece: "box",
    H: 42,
    t: 0.1,
    mode: "line",
    top: GLASS,
    alpha: 0.45,
  },
  gdoor: {
    group: "Стены",
    name: "Стеклянная дверь",
    piece: "box",
    H: 42,
    t: 0.1,
    mode: "line",
    passable: true,
    top: GLASS,
    alpha: 0.5,
  },
  wood: { group: "Стены", name: "Деревянная стенка", piece: "box", H: 40, t: 0.14, mode: "line", top: WOODEN },
  column: {
    group: "Стены",
    name: "Колонна",
    piece: "box",
    H: 74,
    t: 0.5,
    size: 0.5,
    mode: "rect",
    wallLike: true,
    top: PLASTER,
  },
  table: {
    group: "Мебель",
    name: "Стол (квадратный)",
    piece: "box",
    H: 22,
    legs: 18,
    t: 1.3,
    size: 1.3,
    mode: "rect",
    top: "#e2c08a",
  },
  // a long white table with a soft grey divider down the middle, a laptop in front of every chair
  cowork: {
    group: "Мебель",
    name: "Стол с перегородкой и ноутбуками",
    piece: "box",
    H: 22,
    legs: 19,
    t: 0.9,
    L: 0.9,
    D: 3.5,
    seats: 3,
    mode: "rect",
    cowork: true,
    top: "#ffffff",
  },
  bench: { group: "Мебель", name: "Стул-скамейка", piece: "box", H: 13, legs: 9, t: 0.45, mode: "line", top: "#8a5a2e" },
  counter: { group: "Мебель", name: "Стойка", piece: "box", H: 26, t: 0.6, mode: "line", top: "#e2c08a" },
  desk: sprite("Мебель", "Рабочий стол", "work-desk", 1.1, 0.75),
  "desk-front": sprite("Мебель", "Рабочий стол (спереди)", "work-desk-front", 1.1, 0.75),
  boss: sprite("Мебель", "Стол руководителя", "ceo-desk", 2.0, 1.0),
  pod: sprite("Мебель", "Рабочий блок на двоих", "platform-pod", 1.75, 0.9),
  round: sprite("Мебель", "Круглый стол", "meeting-table", 1.3, 1.3),
  coffee: sprite("Мебель", "Журнальный столик", "coffee-table", 1.0, 0.55),
  chair: sprite("Мебель", "Стул", "chair", 0.38, 0.38),
  sofa: sprite("Мебель", "Диван", "sofa", 2.2, 0.8),
  armchair: sprite("Мебель", "Кресло", "armchair", 0.65, 0.65),
  bookshelf: sprite("Мебель", "Книжный шкаф", "bookshelf", 0.55, 1.4),
  sideboard: sprite("Мебель", "Комод", "sideboard", 1.0, 0.5),
  kitchen: sprite("Мебель", "Кухонный блок", "kitchen", 2.2, 0.7),
  fridge: sprite("Мебель", "Холодильник", "fridge", 0.62, 0.62),
  cooler: sprite("Мебель", "Кулер", "water-cooler", 0.45, 0.45),
  board: sprite("Мебель", "Доска на подставке", "whiteboard", 0.5, 1.4),
  backdrop: sprite("Мебель", "Фотофон", "photo-backdrop", 1.4, 1.2),
  ring: sprite("Мебель", "Кольцевая лампа", "ring-light", 0.5, 0.5),
  "plant-s": sprite("Растения и пол", "Растение маленькое", "plant-small", 0.4, 0.4),
  "plant-m": sprite("Растения и пол", "Растение среднее", "plant-medium", 0.5, 0.5),
  "plant-t": sprite("Растения и пол", "Растение высокое", "plant-tall", 0.55, 0.55),
  rug: sprite("Растения и пол", "Круглый ковёр", "rug-round", 2.8, 2.8, { flat: true }),
  mat: sprite("Растения и пол", "Коврик", "helper-mat", 0.75, 0.75, { flat: true }),
  // the map has never drawn these: only the panel's outline shows them
  window: decor("Окно", "window", 1.275),
  pictures: decor("Картины", "pictures", 0.775),
  notice: decor("Доска объявлений", "noticeboard", 1.15),
  photos: decor("Фотостена", "photo-wall", 1.15),
  screen: decor("Настенный экран", "wall-screen", 2.0, 4),
  cards: decor("Стенд с карточками", "qa-cards", 1.15),
};

/**
 * Is it something the map can place (an import is asked this)? The id is not looked at: the panel gives a missing one.
 * hasOwn: a type called "constructor" is no type.
 */
export function isFurnitureItem(v: unknown): v is FurnitureItem {
  if (typeof v !== "object" || v === null) return false;
  const it = v as Record<string, unknown>;
  const size = (k: string): number => (typeof it[k] === "number" && Number.isFinite(it[k]) ? it[k] : NaN);
  return (
    typeof it.type === "string" &&
    Object.hasOwn(ITEM_TYPES, it.type) &&
    !Number.isNaN(size("x")) &&
    !Number.isNaN(size("y")) &&
    size("L") > 0 &&
    size("D") > 0
  );
}

/** The standard furniture of a floor, a fresh copy: the panel changes its list. */
export function defaultItems(n: FloorNo): FurnitureItem[] {
  return (n === 1 ? ITEMS1 : ITEMS2).map(it => ({ ...it }));
}
