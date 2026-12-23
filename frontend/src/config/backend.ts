// Where the site and its services live. config/ does not look at the page by itself: the first import of every entry
// calls setPage(window), before any other module of the page is run:
//   app/main.tsx:  import "./page";      page.ts:  import { setPage } from "../config/backend"; setPage(window);
// The addresses are live bindings: read them when they are needed, never copy one into a constant of a module.

/** the published service (../backend): beside the site, at this address of its own; a build may be given another by VITE_BACKEND_URL */
const PUBLISHED = import.meta.env.VITE_BACKEND_URL || "service";
/** the one started with `npm start` in ../backend */
const AT_HOME = "http://localhost:3001";
const CLASSROOMS_SERVICE = "https://classrooms.picsartacademy.am/api/schedules";
/** localStorage: another service, asked for once by ?backend=https://… and remembered; ?backend=default forgets it */
const KEPT = "office-backend";

/** What is asked of a page; `window` is one. */
export interface PageLike {
  readonly location: { readonly href: string; readonly hostname: string };
  /** <html data-root="../">: how far up the site's own folder is from a page in a folder of its own */
  readonly document: { readonly documentElement: { readonly dataset: { readonly [name: string]: string | undefined } } };
  /** (asking a browser for it may throw: storage blocked) */
  readonly localStorage: Pick<Storage, "getItem" | "setItem" | "removeItem">;
}
export interface Services {
  readonly siteRoot: string;
  readonly backend: string;
  readonly backendChosen: boolean;
  readonly classrooms: string;
}

export function servicesOf(page: PageLike): Services {
  const { href, hostname } = page.location,
    local = ["localhost", "127.0.0.1", "[::1]"].includes(hostname),
    siteRoot = new URL(page.document.documentElement.dataset.root ?? "./", href).href,
    own = local ? AT_HOME : new URL(PUBLISHED, siteRoot).href.replace(/\/+$/, "");
  let kept: string | null = null;
  try {
    const store = page.localStorage,
      asked = new URL(href).searchParams.get("backend");
    if (asked === "default") store.removeItem(KEPT);
    else if (asked) store.setItem(KEPT, asked);
    kept = store.getItem(KEPT);
  } catch {
    /* storage blocked: the site's own service */
  }
  const backend = (kept || own).replace(/\/+$/, "");
  return {
    siteRoot,
    backend,
    backendChosen: backend !== own,
    // (it answers browsers on localhost only; elsewhere the host passes the site's own address on to it)
    classrooms: local ? CLASSROOMS_SERVICE : new URL("api/schedules", siteRoot).href,
  };
}

/** The site's own folder, with the slash: SITE_ROOT + "piecesV2/…" + STAMP. Until setPage: the host's root. */
export let SITE_ROOT = "/";
/** The office's service, no slash at the end; it may hold a path. "": not known yet (tests), nothing is asked of it. */
export let BACKEND = "";
/** Another service than the site's own was asked for: a session of the site's own is not to be sent to it. */
export let BACKEND_CHOSEN = false;
/** localStorage: the session of the page "Управление". Another service has a key of its own. */
export const tokenKey = (): string => (BACKEND_CHOSEN ? `office-admin-token@${BACKEND}` : "office-admin-token");
/** localStorage: the visitor's account on the map (view/member.ts). */
export const memberKey = (): string => (BACKEND_CHOSEN ? `office-member@${BACKEND}` : "office-member");
/** localStorage: how the visitor's own character is with the service (view/profile.ts). */
export const characterKey = (): string => (BACKEND_CHOSEN ? `office-me-key@${BACKEND}` : "office-me-key");
/** The schedule's second choice: the Academy's classrooms service itself. */
export let CLASSROOMS = "/api/schedules";

export function setPage(page: PageLike): void {
  ({ siteRoot: SITE_ROOT, backend: BACKEND, backendChosen: BACKEND_CHOSEN, classrooms: CLASSROOMS } = servicesOf(page));
}
