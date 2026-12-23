// The wardrobe's address, ?wardrobe: a step of the browser's history. "Back" (a phone's too) shuts the panel and leaves
// the page open, "forward" opens it again; the page opened with that address opens it once the map is up.
// The word that the panel is shut ("close") and the step back ("popstate") both come a moment after they were asked for,
// on a busy phone after the next press. So nothing here goes by a flag of somebody's: it looks at the panel itself.

export interface RouteHost {
  history: Pick<History, "state" | "pushState" | "replaceState" | "back">;
  href(): string;
  isOpen(): boolean;
  open(): void;
  shut(): void;
}
export interface Route {
  /** opened by a button: a step on */
  go(): void;
  /** at the page's start; true: the address asks for the panel, call `up` when the map is there */
  arrive(): boolean;
  up(): void;
  /** the dialog's "close" */
  closed(): void;
  /** the window's "popstate" */
  popped(): void;
}

/** The page's address with the panel open or without. */
export function addressOf(href: string, on: boolean): URL {
  const u = new URL(href);
  if (on) u.searchParams.set("wardrobe", "");
  else u.searchParams.delete("wardrobe");
  u.search = u.search.replace(/=(?=&|$)/g, "");
  return u;
}

export function createRoute(host: RouteHost): Route {
  const { history } = host;
  let undone = false, // shut by "back"
    leaving = false; // a step back made here, on its way
  const state = (): Record<string, unknown> => (history.state as Record<string, unknown> | null) ?? {},
    here = (): boolean => !!state().wardrobe;
  const enter = (): void => {
    try {
      if (!here()) history.pushState({ ...state(), wardrobe: true }, "", addressOf(host.href(), true));
    } catch {
      // a file:// page: the panel without an address
    }
  };
  return {
    go() {
      enter();
      host.open();
    },
    arrive() {
      if (!new URL(host.href()).searchParams.has("wardrobe")) return false;
      // (come by the link: the map is put behind it, for "back" to have where to go; loaded anew, it is there already)
      if (!here())
        try {
          history.replaceState(history.state, "", addressOf(host.href(), false));
        } catch {
          // a file:// page
        }
      enter();
      return true;
    },
    up() {
      if (here() && !host.isOpen()) host.open();
    },
    // (shut by its button, Escape or Save: the step back is made here; by "back" itself, it is made already. One step only
    // for each shutting, and none once it is open again, else the page itself was left)
    closed() {
      const made = undone || leaving;
      undone = false;
      if (made || host.isOpen() || !here()) return;
      leaving = true;
      history.back();
    },
    popped() {
      const ours = leaving;
      leaving = false;
      if (here() === host.isOpen()) return;
      if (!host.isOpen()) return host.open();
      if (ours) return enter(); // (opened again before the step back was made)
      undone = true;
      host.shut();
    },
  };
}
