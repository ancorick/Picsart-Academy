// Who is in the building besides the plan's students and teachers.
import { tr } from "./lang";

/** The floor's workers: a cleaner, a repairman and a robot about the floor: [the old drawn picture, the trade shown]. */
export const WORKERS: readonly (readonly [picture: string, trade: string])[] = [
  ["friday-cleanup", tr("Клинер")],
  ["incident-check", tr("Техник")],
  ["master", tr("Робот")],
];
export const WORKER_COLOR = "#94a3b8";
/** the visitor's own person's colour */
export const ME_COLOR = "#6366f1";
/** those the other visitors made */
export const GUEST_COLOR = "#0ea5e9";
