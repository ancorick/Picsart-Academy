// Who else is looking at the map (FEATURES.viewers): the connection of events/live.ts joined to the page. It says where
// this page looks (the pointer over the map on a computer, the middle of what is seen of it on a phone), puts the count
// into the store and gives the others' dots to ui/viewers. A tab not looked at leaves, and comes back when it is.
import { BACKEND } from "../config/backend";
import { FEATURES } from "../config/features";
import type { Vec2 } from "../config/types";
import { createLive, liveUrl, SEND_MS, type LookedAt } from "../events/live";
import { showDotsOf } from "../ui/viewers/dotLayer";
import { groundUnder, screen } from "../view/screen";
import { office, setOffice, useOffice } from "../view/store";

const KEY = "office-viewers-eye",
  /** the page's first moments are the map's own */
  FIRST_MS = 1500,
  LOOK_MS = 500;

function keptEye(): boolean {
  try {
    return localStorage.getItem(KEY) !== "0";
  } catch {
    return true; // (storage blocked: shown)
  }
}
function keepEye(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    /* not kept */
  }
}

/** Made outside React (StrictMode would open two connections). The function given back ends it. */
export function startLive(): () => void {
  if (!FEATURES.viewers || !BACKEND) return () => {};
  const touch = matchMedia("(hover: none)"),
    root = document.documentElement,
    under: Vec2 = [0, 0];
  // the pointer while it is over the map itself, not over a panel
  let mouse = false,
    mouseX = 0,
    mouseY = 0;

  function where(out: LookedAt): boolean {
    if (office().boot === "on") return false;
    out.floor = screen.both ? 0 : screen.floor;
    if (screen.both) return true;
    if (!touch.matches && !mouse) return false;
    // (a phone has no pointer: the middle of the map over the buttons or a sheet)
    const x = touch.matches ? screen.W / 2 : mouseX,
      y = touch.matches ? (screen.H - screen.hud) / 2 : mouseY;
    if (!groundUnder(x, y, under)) return false;
    out.i = under[0];
    out.j = under[1];
    return true;
  }

  setOffice({ viewers: { n: null, eye: keptEye() } });
  const live = createLive({
    url: liveUrl(BACKEND),
    eye: office().viewers.eye,
    where,
    onCount: (n) => {
      if (n !== office().viewers.n) setOffice((s) => ({ viewers: { ...s.viewers, n } }));
    },
  });
  showDotsOf(live);
  const offEye = useOffice.subscribe((s, was) => {
    if (s.viewers.eye === was.viewers.eye) return;
    keepEye(s.viewers.eye);
    live.setEye(s.viewers.eye);
  });

  let up = false,
    first = setTimeout(begin, FIRST_MS);
  function begin(): void {
    if (office().boot === "on") {
      first = setTimeout(begin, LOOK_MS);
      return;
    }
    up = true;
    if (!document.hidden) live.start();
  }
  const ticks = setInterval(live.tick, SEND_MS);

  const onMove = (e: PointerEvent): void => {
    if (e.pointerType !== "mouse") return;
    mouse = e.target instanceof Element && e.target.closest("#map") !== null;
    mouseX = e.clientX;
    mouseY = e.clientY;
  };
  const onLeave = (): void => {
    mouse = false;
  };
  const onShown = (): void => {
    if (document.hidden) live.stop();
    else if (up) live.start();
  };
  addEventListener("pointermove", onMove, { passive: true });
  root.addEventListener("mouseleave", onLeave);
  document.addEventListener("visibilitychange", onShown);
  addEventListener("pagehide", live.stop);
  return () => {
    clearTimeout(first);
    clearInterval(ticks);
    offEye();
    removeEventListener("pointermove", onMove);
    root.removeEventListener("mouseleave", onLeave);
    document.removeEventListener("visibilitychange", onShown);
    removeEventListener("pagehide", live.stop);
    showDotsOf(null);
    live.stop();
  };
}
