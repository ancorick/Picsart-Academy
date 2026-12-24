// What the panels and the map have in common, as one zustand store. Only what changes now and then lives here: what
// changes every frame is in view/screen.ts, the people are in the sim. Written by commands and by the owner of a field.
import { create } from "zustand";
import type { FloorNo } from "../config/types";
import type { Profile } from "../config/profile";
import type { ScheduleItem } from "../config/schedule";
import type { CharacterStatus, Member } from "../events/api/types";
import type { Other } from "./profile";
import type { QualityLevel, QualityMode } from "./quality";

/** the panels of which only one is open at a time */
export type Panel = "time" | "logs" | "admin" | "settings" | "more";
/** the window over the map: the word to a newcomer, signing in, signing up, one's own account */
export type Door = "invite" | "login" | "register" | "me";
/** what the small dark label at the pointer says; where it is: tipAt of view/screen.ts */
export interface Tip {
  dot: string;
  title: string;
  text: string;
}
/** the office's own numbers of one day: how many a group has, how many came */
export interface GroupNumbers {
  day: string;
  groups: Readonly<Record<string, { expected: number | null; present: number | null }>>;
}
export interface OfficeState {
  /** the floor shown (with both: the one gone from) */
  floor: FloorNo;
  /** both floors at once, asked for; the way back is still going when false: view/both.ts */
  both: boolean;
  /** the moment picked in the time box; null: now */
  moment: Date | null;
  /** minutes of the day of the moment shown, Yerevan; changes once a minute and with the moment */
  minute: number;
  /** null: not come yet */
  schedule: readonly ScheduleItem[] | null;
  numbers: GroupNumbers | null;
  /** what teachers and staff say today, by their name in groupKey() and lower case: the bubbles over their heads */
  says: ReadonlyMap<string, string>;

  /** the visitor's account; null: not signed in */
  member: Member | null;
  /** the visitor's own person with the office's service; removed: an admin deleted them; null: not sent to it */
  mine: CharacterStatus | "removed" | null;
  /** the visitor's other people: each under a name of its own, on the map as everybody's */
  others: readonly Other[];
  /** a new person waits for an admin; null: not known */
  approval: boolean | null;
  /** an admin or a teacher is signed in here: the logs and the page "Управление" are theirs (app/signedIn.ts) */
  staff: boolean;
  /** an admin: the editor is theirs */
  admin: boolean;
  /** the admin's choice: the map turns to any angle (view/freeTurn.ts); for the others it changes nothing */
  freeTurn: boolean;
  panel: Panel | null;
  lessons: boolean;
  search: boolean;
  wardrobe: boolean;
  door: Door | null;
  /** a newcomer was spoken to, or there was no need: the other cards may come */
  greeted: boolean;
  tip: Tip | null;
  /** CSS px of the window's foot covered by a sheet */
  covered: number;
  /** the loading card: on, fading, gone */
  boot: "on" | "fading" | "gone";
  /** there is no map: no WebGL 2 here, or it was lost and did not come back, or the map's own code fell or never came */
  nogl: "none" | "lost" | "fell" | null;

  qualityMode: QualityMode;
  qualityAsked: QualityMode | null;
  quality: QualityLevel;

  /** the room whose plate is pointed at or tapped: its card is open */
  openRoom: string | null;
  /** the room looked at: the rest of the floor is dimmed */
  focusRoom: string | null;
  /** rooms whose card exists now, opening or closing; set only when the set changes */
  cards: readonly string[];
  /** n null: no pill */
  viewers: { n: number | null; eye: boolean };
  profile: Profile | null;
  /** +1 when a floor is made anew (the editor) */
  floorRev: Readonly<Record<FloorNo, number>>;
}

export const useOffice = create<OfficeState>()(() => ({
  floor: 1,
  both: false,
  moment: null,
  minute: 0,
  schedule: null,
  numbers: null,
  says: new Map(),
  member: null,
  mine: null,
  approval: null,
  others: [],
  staff: false,
  admin: false,
  freeTurn: true,
  panel: null,
  lessons: false,
  search: false,
  wardrobe: false,
  door: null,
  greeted: false,
  tip: null,
  covered: 0,
  boot: "on",
  nogl: null,
  qualityMode: "auto",
  qualityAsked: null,
  quality: "high",
  openRoom: null,
  focusRoom: null,
  cards: [],
  viewers: { n: null, eye: false },
  profile: null,
  floorRev: { 1: 0, 2: 0 },
}));
export const office = useOffice.getState;
export const setOffice = useOffice.setState;
export const adminOpen = (s: OfficeState): boolean => s.panel === "admin";
