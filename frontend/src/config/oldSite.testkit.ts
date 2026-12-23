// For the tests only: where the old site is (of tools/: tools/lib/oldSite.mjs). It may be absent, then what is compared
// with it is skipped.
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const PLACES = ["../vanilla/frontend"].map((p) => resolve(import.meta.dirname, "../..", p));
export const OLD_V2 = resolve(PLACES.find((p) => existsSync(p)) ?? PLACES[0]!, "v2");
