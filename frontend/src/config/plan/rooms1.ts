// The first floor's rooms, from the plan's vector drawing (Code_Republic_1-in_hark.pdf): outlines from the colour fills,
// doors from the gaps in the wall strokes. PDF points; labels in metres.
import { tr } from "../lang";
import type { Gap, RoomGroup, RoomPiece } from "./types";
import { EAST, NORTH, SOUTH, WEST } from "./units";

const GROUPS: readonly Omit<RoomGroup, "name" | "n">[] = [
  { id: "lecture", plan: "Lecture hall", title: "Ada Lovelace", caption: "Classroom", color: "#FB923C" },
  { id: "aquarium", plan: "Aquarium", title: "Work Space", caption: "Work Space", color: "#06B6D4" },
  { id: "general", plan: "General zone", title: "Hall", caption: "Hall", color: "#94A3B8" },
  { id: "library", plan: "Library", title: "David Blackwell", caption: "Classroom", color: "#22C55E" },
  { id: "managers", plan: "Managers", title: "Green Space", caption: "Green Space", color: "#EAB308" },
  { id: "kitchen", plan: "Kitchen", title: "Kitchen", caption: "Classroom", color: "#38BDF8" },
  { id: "reception", plan: "Reception", title: "Study Place", caption: "Study Place", color: "#F59E0B" },
  { id: "studio", plan: "Studio", title: "Vardan Grigoryan", caption: "Teacher", color: "#8B5CF6" },
  { id: "storage", plan: "Storage", title: "Storage", caption: "Staff Only", color: "#A1887F" },
  { id: "cleaning", plan: "Cleaning room", title: "Staff Only", caption: "Staff Only", color: "#F472B6" },
  { id: "meeting", plan: "Meeting room", title: "Grace Hopper", caption: "Classroom", color: "#A78BFA" },
];
/** a room with no title of its own is "Аудитория n" */
export const named = (groups: readonly Omit<RoomGroup, "name" | "n">[], before: number): RoomGroup[] =>
  groups.map((g, k) => ({ ...g, name: g.title || tr("Аудитория {0}", before + k + 1), n: before + k + 1 }));
export const GROUPS1: readonly RoomGroup[] = named(GROUPS, 0);

// The Hall is an L / T of several rectangles. The Lecture hall is x 5.1..16.4, y 10.1..19.6, from the user's walls.
// walls: false = an open zone with no walls (Work Space and Green Space are carpet zones of the Hall).
export const PIECES1: readonly RoomPiece[] = [
  { id: "library", box: [WEST, NORTH, 310.1, 332.7], label: [2.7, 5.6], card: true },
  { id: "studio", box: [WEST, 332.7, 253.4, 430.5], label: [1.7, 8.3], card: true },
  { id: "storage", box: [WEST, 430.5, 302.7, SOUTH], label: [2.2, 13.0], card: true },
  { id: "lecture", box: [302.7, 430.5, 623.5, SOUTH], label: [14.9, 15.4], card: true },
  { id: "general", box: [310.1, NORTH, 867.3, 390.1], label: [19.6, 7.5], card: true },
  { id: "general-p", group: "general", box: [253.4, 332.7, 310.1, 390.1] },
  { id: "general-pb", group: "general", box: [253.4, 390.1, 302.7, 430.5], walls: false },
  { id: "general-ln", group: "general", box: [302.7, 390.1, 623.5, 430.5], walls: false },
  { id: "general-s", group: "general", box: [623.5, 390.1, 775.4, SOUTH], label: [18.3, 17.2], sub: true },
  { id: "general-e", group: "general", box: [775.4, 390.1, 867.3, 410.4] },
  { id: "reception", box: [775.4, 410.4, 867.3, SOUTH], label: [23.4, 10.7], card: true },
  { id: "kitchen", box: [867.3, NORTH, EAST, 331.0], tiles: true, label: [28.2, 2.4], card: true },
  { id: "cleaning", box: [867.3, 331.0, EAST, 397.2], label: [28.0, 8.2], card: true },
  // a walled room in the Hall's north-west, from the library's wall to x 9.28 m; its south wall goes on from the library's
  {
    id: "meeting",
    box: [310.1, NORTH, 421.35, 332.7],
    nested: "general",
    label: [7.3, 6.15],
    card: true,
  },
  {
    id: "aquarium",
    box: [624.2, 218.9, 839.9, 340.2],
    walls: false,
    nested: "general",
    label: [20.3, 3.1],
    card: true,
  },
  {
    // Green Space as the owner drew it: from Grace Hopper's wall to Work Space, from the windows to Ada Lovelace's wall
    id: "managers",
    box: [421.0, NORTH, 624.2, 390.1],
    walls: false,
    nested: "general",
    label: [12.9, 7.5],
    card: true,
  },
  // its green booths by Ada Lovelace's wall (x 9.65..16.4), and the long table by the windows north of Work Space, to the CEO's plants
  { id: "managers-s", group: "managers", box: [431.9, 390.1, 623.5, 430.5], walls: false, nested: "general-ln" },
  { id: "managers-e", group: "managers", box: [624.2, NORTH, 680.3, 186.4], walls: false, nested: "general" },
];

/** Door gaps along a shared wall. */
export const DOORS1: readonly Gap[] = [
  ["library", "general-p", "h", 332.7, 255.0, 310.1], // library south wall: a wide empty gap from the west piece to the library corner, no door
  ["studio", "general-p", "v", 253.4, 332.7, 359.0], // studio east wall, north end
  ["storage", "general-pb", "h", 430.5, 255.0, 302.7], // storage north wall, east end (the storage, the studio and the Lecture hall share the line y 10.1)
  ["lecture", "general-s", "v", 623.5, 445.6, 470.3], // lecture hall east wall: the doorway near its north end, .87 m (x 16.4, y 10.63..11.5); the owner had it moved south from the corner
  ["kitchen", "general", "v", 867.3, 304.0, 331.0], // kitchen west wall, south end
  ["cleaning", "general", "v", 867.3, 361.0, 390.1], // cleaning room west wall
  ["meeting", null, "v", 421.35, 143.8, 177.9], // the meeting room's door: the north end of its east wall, 1.2 m, as on the plan (a glass door stands in it)
];

/** Edges with no wall at all, the two sides of one open boundary. */
export const OPEN1: readonly Gap[] = [
  ["general", "general-p", "v", 310.1, 332.7, 390.1],
  ["general-p", "general-pb", "h", 390.1, 253.4, 302.7],
  ["general", "general-ln", "h", 390.1, 310.1, 623.5],
  ["general", "general-s", "h", 390.1, 623.5, 775.4],
  ["general-p", "general-ln", "h", 390.1, 302.7, 310.1],
  ["general-pb", "general-ln", "v", 302.7, 390.1, 430.5],
  ["general-ln", "general-s", "v", 623.5, 390.1, 430.5],
  ["general", "general-e", "h", 390.1, 775.4, 867.3],
  ["general-s", "general-e", "v", 775.4, 390.1, 410.4],
  ["general-s", "reception", "v", 775.4, 410.4, SOUTH],
  ["general-e", "reception", "h", 410.4, 775.4, 867.3],
];
