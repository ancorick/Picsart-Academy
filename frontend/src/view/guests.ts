// The people the other visitors made, on this visitor's map too: those the office's service has let in, asked for again
// and again, so that one made on another device comes in at the door here. This browser's own others are among them.
// The last answer is kept: the page opened again, they are inside from the start, not in a line at the door.
import { BACKEND } from "../config/backend";
import { asWorn } from "../config/wear";
import { characterApi } from "../events/api/character";
import { createClient } from "../events/api/client";
import type { Guest } from "../sim/types";
import { commands } from "./commands";
import { read, store } from "./kept";
import { sessionNow } from "./session";

const KEY = "office-guests",
  ASK_MS = 60_000;
const api = characterApi(createClient({ base: () => BACKEND, token: () => null, onExpired: () => {} }));

let there: readonly Guest[] = [],
  /** this browser's own that are let in: the service's list has some of them only when they are many, and is a moment late */
  ours: readonly Guest[] = [],
  /** the one the visitor goes by now: on the map as their own */
  own = "",
  timer: ReturnType<typeof setInterval> | undefined;

/** Those kept from before: what is not one is left out. */
function parse(kept: string | null): Guest[] {
  try {
    const list = JSON.parse(kept ?? "[]") as unknown;
    if (!Array.isArray(list)) return [];
    return (list as Partial<Record<keyof Guest, unknown>>[]).flatMap((g) =>
      typeof g?.id === "string" && typeof g.person === "string" && Array.isArray(g.wear)
        ? [{ id: g.id, person: g.person, wear: asWorn(g.wear.map(String)), teacher: g.teacher === true }]
        : [],
    );
  } catch {
    return [];
  }
}
function show(): void {
  const sim = sessionNow()?.sim;
  if (!sim) return;
  const mine = new Set(ours.map((g) => g.id)),
    list = [...ours, ...there.filter((g) => !mine.has(g.id))].filter((g) => g.id !== own),
    stay = new Set(list.map((g) => g.id));
  for (const p of sim.people) if (p.guest && !p.me && !stay.has(p.guest)) commands.forget(p);
  sim.setGuests(list);
}
/** This browser's own: the one gone by now ("": none, or not sent), and the others let in. */
export function setOurs(id: string, others: readonly Guest[]): void {
  own = id;
  ours = others;
  show();
}
export async function askGuests(): Promise<void> {
  const got = await api.all().catch(() => null);
  if (!got) return; // (no answer: as it was)
  there = got.characters.map(({ id, name, wear, teacher }) => ({ id, person: name, wear: asWorn(wear), teacher: !!teacher }));
  store(KEY, there);
  show();
}
/** At the start, one's own on the map already. */
export function startGuests(): void {
  there = parse(read(KEY));
  show();
  if (!BACKEND || timer) return;
  void askGuests();
  timer = setInterval(() => {
    if (!document.hidden) void askGuests();
  }, ASK_MS);
}
