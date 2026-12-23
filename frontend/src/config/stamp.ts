// The pictures' version. public/ goes out with no hash in its names and is kept by browsers for a year: without this at
// the end of every address under piecesV2/ a changed picture never arrives.

/** Put in by vite.config.ts (define): a hash of what is in public/piecesV2. */
declare const __STAMP__: string | undefined;

/** "?v=…", or "" where nothing puts it in. SITE_ROOT + "piecesV2/…" + STAMP */
export const STAMP: string = typeof __STAMP__ === "undefined" ? "" : `?v=${__STAMP__}`;
