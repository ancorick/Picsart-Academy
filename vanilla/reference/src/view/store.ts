// What the page shows and what is chosen on it, in one place: the panels are drawn by it (useOffice), the scene looks at
// it (office()). Nobody writes here but the commands' own makers (app/, scene/start.ts and a panel for what is its own).
// Nothing that changes with every frame is kept here: that is in session.ts and in the scene.
import { create } from "zustand";
import type { ScheduleItem } from "../config/schedule";
import type { FloorNo, PlanItem } from "../office/types";

/** The hint by the pointer: who or what is under it. */
export interface Tip {
  /** the colour of its dot */
  dot: string;
  title: string;
  text: string;
  /** the pointer, screen pixels */
  x: number;
  y: number;
}
/** An item of the editor about to be placed: where it would stand. */
export type Ghost = PlanItem & { ci: number; cj: number; L: number; D: number };

export interface OfficeState {
  /** the floor shown */
  floor: FloorNo;
  /** both floors at once */
  both: boolean;
  /** the moment chosen (null: now) */
  moment: Date | null;
  /** the rooms' schedule (null: not come yet) */
  schedule: ScheduleItem[] | null;
  /** counts the times the lessons on now were looked at: a panel that lists them draws itself anew by it */
  lessonsAt: number;
  /** what people wrote to show over their characters: a name in small letters -> the line */
  says: ReadonlyMap<string, string>;
  /** the loading card has gone, the map is up */
  ready: boolean;
  /** the hint by the pointer (null: none) */
  tip: Tip | null;
  /** px of the screen's bottom under a phone's sheet */
  covered: number;
  /** the floor's editor: open; the item chosen in it; the one about to be placed; a drag of its own going on */
  admin: boolean;
  selected: string | null;
  ghost: Ghost | null;
  dragging: boolean;
}

export const useOffice = create<OfficeState>()(() => ({
  floor: 1,
  both: false,
  moment: null,
  schedule: null,
  lessonsAt: 0,
  says: new Map(),
  ready: false,
  tip: null,
  covered: 0,
  admin: false,
  selected: null,
  ghost: null,
  dragging: false,
}));
/** The state as it is now, outside of React. */
export const office = useOffice.getState;
export const setOffice = useOffice.setState;
