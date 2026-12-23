// @ts-nocheck
// The visitor's own person (FEATURES.profile): a student's small profile, made in the settings (wardrobe.js): their name
// and surname, both asked for, and what their white robot has on, in what colours (wear.js). They are one more of the building's people:
// added, they come in at the main door and live as anybody free does (crowd.js), of either floor, by the stairs too; at
// nobody's lesson, never one of the staff, not lent to the other floor's lessons. Their name is over their head at any
// zoom (names.js), the search finds them. The page opened again, they are somewhere on the first floor already.
// Kept in this browser only: nothing of it is sent anywhere, and nobody else sees them on their map.
// app.js's state: state.js.
import { app } from "../scene/context";
import { FEATURES } from "../config/features";
import { asWorn } from "../config/wear";
import { trackPerson } from "../scene/names";
import { FOCUS, followPerson, focusedPerson, unfocus } from "../scene/focus";

export const PROFILE = FEATURES.profile;
export const ME_COLOR = "#6366f1";
/** @typedef {{ first: string, last: string, wear: string[] }} Profile */
const KEY = "office-v2-me";
export const NAME_MAX = 24;

/** A name as written, its spaces tidied. @param {unknown} s */
export const tidy = s =>
  String(s ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .join(" ")
    .slice(0, NAME_MAX)
    .trim();
/** Is it a name: letters of any alphabet, two at least, and what stands between them. @param {string} s */
export const isName = s => /^[\p{L}\p{M}'’ʼ. -]+$/u.test(s) && (s.match(/\p{L}/gu) || []).length > 1;

/** @returns {Profile | null} */
function read() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || "null"),
      first = tidy(p?.first),
      last = tidy(p?.last);
    if (!isName(first) || !isName(last)) return null;
    return { first, last, wear: asWorn(Array.isArray(p.wear) ? p.wear : []) };
  } catch {
    return null; // (nothing kept, or not to be read)
  }
}
/** @type {Profile | null} */
let mine = PROFILE ? read() : null;
/** @type {any} their person on the map */
let rb = null;

/** The profile, or null. */
export const profile = () => mine;
/** @param {Profile} p */
export const fullName = p => `${p.first} ${p.last}`;

function keep() {
  try {
    if (mine) localStorage.setItem(KEY, JSON.stringify(mine));
    else localStorage.removeItem(KEY);
  } catch {
    /* not kept: there till the page is shut */
  }
}
// their person as the profile has them now
function dressed() {
  if (rb && mine) Object.assign(rb, { person: fullName(mine), wear: mine.wear });
}
/** @param {boolean} door in at the main door (else somewhere on the first floor already) */
function comeIn(door) {
  const w = app.worlds.get(1);
  if (!w || !mine || rb) return;
  rb = {
    id: "me",
    me: true,
    desk: { id: "me", role: "student", state: "idle" },
    sprite: "master",
    backSprite: null,
    color: ME_COLOR,
    tag: "",
    teacher: false,
    seat: null,
    look: "idle",
    flip: false,
    back: false,
    i: 0,
    j: 0,
  };
  dressed();
  w.crowd.join(rb, door);
}

/** The page opened (app.js, the floors made): the one kept is on the map from the start. */
export function setupMe() {
  comeIn(false);
}
/** The profile written or changed; the first time, they come in. @param {Profile} p */
export function saveMe(p) {
  mine = { ...p, wear: asWorn(p.wear) };
  keep();
  if (rb) dressed();
  else comeIn(true);
}
/** The camera to them, and with them. */
export function showMe() {
  if (rb && trackPerson(rb) && FOCUS) followPerson(rb);
}
/** The profile and the person gone. */
export function removeMe() {
  mine = null;
  keep();
  if (!rb) return;
  if (focusedPerson() === rb) unfocus();
  for (const w of app.worlds.values()) if (w.robots.includes(rb)) w.crowd.take(rb);
  const k = app.flyers.findIndex(f => f.rb === rb); // (on the stairs)
  if (k >= 0) app.flyers.splice(k, 1);
  rb = null;
}
