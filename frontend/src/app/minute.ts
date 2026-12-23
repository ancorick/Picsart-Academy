// The page's one clock: the minute of the day shown (Yerevan's), of the moment picked in the time box or of now. Whoever
// shows a lesson, a count or the hour's light follows `minute` and `moment` of the store and needs no timer of their own.
import { minutesOf } from "../config/schedule";
import { provide } from "../view/commands";
import { office, setOffice } from "../view/store";

const LOOK_MS = 1000,
  MINUTE_MS = 60_000;

/** Gives the page its minute from now on and the command setMoment; the function given back stops it. */
export function startMinute(): () => void {
  let last = -1;
  const show = (moment: Date | null): void => {
    last = Math.floor(Date.now() / MINUTE_MS);
    // (both at once: nobody sees the new moment with the old minute)
    setOffice({ moment, minute: minutesOf(moment ?? new Date()) });
  };
  show(office().moment);
  const taken = provide({ setMoment: show });
  // (every second, not once in 60: a computer that slept, or a tab that was hidden, is right again at once)
  const timer = setInterval(() => {
    if (Math.floor(Date.now() / MINUTE_MS) === last) return;
    last = Math.floor(Date.now() / MINUTE_MS);
    if (!office().moment) setOffice({ minute: minutesOf(new Date()) });
  }, LOOK_MS);
  return () => {
    clearInterval(timer);
    taken();
  };
}
