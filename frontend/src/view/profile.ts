// The visitor's own person: kept in this browser only (nothing of it is sent anywhere), and one more of the building's
// people: added, they come in at the main door; the page opened again, they are somewhere on the first floor already.
import { asWorn } from "../config/wear";
import { fullName, parseProfile, type Profile } from "../config/profile";
import { commands } from "./commands";
import { sessionNow } from "./session";
import { office, setOffice } from "./store";

/** The old site's own key: on the same domain the person made there comes over. */
const KEY = "office-v2-me";

function read(): Profile | null {
  try {
    return parseProfile(localStorage.getItem(KEY));
  } catch {
    return null; // (the storage is shut to us)
  }
}
function keep(p: Profile | null): void {
  setOffice({ profile: p });
  try {
    if (p) localStorage.setItem(KEY, JSON.stringify(p));
    else localStorage.removeItem(KEY);
  } catch {
    // not kept: there till the page is shut
  }
}
const own = (p: Profile): { person: string; wear: readonly string[] } => ({ person: fullName(p), wear: p.wear });

/** At the start, the building made: the one kept is on the map already. */
export function startProfile(): void {
  const p = read();
  setOffice({ profile: p });
  const sim = sessionNow()?.sim;
  if (p && sim && !sim.me()) sim.putMe(own(p), false);
}
/** Written or changed; the first time they come in at the door, later they are dressed where they are. */
export function saveProfile({ first, last, wear }: Profile): void {
  // (a new list every time: whoever draws them sees the change by it)
  const p: Profile = { first, last, wear: asWorn(wear) };
  keep(p);
  const sim = sessionNow()?.sim;
  if (!sim) return;
  if (sim.me()) sim.dressMe(own(p));
  else sim.putMe(own(p), true);
}
/** The profile and the person gone, from wherever they are. */
export function removeProfile(): void {
  const sim = sessionNow()?.sim,
    me = sim?.me();
  if (sim && me) {
    commands.forget(me);
    sim.removeMe();
  }
  keep(null);
}
/** The camera to them, and with them. */
export function showMe(): void {
  const me = office().profile && sessionNow()?.sim.me();
  if (me) commands.followPerson(me);
}
