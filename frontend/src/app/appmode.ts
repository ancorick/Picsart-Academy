// The map as an app (FEATURES.appMode): put on a phone's home screen, or installed on a computer, it has an icon of its
// own and opens in a window of its own, without the browser's bars (public/manifest.json: standalone). Here are the
// head's tags for it; the ways in by a long press on the icon (?open=…) are ui/openAsked.ts.
// No offline copy of the site is kept (no service worker, on purpose): the map is always the published one.
import { SITE_ROOT } from "../config/backend";
import { FEATURES } from "../config/features";

export interface HeadTag {
  readonly tag: "link" | "meta";
  /** what it is known by: a page that has one like this keeps its own */
  readonly is: string;
  readonly attrs: Readonly<Record<string, string>>;
}
const link = (rel: string, href: string, more: Readonly<Record<string, string>> = {}): HeadTag => ({
  tag: "link",
  is: `link[rel="${rel}"]${more["type"] ? `[type="${more["type"]}"]` : ""}`,
  attrs: { rel, ...more, href },
});
const meta = (name: string, content: string): HeadTag => ({ tag: "meta", is: `meta[name="${name}"]`, attrs: { name, content } });

/** siteRoot: with its slash, the page's own address in it if it has one */
export function appTags(siteRoot: string): readonly HeadTag[] {
  return [
    link("icon", `${siteRoot}icons/icon-192.png`, { type: "image/png", sizes: "192x192" }),
    link("icon", `${siteRoot}icons/icon.svg`, { type: "image/svg+xml" }),
    link("apple-touch-icon", `${siteRoot}icons/apple-touch-icon.png`),
    link("manifest", `${siteRoot}manifest.json`),
    meta("theme-color", "#16233b"),
    meta("mobile-web-app-capable", "yes"),
    meta("apple-mobile-web-app-capable", "yes"),
    meta("apple-mobile-web-app-title", "AI Office"),
  ];
}

/** Once, as the page opens. What the page's HTML has already stays as it is. The function given back takes them away. */
export function startAppMode(): () => void {
  if (!FEATURES.appMode) return () => {};
  const { head } = document,
    put: Element[] = [];
  // (an empty icon would win over the ones that come after it)
  for (const n of head.querySelectorAll('link[rel="icon"][href^="data:,"]')) n.remove();
  for (const { tag, is, attrs } of appTags(SITE_ROOT)) {
    if (head.querySelector(is)) continue;
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    head.append(n);
    put.push(n);
  }
  return () => put.forEach((n) => n.remove());
}
