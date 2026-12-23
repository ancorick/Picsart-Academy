// The ways in from the icon on a phone's home screen (public/manifest.json): ?open=lessons | search | floor2. The word
// leaves the address before anything is opened.
import { commands } from "../view/commands";
import { office } from "../view/store";
import { pressFloor } from "./shell/press";

/** after the map's first moments: the floor has come, the buttons are in place */
const FIRST_MS = 1200,
  AGAIN_MS = 300;

/** Taken out of the address once for the page: an effect run twice asks here twice. */
let asked: string | null | undefined;
function take(): string | null {
  const url = new URL(location.href),
    what = url.searchParams.get("open");
  if (what === null) return null;
  url.searchParams.delete("open");
  try {
    history.replaceState(history.state, "", url);
  } catch {
    // a file:// page: the address stays
  }
  return what;
}
function open(what: string): void {
  if (what === "lessons") commands.openNow();
  else if (what === "search") commands.openSearch();
  else if (what === "floor2") pressFloor(2);
}
/** Opens what the address asks for once the map is up. Gives the stop. */
export function openAsked(): () => void {
  if (asked === undefined) asked = take();
  if (!asked) return () => {};
  let timer = setTimeout(look, FIRST_MS);
  function look(): void {
    if (office().boot === "on") {
      timer = setTimeout(look, AGAIN_MS);
      return;
    }
    const what = asked;
    asked = null;
    if (what) open(what);
  }
  return () => clearTimeout(timer);
}
