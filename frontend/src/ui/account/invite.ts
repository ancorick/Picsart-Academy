// The word to a newcomer: a visitor with nobody of their own on the map is asked whether they would like one, once the map
// has come. Shut, it does not come back till the site is opened anew (a reload is not that). ?invite: at once, whoever it is.
import { useEffect } from "react";
import { isNewcomer } from "../../view/profile";
import { office, setOffice, useOffice, type OfficeState } from "../../view/store";

const SAID = "office-invited",
  /** the first moments of the map are looked at, and the service has said how one's person is */
  AFTER_MS = 2400,
  AGAIN_MS = 1000;

const said = (): boolean => {
  try {
    return sessionStorage.getItem(SAID) === "1";
  } catch {
    return false; // (the storage is shut to us)
  }
};
function keepSaid(): void {
  try {
    sessionStorage.setItem(SAID, "1");
  } catch {
    // not kept: said again after a reload
  }
}
/** The visitor is busy with something else: it waits. */
export const isBusy = (s: Pick<OfficeState, "panel" | "wardrobe" | "search" | "door">): boolean => !!(s.panel || s.wardrobe || s.search || s.door);

/** Opens the window once the map is up; `greeted` of the store says when that is over with. */
export function useInvite(): void {
  const up = useOffice((s) => s.boot !== "on" && s.nogl === null);
  useEffect(() => {
    if (!up || office().greeted) return;
    const asked = new URLSearchParams(location.search),
      now = asked.has("invite"),
      done = (): void => setOffice({ greeted: true });
    if (!now && (asked.has("test") || said())) return done();
    let timer = setTimeout(look, now ? 300 : AFTER_MS),
      stop = (): void => {};
    function look(): void {
      if (!now && !isNewcomer()) return done();
      if (isBusy(office())) {
        timer = setTimeout(look, AGAIN_MS);
        return;
      }
      setOffice({ door: "invite" });
      keepSaid();
      // (gone on from it to the account, and to the wardrobe: over when all of them are shut)
      stop = useOffice.subscribe((s) => {
        if (s.door || s.wardrobe) return;
        stop();
        done();
      });
    }
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [up]);
}
