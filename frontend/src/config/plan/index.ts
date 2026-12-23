// The plans of both floors, as data.
import type { FloorNo } from "../types";
import { FURNISH1 } from "./furnish1";
import { FURNISH2 } from "./furnish2";
import { ITEMS1 } from "./items1";
import { ITEMS2 } from "./items2";
import { DOORS1, GROUPS1, OPEN1, PIECES1 } from "./rooms1";
import { DOORS2, GROUPS2, OPEN2, PIECES2 } from "./rooms2";
import type { FloorSource } from "./types";

export * from "./types";
export * from "./units";
export { ITEM_TYPES, defaultItems, isFurnitureItem } from "./items";
export type { FurnitureItem, ItemGroup, ItemLaptop, ItemMode, ItemType, ItemTypeId } from "./items";

export const PLANS: Readonly<Record<FloorNo, FloorSource>> = {
  1: { n: 1, groups: GROUPS1, pieces: PIECES1, doors: DOORS1, open: OPEN1, furnish: FURNISH1, items: ITEMS1 },
  2: { n: 2, groups: GROUPS2, pieces: PIECES2, doors: DOORS2, open: OPEN2, furnish: FURNISH2, items: ITEMS2 },
};
