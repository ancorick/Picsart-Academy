// @ts-nocheck
// Where the office's schedule service lives (backend/). On localhost it is the one started with `npm start` in backend/
// (port 3001). For the published site put the address of the deployed service (Render) in PUBLISHED, e.g.
// "https://picsart-office.onrender.com". A different one can be tried without editing: ?backend=https://... in the
// address (it is remembered in this browser; ?backend=default forgets it).
const PUBLISHED = "https://picsart-office-backend.onrender.com";
const LOCAL = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
let chosen = null;
try {
  const q = new URLSearchParams(location.search).get("backend");
  if (q === "default") localStorage.removeItem("office-backend");
  else if (q) localStorage.setItem("office-backend", q);
  chosen = localStorage.getItem("office-backend");
} catch {
  /* storage blocked */
}
export const BACKEND = (chosen || (LOCAL ? "http://localhost:3001" : PUBLISHED)).replace(/\/+$/, "");
// the classrooms service itself: the second choice (it answers browsers on localhost only; elsewhere through the
// site's own /api/schedules, which netlify.toml and vercel.json pass on)
export const CLASSROOMS = LOCAL ? "https://classrooms.picsartacademy.am/api/schedules" : "/api/schedules";

// The New Year's look: snow falling slowly over the whole window, from the 1st of December to the 15th of January
// (v2/snow.js). `false` turns it off for good. To look at it out of season, or without it: ?snow=1 / ?snow=0 in the
// address (for that visit only).
export const NEW_YEAR = true;
