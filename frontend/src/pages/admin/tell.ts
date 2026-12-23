// What has no form of its own to be told in is told by the browser's own windows.
import { SessionEnded } from "../../events/api/client";

export const messageOf = (e: unknown): string => (e instanceof Error && e.message ? e.message : String(e));
export const tell = (e: unknown): void => alert(messageOf(e));
/** A request nobody waits for: its failure is told, not lost. */
export const told = (work: Promise<unknown>): void => void work.catch(tell);
/** Told in the form it was sent from; the session's end in a window, for the form is gone together with the session.
 *  `there`: the form still shows what was sent. */
export function tellIn(show: (text: string) => void, e: unknown, there = true): void {
  if (there && !(e instanceof SessionEnded)) show(messageOf(e));
  else tell(e);
}
