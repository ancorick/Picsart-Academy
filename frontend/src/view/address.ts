// Links to a place: ?room=<a room> and ?who=<a person>. The address is a link to what the lessons' panel took the camera
// to; opened by whoever it was sent to, it takes the camera there. Opened again (a reload), the map is as it opens by itself.
import { groupKey } from "../config/words";
import { commands } from "./commands";
import { sessionNow } from "./session";
import { office } from "./store";

export type PlaceKind = "room" | "who";
export interface AskedPlace {
  kind: PlaceKind;
  name: string;
}

/** This page's address with that place in it, or with none; all else of it stays (?test, ?wear, the hash). */
export function linkTo(place: AskedPlace | null, href: string = location.href): URL {
  const url = new URL(href);
  url.searchParams.delete("room");
  url.searchParams.delete("who");
  if (place) url.searchParams.set(place.kind, place.name);
  return url;
}
/** The place into the address, without a step for "back". */
export function remember(place: AskedPlace | null): void {
  try {
    // (the state is passed on: the wardrobe knows by it that "back" shuts it)
    history.replaceState(history.state, "", linkTo(place));
  } catch {
    // a file:// page: the address stays
  }
}
/** What a link asks for; both given: the person. */
export function placeIn(search: string): AskedPlace | null {
  const asked = new URLSearchParams(search),
    who = groupKey(asked.get("who") ?? ""),
    room = groupKey(asked.get("room") ?? "");
  return who ? { kind: "who", name: who } : room ? { kind: "room", name: room } : null;
}
function isReload(): boolean {
  try {
    const [entry] = performance.getEntriesByType("navigation");
    return entry !== undefined && "type" in entry && entry.type === "reload";
  } catch {
    return false; // no such API: as a first visit
  }
}

const FIRST_MS = 300,
  AGAIN_MS = 500,
  /** a person's name comes with the schedule and the office's list: it is waited for so long */
  GIVE_UP_MS = 30_000;
/** Takes the camera to the place of the address once the map is up. Gives the stop. */
export function openAsked(): () => void {
  const place = placeIn(location.search);
  if (isReload()) {
    if (new URLSearchParams(location.search).has("room") || new URLSearchParams(location.search).has("who")) remember(null);
    return () => {};
  }
  if (!place) return () => {};
  const start = performance.now();
  let timer = setTimeout(look, FIRST_MS);
  function look(): void {
    if (place && sessionNow() && office().boot === "gone") {
      // (a room that is not there now never will be: the map stays as it opened)
      if (place.kind === "room") return void commands.goRoom(place.name);
      if (commands.goPerson(place.name) !== null) return;
    }
    if (performance.now() - start < GIVE_UP_MS) timer = setTimeout(look, AGAIN_MS);
  }
  return () => clearTimeout(timer);
}
