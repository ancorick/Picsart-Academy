// The visitor's own people. One of them they go by now: on this map "this is you". A browser may have several, each under
// a name of its own; those the visitor does not go by are guests here as everybody's else are (guests.ts).
// Added, they come in at the main door; the page opened again, they are somewhere inside already.
// Kept in this browser and sent to the office's service (../backend/lib/office/characters.ts): its admins let them in or
// not, dress and delete them. What the service says holds, asked again now and then; until it has answered, what it said
// last. One made before the service knew of them (no key) stays in this browser only till the next Save: they were made
// under the promise that nobody else would see the name. No service: this browser only.
import { BACKEND, characterKey } from "../config/backend";
import { fullName, parseProfile, type Profile } from "../config/profile";
import { asWorn } from "../config/wear";
import { characterApi } from "../events/api/character";
import { ApiError, createClient } from "../events/api/client";
import type { Character, CharacterStatus } from "../events/api/types";
import type { Guest } from "../sim/types";
import { commands } from "./commands";
import { askGuests, setOurs, startGuests } from "./guests";
import { read, store } from "./kept";
import { sessionNow } from "./session";
import { office, setOffice, type OfficeState } from "./store";

/** The old site's own key: on the same domain the person made there comes over. */
const KEY = "office-v2-me";
/** one waiting is asked after so often, any other every fifth time */
const ASK_MS = 60_000,
  SELDOM = 5;

interface Ticket {
  readonly key: string;
  /** the service's; "": not known yet */
  readonly id: string;
  readonly status: CharacterStatus;
}
/** One of the visitor's they do not go by now. */
export interface Other extends Ticket {
  readonly is: Profile;
}
let ticket: Ticket | null = null,
  others: readonly Other[] = [],
  /** +1 at each change made here: an answer asked for before it is of no use */
  round = 0,
  timer: ReturnType<typeof setInterval> | undefined;
/** The service, asked as the owner of the one with this key. */
const as = (key: string | null) => characterApi(createClient({ base: () => BACKEND, token: () => key, onExpired: () => {} }));
const othersKey = (): string => `${characterKey()}-others`;

const statusFrom = (v: unknown): CharacterStatus => (v === "approved" || v === "declined" ? v : "pending");
function ticketOf(v: unknown): Ticket | null {
  const t = v as Partial<Record<keyof Ticket, unknown>> | null;
  return typeof t?.key === "string" ? { key: t.key, id: typeof t.id === "string" ? t.id : "", status: statusFrom(t.status) } : null;
}
function parsed(key: string): unknown {
  try {
    return JSON.parse(read(key) ?? "null");
  } catch {
    return null;
  }
}
function readOthers(): Other[] {
  const list = parsed(othersKey());
  if (!Array.isArray(list)) return [];
  return (list as (Partial<Other> | null)[]).flatMap((o) => {
    const t = ticketOf(o),
      is = parseProfile(JSON.stringify(o?.is ?? null));
    return t && is ? [{ ...t, is }] : [];
  });
}

const own = (p: Profile, id: string) => ({ id, person: fullName(p), wear: p.wear });
const same = (a: Profile | null, b: Profile): boolean => !!a && fullName(a) === fullName(b) && a.wear.join() === b.wear.join();
const isNamed = (p: Profile, name: string): boolean => fullName(p).toLowerCase() === name.toLowerCase();
const profileOf = ({ first, last, wear }: Profile): Profile => ({ first, last, wear: asWorn(wear) });

function keepTicket(t: Ticket | null): void {
  ticket = t;
  store(characterKey(), t);
}
function keep(p: Profile | null, mine: OfficeState["mine"]): void {
  setOffice({ profile: p, mine });
  store(KEY, p);
}
/** The others are these now; those let in are on the map. */
function keepOthers(list: readonly Other[]): void {
  others = list;
  store(othersKey(), list.length ? list : null);
  setOffice({ others: list });
  tellMap();
}
function tellMap(): void {
  const guests: Guest[] = others.filter((o) => o.status === "approved" && o.id).map((o) => own(o.is, o.id));
  setOurs(ticket?.id ?? "", guests);
}
function offMap(): void {
  const sim = sessionNow()?.sim,
    me = sim?.me();
  if (!sim || !me) return;
  commands.forget(me);
  sim.removeMe();
}
/** What the service has of the one gone by now: kept, and on the map or not. */
function take(c: Character, key: string): void {
  // (a new list every time: whoever draws them sees the change by it)
  const p = profileOf(c),
    { id, status } = c,
    changed = !same(office().profile, p),
    sim = sessionNow()?.sim;
  if (ticket?.key !== key || ticket.status !== status || ticket.id !== id) keepTicket({ key, id, status });
  if (changed || office().mine !== status) keep(p, status);
  if (status !== "approved") offMap();
  else if (changed || sim?.me()?.guest !== id) sim?.putMe(own(p, id), true);
  tellMap();
}
const statusOf = (e: unknown): number => (e instanceof ApiError ? e.status : 0);
/** An admin deleted them. */
function gone(): void {
  offMap();
  keepTicket(null);
  keep(null, "removed");
  tellMap();
}
/** The one gone by now is one of the others from here on. */
function putAside(): void {
  const p = office().profile;
  if (!ticket || !p) return;
  sessionNow()?.sim.freeMe();
  const aside = { ...ticket, is: p };
  ticket = null; // (what is kept of it is written over by who comes in their place)
  others = [...others, aside];
}
async function add(p: Profile, mine: number): Promise<void> {
  const got = await as(null).add(p);
  if (mine === round) take(got, got.key);
}
/** How are they with the service? No answer: as it was. */
async function ask(): Promise<void> {
  const mine = round,
    key = ticket?.key;
  if (!key) return;
  try {
    const got = await as(key).mine();
    if (mine === round) take(got, key);
  } catch (e) {
    if (mine !== round) return;
    const p = office().profile;
    if (statusOf(e) === 410) gone();
    // (the service began anew with an empty database: they are sent to it again)
    else if (statusOf(e) === 404 && p) await add(p, mine).catch(() => {});
  }
}
/** The same of the others. */
async function askOthers(): Promise<void> {
  if (!others.length) return;
  const asked = others,
    now = await Promise.all(
      asked.map(async (o): Promise<Other | null> => {
        const of = (c: Character, key: string): Other => ({ key, id: c.id, status: c.status, is: profileOf(c) });
        try {
          return of(await as(o.key).mine(), o.key);
        } catch (e) {
          if (statusOf(e) === 410) return null;
          if (statusOf(e) !== 404) return o;
          const got = await as(null).add(o.is).catch(() => null);
          return got ? of(got, got.key) : o;
        }
      }),
    );
  // (the list may have changed meanwhile: only those still in it, as they were asked about)
  keepOthers(
    others.flatMap((o) => {
      const got = asked.includes(o) ? now[asked.indexOf(o)] : o;
      return got ? [got] : [];
    }),
  );
}

/** As the browser has them. */
function readAll(): void {
  const p = parseProfile(read(KEY)),
    sim = sessionNow()?.sim;
  ticket = ticketOf(parsed(characterKey()));
  others = readOthers();
  setOffice({ profile: p, mine: p && ticket ? ticket.status : null, others });
  const id = ticket?.id ?? "",
    there = p && (!ticket || ticket.status === "approved");
  if (sim?.me() && (!there || sim.me()?.guest !== id)) sim.freeMe();
  if (there) sim?.putMe(own(p, id), false);
  tellMap();
}
/** Another page of this browser changed them: else this one would write its old ones over them. */
function follow(): void {
  let wait: ReturnType<typeof setTimeout> | undefined;
  addEventListener("storage", ({ key }) => {
    if (key !== KEY && key !== characterKey() && key !== othersKey()) return;
    clearTimeout(wait);
    wait = setTimeout(() => {
      round++;
      readAll();
    }, 50); // (they are written one by one)
  });
}
/** At the start, the building made: the ones kept are on the map already. */
export function startProfile(): void {
  readAll();
  startGuests();
  if (!BACKEND || timer) return;
  follow();
  void ask();
  void askOthers();
  let n = 0;
  timer = setInterval(() => {
    n++;
    if (document.hidden) return;
    if (ticket?.status === "pending" || n % SELDOM === 0) void ask();
    if (others.some((o) => o.status === "pending") || n % SELDOM === 0) void askOthers();
  }, ASK_MS);
}
/** Does a new person wait for an admin? For the wardrobe's words; no answer: not known. */
export async function askApproval(): Promise<void> {
  if (!BACKEND) return;
  const got = await as(null)
    .mode()
    .catch(() => null);
  if (got) setOffice({ approval: got.approval });
}
/** The visitor goes by another of theirs from now on: nobody moves, the names change places. */
export function goBy(id: string): void {
  const o = others.find((one) => one.id === id);
  if (!o) return;
  round++;
  putAside();
  keepTicket({ key: o.key, id: o.id, status: o.status });
  keep(o.is, o.status);
  if (o.status === "approved") sessionNow()?.sim.putMe(own(o.is, o.id), true);
  keepOthers(others.filter((one) => one !== o));
}
/** Is a Save under this name one more person, those there staying? (A declined one is named anew and asked for again.) */
const isAnother = (name: string): boolean => {
  const { profile, mine } = office();
  return !!ticket && !!profile && mine !== "declined" && !isNamed(profile, name);
};
/**
 * Written or changed; the first time they come in at the door, later they are dressed where they are. Another name is
 * another person: the one there stays. Waiting for an admin they are not on the map. Throws what is to be told: the
 * service did not take them, all is as it was.
 */
export async function saveProfile(typed: Profile): Promise<Pick<OfficeState, "mine">> {
  const p = profileOf(typed),
    name = fullName(p);
  if (!BACKEND) {
    keep(p, null);
    sessionNow()?.sim.putMe(own(p, ""), true);
    return { mine: null };
  }
  if (!ticket || isAnother(name)) {
    const there = others.find((o) => isNamed(o.is, name));
    if (there) goBy(there.id);
  }
  const mine = ++round,
    key = ticket?.key;
  if (!key) await add(p, mine);
  else if (isAnother(name)) {
    const got = await as(null).add(p);
    if (mine !== round) return { mine: office().mine };
    putAside();
    take(got, got.key);
    keepOthers(others);
  } else
    try {
      const got = await as(key).change(p);
      if (mine === round) take(got, key);
    } catch (e) {
      if (statusOf(e) === 410) gone();
      if (statusOf(e) !== 404) throw e;
      await add(p, mine);
    }
  void askGuests();
  return { mine: office().mine };
}
/** The one gone by now is deleted, from wherever they are and from the service. Throws when it does not answer. */
export async function removeProfile(): Promise<void> {
  round++;
  if (ticket && BACKEND)
    await as(ticket.key)
      .drop()
      .catch((e: unknown) => {
        if (statusOf(e) !== 404 && statusOf(e) !== 410) throw e;
      });
  offMap();
  keepTicket(null);
  keep(null, null);
  tellMap();
  if (BACKEND) void askGuests();
}
/** The camera to them, and with them. */
export function showMe(): void {
  const me = office().profile && sessionNow()?.sim.me();
  if (me) commands.followPerson(me);
}
