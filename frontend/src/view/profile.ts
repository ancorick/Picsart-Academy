// The visitor's own people. One of them they go by now: on this map "this is you". An account may have several, each under
// a name of its own; those the visitor does not go by are guests here as everybody's else are (guests.ts).
// Added, they come in at the main door; the page opened again, they are somewhere inside already.
// They are the account's (member.ts), kept by the office's service (../backend/lib/office/characters.ts): its admins let
// them in or not, dress and delete them. This browser has a copy, so that they are there at once; what the service says
// holds, asked again now and then. Those made here before there were accounts are given to the one first signed in to; one
// the service never knew stays in this browser only till the next Save. No service: this browser only.
import { BACKEND, characterKey, memberKey } from "../config/backend";
import { fullName, parseProfile, type Profile } from "../config/profile";
import { asWorn } from "../config/wear";
import type { Credentials } from "../events/api/character";
import { ApiError } from "../events/api/client";
import type { Character, CharacterStatus, MemberSeen } from "../events/api/types";
import type { Guest } from "../sim/types";
import { commands } from "./commands";
import { askGuests, setOurs, startGuests } from "./guests";
import { read, store } from "./kept";
import { as, keepMember, readMember, tokenNow } from "./member";
import { sessionNow } from "./session";
import { office, setOffice, type OfficeState } from "./store";

/** The old site's own key: on the same domain the person made there comes over. */
const KEY = "office-v2-me";
/** one waiting is asked after so often, any other every fifth time */
const ASK_MS = 60_000,
  SELDOM = 5;

interface Ticket {
  /** the service's; "": not known yet */
  readonly id: string;
  /** made before there were accounts, and no account's yet: its own key with the service */
  readonly key?: string;
  readonly status: CharacterStatus;
  /** a teacher, by the service's word */
  readonly teacher?: boolean;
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
const othersKey = (): string => `${characterKey()}-others`;

const statusFrom = (v: unknown): CharacterStatus => (v === "approved" || v === "declined" ? v : "pending");
function ticketOf(v: unknown): Ticket | null {
  const t = v as Partial<Record<keyof Ticket, unknown>> | null,
    id = typeof t?.id === "string" ? t.id : "",
    key = typeof t?.key === "string" ? { key: t.key } : {};
  return t && (id || "key" in key) ? { id, ...key, status: statusFrom(t.status), ...marked(t.teacher === true) } : null;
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

const marked = (teacher?: boolean) => (teacher ? { teacher } : {});
const own = (p: Profile, t: Pick<Ticket, "id" | "teacher"> | null) => ({ id: t?.id ?? "", person: fullName(p), wear: p.wear, ...marked(t?.teacher) });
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
  // (with no account nothing new is heard of them: the service's own list has them, or they are gone)
  const guests: Guest[] = others.filter((o) => o.status === "approved" && tokenNow()).map((o) => own(o.is, o));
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
function take(c: Character, key?: string): void {
  // (a new list every time: whoever draws them sees the change by it)
  const p = profileOf(c),
    { id, status, teacher = false } = c,
    changed = !same(office().profile, p) || !!ticket?.teacher !== teacher,
    sim = sessionNow()?.sim;
  if (ticket?.key !== key || ticket?.status !== status || ticket.id !== id || !!ticket.teacher !== teacher) keepTicket({ id, ...(key ? { key } : {}), status, ...marked(teacher) });
  if (changed || office().mine !== status) keep(p, status);
  // (another one than they went by: that one stays where they are, as everybody's)
  const was = sim?.me()?.guest;
  if (was && was !== id) sim?.freeMe();
  if (status !== "approved") offMap();
  else if (changed || sim?.me()?.guest !== id) sim?.putMe(own(p, c), true);
  tellMap();
}
const statusOf = (e: unknown): number => (e instanceof ApiError ? e.status : 0);
/** The one gone by now is no more: an admin deleted them, or they were deleted on another device. */
function gone(mine: "removed" | null): void {
  offMap();
  keepTicket(null);
  keep(null, mine);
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
/** The service has never heard of them: there is only this browser's word of them, till the next Save. */
function unknown(): void {
  keepTicket(null);
  setOffice({ mine: null });
  const p = office().profile;
  if (p) sessionNow()?.sim.putMe(own(p, null), true);
  tellMap();
}
/** What the account has: one of them is gone by, the one of before if they are still there. */
function settle({ characters, removed }: MemberSeen): void {
  const p = office().profile,
    now =
      characters.find((c) => c.id === ticket?.id) ??
      (ticket?.id && removed.includes(ticket.id) ? undefined : ((p && characters.find((c) => isNamed(p, fullName(c)))) ?? characters[0]));
  if (now) take(now);
  else if (ticket?.key) unknown();
  else if (ticket) gone(removed.includes(ticket.id) ? "removed" : null);
  keepOthers(characters.filter((c) => c !== now).map((c) => ({ id: c.id, status: c.status, ...marked(c.teacher), is: profileOf(c) })));
}
/** Nobody is signed in here any more: their people are everybody's like. */
function forget(): void {
  round++;
  sessionNow()?.sim.freeMe();
  keepMember(null, null);
  keepTicket(null);
  keep(null, null);
  keepOthers([]);
}
/** The service, asked as the one signed in. The session over (a new password from an admin, the account deleted): out. */
function account(): ReturnType<typeof as> {
  const token = tokenNow();
  return as(token, () => {
    if (token && token === tokenNow()) forget();
  });
}
/** How are they with the service? No answer: as it was. */
async function ask(): Promise<void> {
  const mine = round,
    token = tokenNow(),
    key = ticket?.key;
  if (!token && !key) return;
  try {
    if (token) {
      const got = await account().seen();
      if (mine === round) settle(got);
    } else {
      const got = await as(key ?? null).byKey();
      if (mine === round) take(got, key);
    }
  } catch (e) {
    if (mine !== round || token) return;
    if (statusOf(e) === 410) gone("removed");
    else if (statusOf(e) === 404) unknown();
  }
}

/** Signed in, or up: the account's people are here, and those this browser made before are the account's. */
export async function enter(how: "login" | "register", who: Credentials): Promise<void> {
  const keys = [ticket, ...others].flatMap((t) => t?.key ?? []),
    got = await as(null).enter(how, who, keys);
  round++;
  keepMember(got.token, got.member);
  settle(got);
  void askGuests();
}
/** Signed out: at once, whether the service hears of it or not. */
export function leaveAccount(): void {
  const token = tokenNow();
  forget();
  if (token) void as(token).leave().catch(() => {});
}
/** Nobody of theirs is on the map, nor waits to be. */
export const isNewcomer = ({ mine, others } = office()): boolean => BACKEND !== "" && (mine === null || mine === "removed") && !others.length;

/** As the browser has them. */
function readAll(): void {
  const p = parseProfile(read(KEY)),
    sim = sessionNow()?.sim;
  readMember();
  ticket = ticketOf(parsed(characterKey()));
  others = readOthers();
  setOffice({ profile: p, mine: p && ticket ? ticket.status : null, others });
  const id = ticket?.id ?? "",
    there = p && (!ticket || ticket.status === "approved");
  if (sim?.me() && (!there || sim.me()?.guest !== id)) sim.freeMe();
  if (there) sim?.putMe(own(p, ticket), false);
  tellMap();
}
/** Another page of this browser changed them: else this one would write its old ones over them. */
function follow(): void {
  let wait: ReturnType<typeof setTimeout> | undefined;
  addEventListener("storage", ({ key }) => {
    if (key !== KEY && key !== characterKey() && key !== othersKey() && key !== memberKey()) return;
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
  let n = 0;
  timer = setInterval(() => {
    n++;
    if (document.hidden) return;
    if (n % SELDOM === 0 || [ticket, ...others].some((t) => t?.status === "pending")) void ask();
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
  keepTicket({ id: o.id, status: o.status, ...marked(o.teacher) });
  keep(o.is, o.status);
  if (o.status === "approved") sessionNow()?.sim.putMe(own(o.is, o), true);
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
    sessionNow()?.sim.putMe(own(p, null), true);
    return { mine: null };
  }
  if (!ticket || isAnother(name)) {
    const there = others.find((o) => isNamed(o.is, name));
    if (there) goBy(there.id);
  }
  const mine = ++round,
    api = account(),
    id = ticket?.id;
  if (!id) {
    const got = await api.add(p);
    if (mine === round) take(got);
  } else if (isAnother(name)) {
    const got = await api.add(p);
    if (mine !== round) return { mine: office().mine };
    putAside();
    take(got);
    keepOthers(others);
  } else
    try {
      const got = await api.change(id, p);
      if (mine === round) take(got);
    } catch (e) {
      if (statusOf(e) === 410) gone("removed");
      if (statusOf(e) === 404) gone(null);
      throw e;
    }
  void askGuests();
  return { mine: office().mine };
}
/** The one gone by now is deleted, from wherever they are and from the service. Throws when it does not answer. */
export async function removeProfile(): Promise<void> {
  round++;
  if (ticket && BACKEND)
    await account()
      .drop(ticket.id)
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
