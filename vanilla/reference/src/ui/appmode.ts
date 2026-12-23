// @ts-nocheck
// The map as an app (FEATURES.appMode): put on a phone's home screen (or installed on a computer), it has an icon of
// its own (icons/) and opens in a window of its own, without the browser's bars (manifest.json: standalone).
// - The page's head gets the manifest, the icons (the tab's too) and the bars' colour from here, so that with the flag
//   off the page is as it was, to the last tag.
// - A long press on the icon (Android) offers three ways in: the lessons on now, the search, the second floor. They
//   are this page's address with ?open=lessons | search | floor2: once the map is up, that is opened, and the address
//   is as it was without it.
// - A phone's "link" buttons (place.js) open the system's Share with the link instead of copying it (canShare); where
//   there is no Share, or on a computer, they copy as before.
// No offline copy of the site is kept (no service worker): the map is always the published one.
// Not in ?old nor in the light version: the page as it was.
import { FEATURES } from "../config/features";
import { officeMap } from "../view/officeMap";
import { openSearch } from "./search";

const ON = FEATURES.appMode;
const phone = matchMedia("(hover: none) and (pointer: coarse)");

/** The "link" buttons open the system's Share (a phone that has one)? */
export const canShare = () => ON && phone.matches && typeof navigator.share === "function";

if (ON) {
  const add = (tag, attrs) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    document.head.append(n);
  };
  // (the tab's icon: the page had an empty one)
  for (const n of document.querySelectorAll('link[rel="icon"]')) n.remove();
  add("link", { rel: "icon", type: "image/png", sizes: "192x192", href: "icons/icon-192.png" });
  add("link", { rel: "icon", type: "image/svg+xml", href: "icons/icon.svg" });
  add("link", { rel: "apple-touch-icon", href: "icons/apple-touch-icon.png" });
  add("link", { rel: "manifest", href: "manifest.json" });
  add("meta", { name: "theme-color", content: "#16233b" });
  add("meta", { name: "mobile-web-app-capable", content: "yes" });
  add("meta", { name: "apple-mobile-web-app-capable", content: "yes" });
  add("meta", { name: "apple-mobile-web-app-title", content: "AI Office" });

  // ---- a way in from the icon
  let asked = null;
  try {
    asked = new URLSearchParams(location.search).get("open");
  } catch {
    /* no address to read */
  }
  if (asked) {
    try {
      const u = new URL(location.href);
      u.searchParams.delete("open");
      history.replaceState(history.state, "", u);
    } catch {
      /* a file:// page: the address stays */
    }
    const press = sel => {
      const b = document.querySelector(sel);
      if (b instanceof HTMLElement) b.click();
    };
    const go = () => {
      if (!officeMap || !officeMap.ready()) return setTimeout(go, 300);
      if (asked === "lessons") press('.now .nw-head[aria-expanded="false"]');
      else if (asked === "search") openSearch();
      else if (asked === "floor2") press('.hud [data-floor="2"][aria-selected="false"]');
    };
    // (after the map's first moments: the floor has come, the buttons are in place)
    setTimeout(go, 1200);
  }
}
