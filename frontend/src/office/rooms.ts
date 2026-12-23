// The rooms of a floor's plan, with their doors and open edges: the PDF's points turned into tiles.
import type { FloorSource, Gap } from "../config/plan/types";
import { PT, X, Y, m } from "../config/plan/units";
import { LANDING } from "./storeys";
import type { Room, RoomSide } from "./types";

export interface Rooms {
  rooms: Room[];
  byId: Map<string, Room>;
}
export const byIdOf = (rooms: readonly Room[]): Map<string, Room> => new Map(rooms.map(r => [r.id, r]));

const CLASS = /^(Classroom|Meeting room)/, SHUT = /staff only/i;

export function buildRooms(source: Pick<FloorSource, "groups" | "pieces" | "doors" | "open">): Rooms {
  const groups = new Map(source.groups.map(g => [g.id, g]));
  const rooms = source.pieces.map((p): Room => {
    const g = groups.get(p.group ?? p.id);
    if (!g) throw new Error(`${p.id}: no such group of rooms`);
    const [x0, y0, x1, y1] = p.box, caption = g.caption ?? "", what = caption || g.plan;
    return {
      id: p.id,
      group: g.id,
      name: g.name,
      plan: g.plan,
      caption,
      noName: !!g.noName,
      color: g.color,
      i0: m(X(x0)),
      j0: m(Y(y0)),
      w: m(X(x1) - X(x0)),
      d: m(Y(y1) - Y(y0)),
      walls: p.walls !== false,
      nested: p.nested ?? null,
      doors: [],
      label: p.label ? [m(p.label[0]), m(p.label[1])] : null,
      sub: !!p.sub,
      tiled: !!p.tiles,
      closed: SHUT.test(what) || SHUT.test(g.name),
      classroom: CLASS.test(what),
    };
  });
  const byId = byIdOf(rooms);
  for (const gap of source.doors) addGap(byId, gap, false);
  for (const gap of source.open) addGap(byId, gap, true);
  return { rooms, byId };
}

/** Which side of the room the line is, and where the middle of the gap is along it. */
export function edgeOf(r: Room, axis: "v" | "h", line: number, from: number, to: number): { side: RoomSide; at: number } {
  const mid = (from + to) / 2, near = 0.06;
  if (axis === "h") {
    const j = m(Y(line)), at = m(X(mid)) - r.i0;
    if (Math.abs(j - r.j0) < near) return { side: "j0", at };
    if (Math.abs(j - (r.j0 + r.d)) < near) return { side: "j1", at };
  } else {
    const i = m(X(line)), at = m(Y(mid)) - r.j0;
    if (Math.abs(i - r.i0) < near) return { side: "i0", at };
    if (Math.abs(i - (r.i0 + r.w)) < near) return { side: "i1", at };
  }
  throw new Error(`${r.id} has no wall on ${axis}=${line}`);
}
/** A gap is written down with both rooms it joins. */
function addGap(byId: ReadonlyMap<string, Room>, [a, b, axis, line, from, to]: Gap, open: boolean): void {
  for (const id of [a, b]) {
    if (!id) continue;
    const r = byId.get(id);
    if (!r) throw new Error(`a door of ${id}: no such room`);
    r.doors.push({ ...edgeOf(r, axis, line, from, to), half: m((to - from) / PT / 2), to: id === a ? b : a, open });
  }
}

/**
 * Floor 2's opening for the stairs is a landing down to the flight's top, and the void south of it. The furniture finds
 * its room in the plan's own rooms first (what is put over the void belongs to the stairs, and goes with them); the walls,
 * the ground and the people take these.
 */
export function withLanding(rooms: readonly Room[]): Rooms {
  const list = rooms.map(r => (r.id === "hall2-st" ? { ...r, j0: m(LANDING.y0), d: m(LANDING.y1 - LANDING.y0) } : r));
  return { rooms: list, byId: byIdOf(list) };
}
