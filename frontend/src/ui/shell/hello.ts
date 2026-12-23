// Whom the first visit's card is shown to, and that it was seen.
const SEEN = "office-v2-hello";

export function seen(): boolean {
  try {
    return localStorage.getItem(SEEN) === "1";
  } catch {
    return false; // (the storage is shut to us)
  }
}
export function keepSeen(): void {
  try {
    localStorage.setItem(SEEN, "1");
  } catch {
    // not kept: shown again next time
  }
}
export interface HelloAsk {
  asked: URLSearchParams;
  /** FEATURES.hello */
  on: boolean;
  seen: boolean;
  /** it tells of a mouse and a keyboard: not for a phone or a tablet */
  mouse: boolean;
  width: number;
}
export const helloWanted = ({ asked, on, seen, mouse, width }: HelloAsk): boolean =>
  asked.has("hello") || (on && !asked.has("test") && !seen && mouse && width > 600);
