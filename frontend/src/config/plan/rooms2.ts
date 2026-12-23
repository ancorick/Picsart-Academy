// The second floor's rooms (Code_Republic_Final_II_Floor.pdf), in the first floor's frame. Where two colour fills of the
// drawing are 4.2 pt apart (a wall) the edge is the wall's middle. The middle and the east of the south half is not a part
// of this floor: it is open to the floor below.
import { GROUPS1, named } from "./rooms1";
import type { Gap, RoomGroup, RoomPiece } from "./types";
import { EAST, NORTH, WEST } from "./units";

const GROUPS: readonly Omit<RoomGroup, "name" | "n">[] = [
  { id: "c2", plan: "Classroom 2", title: "Claude Shannon", color: "#FACC15" },
  { id: "c3", plan: "Classroom 3", title: "Donald Knuth", color: "#FB923C" },
  { id: "c4", plan: "Classroom 4", title: "Alan Turing", color: "#22C55E" },
  { id: "c5", plan: "Classroom 5", title: "William Shockley", color: "#8B5CF6" },
  { id: "staff", plan: "Staff", title: "Work Space", caption: "Work Space", color: "#94A3B8" },
  { id: "m1", plan: "Meeting room 1", title: "Proxima", color: "#F472B6" },
  { id: "m2", plan: "Meeting room 2", title: "Darth Vader", color: "#EC4899" },
  { id: "m3", plan: "Meeting room 3", title: "Sirius", color: "#DB2777" },
  { id: "call1", plan: "Call room 1", color: "#818CF8" },
  { id: "call2", plan: "Call room 2", color: "#6366F1" },
  { id: "hall2", plan: "Hallway", noName: true, color: "#10B981" },
];
export const GROUPS2: readonly RoomGroup[] = named(GROUPS, GROUPS1.length);

// Wall lines, PDF points. The user's own walls (2026-11-25) correct the plan: the meeting rooms run from the glass front at
// y 7.7 m to y 11.1 m, Proxima and Darth Vader meet at x 7.4 m, Sirius ends at x 16.85 m; the hallway's bay reaches y 10.3 m
// and x 24.9 m, where a glass partition with a glass door closes off the hallway's east end.
export const W2 = {
  c4e: 314.65,
  hallN: 317.8,
  callE: 223.35,
  call12: 360.75,
  c5N: 406.1,
  c5E: 284.3,
  meetN: 362.4,
  meetS: 458.93,
  m12: 368.0,
  m23: 518.45,
  m3E: 636.27,
  c3W: 662.2,
  c23: 831.5,
  hallE_S: 397.2,
  part: 864.81,
  bayS: 436.22,
  stairE: 664.9,
  stairS: 450.5,
  stairEnd: 537.0,
  SOUTH2: 657.4,
} as const;

export const PIECES2: readonly RoomPiece[] = [
  { id: "c4", box: [WEST, NORTH, W2.c4e, W2.hallN], label: [2.7, 3.6], card: true },
  { id: "staff", box: [W2.c4e, NORTH, W2.c3W, W2.hallN], label: [10.3, 3.6], card: true },
  // (Classroom 3 runs on east to the partition's line since its renovation: the wall between it and Classroom 2 stands
  // in line with the glass door of the hallway's east end)
  { id: "c3", box: [W2.c3W, NORTH, W2.part, W2.hallN], label: [20.9, 3.6], card: true },
  { id: "c2", box: [W2.part, NORTH, EAST, W2.hallN], label: [27.0, 3.6], card: true },
  { id: "call1", box: [WEST, W2.hallN, W2.callE, W2.call12], label: [1.15, 6.9], card: true },
  { id: "call2", box: [WEST, W2.call12, W2.callE, W2.c5N], label: [1.15, 8.5], card: true },
  { id: "c5", box: [WEST, W2.c5N, W2.c5E, W2.SOUTH2], label: [2.2, 14.0], card: true },
  { id: "m1", box: [W2.c5E, W2.meetN, W2.m12, W2.meetS], label: [5.9, 9.4], card: true },
  { id: "m2", box: [W2.m12, W2.meetN, W2.m23, W2.meetS], label: [10.0, 9.4], card: true },
  { id: "m3", box: [W2.m23, W2.meetN, W2.m3E, W2.meetS], label: [14.8, 9.4], card: true },
  // the hallway: north of the meeting rooms, a west arm by the call rooms, the east hallway, its bay to the south (to the
  // stairs) and the east end behind the glass partition
  { id: "hall2", box: [W2.c5E, W2.hallN, W2.m3E, W2.meetN], label: [12.5, 6.9], card: true },
  { id: "hall2-w", group: "hall2", box: [W2.callE, W2.hallN, W2.c5E, W2.c5N] },
  { id: "hall2-e", group: "hall2", box: [W2.m3E, W2.hallN, W2.part, W2.hallE_S] },
  { id: "hall2-ee", group: "hall2", box: [W2.part, W2.hallN, EAST, W2.hallE_S] },
  { id: "hall2-s", group: "hall2", box: [W2.m3E, W2.hallE_S, W2.part, W2.bayS] },
  // the stairs down to the first floor (the plan's flight x 16.85..17.86 m, y 10.3..13.85 m): no walls
  { id: "hall2-st", group: "hall2", box: [W2.m3E, W2.bayS, W2.stairE, W2.stairEnd], walls: false },
];

/** Door gaps, from the plan's door arcs (the meeting rooms and Donald Knuth have glass doors: items2.ts). */
export const DOORS2: readonly Gap[] = [
  ["c4", "hall2", "h", W2.hallN, 288.0, 311.0],
  ["call1", "hall2-w", "v", W2.callE, 320.0, 342.0],
  ["call2", "hall2-w", "v", W2.callE, 364.0, 386.0],
  ["c5", "hall2-w", "h", W2.c5N, 258.0, 281.0],
];

// Edges with no plaster wall: the Work Space is open to the hallway, the hallway's pieces join, and where the user put glass
// the glass of items2.ts stands on the open edge.
export const OPEN2: readonly Gap[] = [
  ["staff", "hall2", "h", W2.hallN, W2.c4e, W2.m3E],
  ["staff", "hall2-e", "h", W2.hallN, W2.m3E, W2.c3W],
  ["c3", "hall2-e", "h", W2.hallN, W2.c3W, W2.part],
  // Classroom 2's south side behind the glass partition: no wall at all, the class is open to the end of the hallway
  ["c2", "hall2-ee", "h", W2.hallN, W2.part, EAST],
  ["hall2-w", "hall2", "v", W2.c5E, W2.hallN, W2.meetN],
  ["hall2", "hall2-e", "v", W2.m3E, W2.hallN, W2.meetN],
  ["hall2-e", "hall2-ee", "v", W2.part, W2.hallN, W2.hallE_S],
  ["hall2-e", "hall2-s", "h", W2.hallE_S, W2.m3E, W2.part],
  ["hall2-s", "hall2-st", "h", W2.bayS, W2.m3E, W2.stairE],
  ["m1", "hall2", "h", W2.meetN, W2.c5E, W2.m12],
  ["m2", "hall2", "h", W2.meetN, W2.m12, W2.m23],
  ["m3", "hall2", "h", W2.meetN, W2.m23, W2.m3E],
  ["m3", "hall2-e", "v", W2.m3E, W2.meetN, W2.hallE_S],
  ["m3", "hall2-s", "v", W2.m3E, W2.hallE_S, W2.bayS],
];
