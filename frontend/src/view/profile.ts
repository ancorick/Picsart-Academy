// The visitor's own person: one more of the building's people, on this visitor's map only. Added, they come in at the main
// door; the page opened again, they are somewhere on the first floor already.
// Kept in this browser and sent to the office's service (../backend/lib/office/characters.ts): its admins let them in or
// not, dress and delete them. What the service says holds, asked again now and then; until it has answered, what it said
// last. One made before the service knew of them (no key) stays as they are till the next Save. No service: this browser only.
import { BACKEND, characterKey } from "../config/backend";
import { fullName, parseProfile, type Profile } from "../config/profile";
import { asWorn } from "../config/wear";
import { characterApi } from "../events/api/character";
import { ApiError, createClient } from "../events/api/client";
import type { Character, CharacterStatus } from "../events/api/types";
import { commands } from "./commands";
import { sessionNow } from "./session";
import { office, setOffice, type OfficeState } from "./store";

/** The old site's own key: on the same domain the person made there comes over. */
const KEY = "office-v2-me";
/** one waiting is asked after so often, any other every third time */
const ASK_MS = 20_000;

interface Ticket {
  readonly key: string;
  readonly status: CharacterStatus;
}
let ticket: Ticket | null = null,
  /** +1 at each Save and Delete: an answer asked for before it is of no use */
  round = 0,
  timer: ReturnType<typeof setInterval> | undefined;
const api = characterApi(createClient({ base: () => BACKEND, token: () => ticket?.key ?? null, onExpired: () => {} }));

function stored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // (the storage is shut to us)
  }
}
function store(key: string, value: object | null): void {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
  } catch {
    // not kept: there till the page is shut
  }
}
function readTicket(): Ticket | null {
  try {
    const t = JSON.parse(stored(characterKey()) ?? "null") as Partial<Record<keyof Ticket, unknown>> | null;
    if (typeof t?.key !== "string") return null;
    return { key: t.key, status: t.status === "approved" || t.status === "declined" ? t.status : "pending" };
  } catch {
    return null;
  }
}
function keepTicket(t: Ticket | null): void {
  ticket = t;
  store(characterKey(), t);
}
function keep(p: Profile | null, mine: OfficeState["mine"]): void {
  setOffice({ profile: p, mine });
  store(KEY, p);
}
const own = (p: Profile): { person: string; wear: readonly string[] } => ({ person: fullName(p), wear: p.wear });
const same = (a: Profile | null, b: Profile): boolean => !!a && fullName(a) === fullName(b) && a.wear.join() === b.wear.join();

function toMap(p: Profile): void {
  const sim = sessionNow()?.sim;
  if (!sim) return;
  if (sim.me()) sim.dressMe(own(p));
  else sim.putMe(own(p), true);
}
function offMap(): void {
  const sim = sessionNow()?.sim,
    me = sim?.me();
  if (!sim || !me) return;
  commands.forget(me);
  sim.removeMe();
}
/** What the service has: kept, and on the map or not. */
function take({ first, last, wear, status }: Character, key: string): void {
  // (a new list every time: whoever draws them sees the change by it)
  const p: Profile = { first, last, wear: asWorn(wear) },
    changed = !same(office().profile, p);
  if (ticket?.key !== key || ticket.status !== status) keepTicket({ key, status });
  if (changed || office().mine !== status) keep(p, status);
  if (status !== "approved") offMap();
  else if (changed || !sessionNow()?.sim.me()) toMap(p);
}
const statusOf = (e: unknown): number => (e instanceof ApiError ? e.status : 0);
/** An admin deleted them. */
function gone(): void {
  offMap();
  keepTicket(null);
  keep(null, "removed");
}
async function add(p: Profile, mine: number): Promise<void> {
  const got = await api.add(p);
  if (mine === round) take(got, got.key);
}
/** How are they with the service? No answer: as it was. */
async function ask(): Promise<void> {
  const mine = round,
    key = ticket?.key;
  if (!key || !BACKEND) return;
  try {
    const got = await api.mine();
    if (mine === round) take(got, key);
  } catch (e) {
    if (mine !== round) return;
    const p = office().profile;
    if (statusOf(e) === 410) gone();
    // (the service began anew with an empty database: they are sent to it again)
    else if (statusOf(e) === 404 && p) await add(p, mine).catch(() => {});
  }
}

/** At the start, the building made: the one kept is on the map already. */
export function startProfile(): void {
  const p = parseProfile(stored(KEY));
  ticket = readTicket();
  setOffice({ profile: p, mine: p && ticket ? ticket.status : null });
  const sim = sessionNow()?.sim;
  if (p && sim && !sim.me() && (!ticket || ticket.status === "approved")) sim.putMe(own(p), false);
  if (!BACKEND || timer) return;
  void ask();
  let n = 0;
  timer = setInterval(() => {
    n++;
    if (ticket && !document.hidden && (ticket.status === "pending" || n % 3 === 0)) void ask();
  }, ASK_MS);
}
/** Does a new person wait for an admin? For the wardrobe's words; no answer: not known. */
export async function askApproval(): Promise<void> {
  if (!BACKEND) return;
  const got = await api.mode().catch(() => null);
  if (got) setOffice({ approval: got.approval });
}
/**
 * Written or changed; the first time they come in at the door, later they are dressed where they are. Waiting for an admin
 * they are not on the map. Throws what is to be told: the service did not take them, all is as it was.
 */
export async function saveProfile({ first, last, wear }: Profile): Promise<Pick<OfficeState, "mine">> {
  const p: Profile = { first, last, wear: asWorn(wear) },
    mine = ++round,
    key = ticket?.key;
  if (!BACKEND) {
    keep(p, null);
    toMap(p);
    return { mine: null };
  }
  if (!key) await add(p, mine);
  else
    try {
      const got = await api.change(p);
      if (mine === round) take(got, key);
    } catch (e) {
      if (statusOf(e) === 410) gone();
      if (statusOf(e) !== 404) throw e;
      await add(p, mine);
    }
  return { mine: office().mine };
}
/** The profile and the person gone, from wherever they are and from the service. Throws when it does not answer. */
export async function removeProfile(): Promise<void> {
  round++;
  if (ticket && BACKEND)
    await api.drop().catch((e: unknown) => {
      if (statusOf(e) !== 404 && statusOf(e) !== 410) throw e;
    });
  offMap();
  keepTicket(null);
  keep(null, null);
}
/** The camera to them, and with them. */
export function showMe(): void {
  const me = office().profile && sessionNow()?.sim.me();
  if (me) commands.followPerson(me);
}
