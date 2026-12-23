// Who is in the building besides the plan's students and teachers, and the pictures of people the map may need.
/** The floor's workers: a cleaner, a repairman and a robot about the floor: [picture, trade]. */
export const WORKERS: readonly (readonly [string, string])[] = [
  ["friday-cleanup", "Клинер"],
  ["incident-check", "Техник"],
  ["master", "Робот"],
];
export const WORKER_COLOR = "#94a3b8";
/** v1's people with a picture of sitting with their back to the camera; the others take one like them (scene/paint.ts) */
export const SEATED_BACKS: readonly string[] = ["checker", "commenter", "joiner", "poster", "reels", "scout"];
/** the visitor's own person's colour */
export const ME_COLOR = "#6366f1";
