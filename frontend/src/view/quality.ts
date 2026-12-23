// The picture's quality: what the visitor chose, what the address asks for this visit, what Auto found. What the levels
// differ in is the scene's own table (scene/quality/levels.ts). A change is seen at once, the page is not loaded anew.
import { office, setOffice } from "./store";

export type QualityLevel = "high" | "medium" | "low";
export type QualityMode = "auto" | QualityLevel;

export const isQualityMode = (v: unknown): v is QualityMode =>
  v === "auto" || v === "high" || v === "medium" || v === "low";

/** the visitor's choice; the old site's "high" and "low" mean the same here */
const CHOSEN = "office-v2-quality",
  /** when this device was found slow, ms */
  SLOW = "office-v2-light",
  WEEK = 7 * 24 * 3600 * 1000;

const kept = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // (the storage is shut to us)
  }
};
const keep = (key: string, value: string | null): void => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // not kept: it holds for this visit
  }
};

export function savedMode(): QualityMode {
  const mode = kept(CHOSEN);
  return isQualityMode(mode) ? mode : "auto";
}
/** Auto is kept as nothing, as the old site did. */
export const saveMode = (mode: QualityMode): void => keep(CHOSEN, mode === "auto" ? null : mode);

/**
 * What the address asks for this visit: ?lq=auto, ?lq=0 high, ?lq low. ?test: high, so that a slow machine does not
 * change what the site's checks look at.
 */
export function askedMode(q: URLSearchParams): QualityMode | null {
  const lq = q.get("lq");
  if (lq !== null) return lq === "auto" ? "auto" : lq === "0" ? "high" : "low";
  return q.has("test") ? "high" : null;
}

export const rememberSlow = (): void => keep(SLOW, String(Date.now()));
export const forgetSlow = (): void => keep(SLOW, null);

const touch = (): boolean => {
  try {
    return matchMedia("(pointer: coarse)").matches;
  } catch {
    return false;
  }
};
/** Where Auto starts: low on a small device or one found slow within a week, medium on a phone, else high. */
export function autoStart(now = Date.now()): QualityLevel {
  const nav: { deviceMemory?: number; hardwareConcurrency?: number } = globalThis.navigator ?? {};
  // (a time to come, a clock that was wrong: not within a week, else it would be low for as long as that)
  const ago = now - Number(kept(SLOW) ?? 0);
  if ((ago >= 0 && ago < WEEK) || (nav.deviceMemory ?? 8) <= 2 || (nav.hardwareConcurrency ?? 8) <= 2) return "low";
  return touch() ? "medium" : "high";
}

/** The page's start: the three fields of the store. */
export function startQuality(search = location.search): void {
  const qualityMode = savedMode(),
    qualityAsked = askedMode(new URLSearchParams(search)),
    mode = qualityAsked ?? qualityMode;
  setOffice({ qualityMode, qualityAsked, quality: mode === "auto" ? autoStart() : mode });
}

/** The address no longer says which: the choice does. */
function dropAsked(): void {
  try {
    const url = new URL(location.href);
    if (!url.searchParams.has("lq")) return;
    url.searchParams.delete("lq");
    // (the state is passed on: the wardrobe knows by it that "back" shuts it)
    history.replaceState(history.state, "", url);
  } catch {
    // a file:// page: the address stays
  }
}
/** The visitor's choice, kept. Auto goes on from the level it is at. */
export function setQualityMode(mode: QualityMode): void {
  const { qualityMode, qualityAsked, quality } = office();
  if (mode === qualityMode && qualityAsked === null) return;
  saveMode(mode);
  // (found slow before: looked at again once the choice is Auto)
  if (mode === "high") forgetSlow();
  dropAsked();
  setOffice({ qualityMode: mode, qualityAsked: null, quality: mode === "auto" ? quality : mode });
}

/** Is the level Auto's to choose? */
export const isAuto = (): boolean => {
  const { qualityAsked, qualityMode } = office();
  return (qualityAsked ?? qualityMode) === "auto";
};
/** What the meter found (scene/quality/FrameMeter), nobody else. */
export function setAutoQuality(level: QualityLevel): void {
  const { quality } = office();
  if (!isAuto() || level === quality) return;
  if (level === "low") rememberSlow();
  else if (quality === "low") forgetSlow();
  setOffice({ quality: level });
}
