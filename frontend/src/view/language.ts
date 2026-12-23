// Another language chosen: kept in this browser, and the page loaded anew in it (config/lang.ts says why).
import { lang, LANG_KEY, type Lang } from "../config/lang";

export function chooseLang(to: Lang): void {
  if (to === lang) return;
  try {
    localStorage.setItem(LANG_KEY, to);
  } catch {
    return; // (the storage is shut to us: the page would come back in the old one)
  }
  location.reload();
}
