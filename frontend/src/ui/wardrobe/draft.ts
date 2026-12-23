// What is being made in the wardrobe: a draft, till it is saved. What was on, step by step; which way the robot is turned;
// which tab is open; whose colours are shown. No DOM and no React here: the panel's parts read it and press it.
import { tr } from "../../config/lang";
import { create } from "zustand";
import type { Profile } from "../../config/profile";
import type { Other } from "../../view/profile";
import { ROBOT_SIDES } from "../../config/robotFrames";
import { COLORS, LOOKS, SHELVES, WEAR, asWorn, partsOf, putOn, wearIndex, type ColorId, type Thing, type Worn } from "../../config/wear";

export type Wear = readonly string[];
export type NameField = "first" | "last";
export type Name = Pick<Profile, NameField>;

export interface Draft {
  /** what it had on, step by step, and which of the steps is on now */
  steps: readonly Wear[];
  at: number;
  /** of ROBOT_SIDES: the next one turns its face to the right of the screen */
  side: number;
  tab: string;
  /** the thing whose colours are shown, "": nothing is on */
  painted: string;
  /** the names are being written, in the colours' place */
  naming: boolean;
  /** what is said over a name's field, "": nothing is wrong */
  errors: Readonly<Record<NameField, string>>;
  /** the colour a thing was last on in, while the page lives: taken off and put on again, it is the same */
  liked: Readonly<Record<string, ColorId>>;
  /** the profile as the panel shows it: read when it opens, so that nothing jumps while it shuts after Save */
  kept: Profile | null;
  /** nobody made yet: they are to go by the account's name; null: the name is asked for at Save */
  named: Name | null;
  /** the visitor's other people, and, one more being made, the one there is: read as `kept` is */
  others: readonly Other[];
  back: Profile | null;
  /** +1 each time the panel opens */
  round: number;
}
const FINE = { first: "", last: "" } as const;
export const useDraft = create<Draft>()(() => ({
  steps: [[]],
  at: 0,
  side: 0,
  tab: "looks",
  painted: "",
  naming: false,
  errors: FINE,
  liked: {},
  kept: null,
  named: null,
  others: [],
  back: null,
  round: 0,
}));
export const draft = useDraft.getState;
const set = useDraft.setState;

// ---------- read ----------
export const worn = (s: Draft): Wear => s.steps[s.at] ?? [];
export const same = (a: Wear, b: Wear): boolean => a.join() === b.join();
export const idOf = (w: string): string => w.split(":")[0] ?? "";
export const isOn = (s: Draft, id: string): boolean => worn(s).some((w) => idOf(w) === id);
export const colorOf = (s: Draft, t: Thing): ColorId => s.liked[t.id] ?? t.colors[0]!;
export const canUndo = (s: Draft): boolean => s.at > 0;
export const canRedo = (s: Draft): boolean => s.at < s.steps.length - 1;

/** What is on, for one who does not see it: «Худи, красный; Джинсы, синий». */
export function nameOf(list: Wear): string {
  const said = list.map(partsOf).flatMap((p) => (p ? [`${p.t.name}, ${COLORS[p.color][0]}`] : []));
  return said.length ? said.join("; ") : tr("без вещей");
}
/** Each tab: its id and its name. */
export const TABS: readonly (readonly [id: string, name: string])[] = [["looks", tr("Образы")], ...SHELVES.map(([id, name]) => [id, name] as const)];
/** What stands on a tab of things: by places, with their headings ("": none). Whole looks are LOOKS. */
export const shelfOf = (tab: string): readonly { heading: string; things: readonly Thing[] }[] =>
  (SHELVES.find(([id]) => id === tab)?.[2] ?? [])
    .map(([place, heading]) => ({ heading, things: WEAR.filter((t) => t.on === place) }))
    .filter((p) => p.things.length > 0);
export { LOOKS };

// ---------- change ----------
/** After every change: the colours things are on in are remembered, and whose colours are shown is one of those on. */
function settle(s: Draft, painted: string): Pick<Draft, "liked" | "painted"> {
  const on = worn(s).map(partsOf).filter((p): p is Worn => p !== null),
    now = on.find((p) => p.id === painted) ?? on.find((p) => p.t.on === "top") ?? on[0];
  return {
    painted: now?.id ?? "",
    liked: on.every((p) => s.liked[p.id] === p.color) ? s.liked : { ...s.liked, ...Object.fromEntries(on.map((p) => [p.id, p.color])) },
  };
}
/** The panel opens: as the profile is kept (none yet, or one more than `back`: a bare robot). */
export function begin(kept: Profile | null, others: readonly Other[] = [], back: Profile | null = null, account: Name | null = null): void {
  set((s) => {
    const next: Draft = { ...s, steps: [kept?.wear ?? []], at: 0, side: 0, tab: "looks", naming: false, errors: FINE, kept, named: kept ? null : account, others, back, round: s.round + 1 };
    return { ...next, ...settle(next, "") };
  });
}
/** A step on: what was ahead of it is gone. The same as is on: nothing. */
export function put(list: Wear, painted = draft().painted): void {
  const s = draft(),
    on = asWorn(list);
  if (same(on, worn(s))) return;
  const next: Draft = { ...s, steps: [...s.steps.slice(0, s.at + 1), on], at: s.at + 1, naming: false, errors: FINE };
  set({ ...next, ...settle(next, painted) });
}
/** A step back (-1) or forward (1). The names being written stay open. */
export function step(d: -1 | 1): void {
  const s = draft(),
    next: Draft = { ...s, at: Math.max(0, Math.min(s.steps.length - 1, s.at + d)) };
  set({ ...next, ...settle(next, s.painted) });
}
export function turn(d: number): void {
  set((s) => ({ side: (((s.side + d) % ROBOT_SIDES.length) + ROBOT_SIDES.length) % ROBOT_SIDES.length }));
}
/** A thing's tile pressed: put on, in the colour it was last on in; pressed again: taken off. */
export function toggle(id: string): void {
  const s = draft(),
    t = WEAR[wearIndex(id)];
  if (!t) return;
  if (isOn(s, id)) put(worn(s).filter((w) => idOf(w) !== id));
  else put(putOn(worn(s), `${id}:${colorOf(s, t)}`), id);
}
/** The colour of the thing whose colours are shown. */
export function paint(color: ColorId): void {
  const s = draft();
  if (s.painted) put(putOn(worn(s), `${s.painted}:${color}`));
}
export const showColors = (id: string): void => set({ painted: id });
export const openTab = (tab: string): void => set({ tab });
export function nameIt(on: boolean): void {
  if (draft().naming !== on) set({ naming: on, errors: FINE });
}
export const say = (errors: Partial<Record<NameField, string>>): void => set((s) => ({ errors: { ...s.errors, ...errors } }));
/** Sent, the panel still open: from now on this is what is kept. */
export const keptNow = (kept: Profile, others: readonly Other[]): void => set({ kept, named: null, others, back: null, naming: false, errors: FINE });
/** Their person is deleted: the draft stays, one Save brings them back. */
export const forgetKept = (): void => set({ kept: null });
