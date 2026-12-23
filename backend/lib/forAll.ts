// The answers that are the same for everybody. In front of the published service stands its host's own copy of them
// (Vercel's CDN), so that a hundred open maps are one question to the service and the database may go on sleeping. Every
// change made through the service throws that copy away (app.ts, `purge`); the time given is for what changes by itself.
import type { Response } from "express";

/** The mark by which the copies are thrown away: one for all of them. */
export const TAG = "office";

/** `seconds`: how long it may be given as it is; `late`: how long after that it is still given while a new one is asked
 *  for. Any site may read it: a copy has no visitor of its own to be told apart by. */
export function forAll(res: Response, seconds: number, late = 60): void {
  res.set("Access-Control-Allow-Origin", "*");
  res.removeHeader("Vary");
  res.set("Vercel-CDN-Cache-Control", `max-age=${seconds}, stale-while-revalidate=${late}`);
  res.set("Vercel-Cache-Tag", TAG);
}
