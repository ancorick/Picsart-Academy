// One panel at a time: the time box, the logs, the editor, the settings' card, a phone's "more" menu. Which one is open is
// `panel` of the store; how one is opened and shut, and where the focus goes then, is here.
import type { RefObject } from "react";
import { flushSync } from "react-dom";
import { commands, provide } from "../view/commands";
import { office, setOffice, useOffice, type Panel } from "../view/store";

/** close: Escape or its ×. beside: a phone's tap on the map. swap: something else takes its place */
export type ShutWhy = "close" | "beside" | "swap";
type PanelEl = RefObject<HTMLElement | null>;

export const PHONE = "(max-width: 600px)";
export const isPhone = (): boolean => matchMedia(PHONE).matches;

const elements: Readonly<Record<Panel, PanelEl>> = {
  time: { current: null },
  logs: { current: null },
  admin: { current: null },
  settings: { current: null },
  more: { current: null },
};
const setter = (p: Panel) => (el: HTMLElement | null): void => {
  elements[p].current = el;
};
const setters = {
  time: setter("time"),
  logs: setter("logs"),
  admin: setter("admin"),
  settings: setter("settings"),
  more: setter("more"),
} as const;
/** For the panel's own element: <section ref={panelRef("logs")}>. The same function every time. */
export const panelRef = (p: Panel): ((el: HTMLElement | null) => void) => setters[p];
/** The panel's element, for useMorph and useSheet. */
export const panelEl = (p: Panel): PanelEl => elements[p];

const BUTTONS: Readonly<Record<Panel, string>> = {
  time: "#time-btn",
  logs: "#logs-btn",
  admin: ".hud [data-act=admin]",
  settings: "#settings-btn",
  more: "#more-btn",
};
/** The button of a panel that is on the screen: the logs' and the editor's sit in a shut menu on a phone, "⋯" then. */
export function buttonOf(p: Panel): HTMLElement | null {
  const own = document.querySelector<HTMLElement>(BUTTONS[p]);
  return own && own.getClientRects().length > 0 ? own : document.querySelector<HTMLElement>(BUTTONS.more);
}

const focusIn = (p: Panel): HTMLElement | null => {
  const at = document.activeElement;
  return at instanceof HTMLElement && elements[p].current?.contains(at) ? at : null;
};

export function openPanel(p: Panel): void {
  const was = office().panel;
  if (was === p || (p === "logs" && !office().staff) || (p === "admin" && !office().admin)) return;
  // (the editor is one floor's)
  if (p === "admin") commands.endBoth();
  // (a field left with the focus would keep a phone's keyboard up over the new panel)
  if (was) focusIn(was)?.blur();
  setOffice({ panel: p });
}
export function shutPanel(why: ShutWhy): void {
  const p = office().panel;
  if (!p) return;
  // asked before it is hidden: a hidden thing has no focus
  const inside = focusIn(p);
  if (why === "beside") inside?.blur();
  // (at once: a sheet that slid away is hidden in the same step its shift is cleared, the button is focused after)
  flushSync(() => setOffice({ panel: null }));
  if (why === "close" && inside) buttonOf(p)?.focus();
}
export function togglePanel(p: Panel): void {
  if (office().panel === p) shutPanel("close");
  else openPanel(p);
}

/** A tap on the map's empty place: on a phone it shuts what is open beside it, and only that. */
export function tapBeside(hadSelected: boolean): boolean {
  if (!isPhone()) return false;
  const { panel, lessons } = office();
  // (an item chosen in the editor: the tap let it go, the editor stays)
  if ((panel === "time" || panel === "logs" || panel === "admin") && !hadSelected) {
    shutPanel("beside");
    return true;
  }
  if (!lessons) return false;
  setOffice({ lessons: false });
  return true;
}
export const providePanels = (): (() => void) =>
  provide({
    tapBeside,
    toggleAdmin(on = office().panel !== "admin") {
      if (on) openPanel("admin");
      else if (office().panel === "admin") shutPanel("close");
    },
  });

/** Escape, a press beside, the search opened: what shuts a panel from outside of it. Gives back what takes them off. */
export function listenForPanels(): () => void {
  const onKey = (e: KeyboardEvent): void => {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    const { panel } = office();
    // (the editor is not shut by it: there it lets the chosen item go)
    if (panel && panel !== "admin") shutPanel("close");
  };
  const onDown = (e: PointerEvent): void => {
    const { panel } = office();
    if ((panel !== "more" && panel !== "settings") || !(e.target instanceof Node)) return;
    if (elements[panel].current?.contains(e.target) || buttonOf(panel)?.contains(e.target)) return;
    shutPanel("swap");
  };
  const unsubscribe = useOffice.subscribe((now, was) => {
    if (now.search && !was.search && (now.panel === "more" || now.panel === "settings")) setOffice({ panel: null });
  });
  addEventListener("keydown", onKey);
  addEventListener("pointerdown", onDown);
  return () => {
    unsubscribe();
    removeEventListener("keydown", onKey);
    removeEventListener("pointerdown", onDown);
  };
}
