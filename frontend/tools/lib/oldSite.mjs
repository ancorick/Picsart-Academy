// Where the old site is: the only place of tools/ that says it (of the tests: src/config/oldSite.testkit.ts).
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const PLACES = ["../vanilla/frontend"].map(p => resolve(import.meta.dirname, "../..", p));
export const OLD_SITE = PLACES.find(p => existsSync(p)) ?? PLACES[0];
/** its v2/ as an address to import from, with the slash */
export const OLD_V2 = pathToFileURL(`${OLD_SITE}/v2/`).href;
