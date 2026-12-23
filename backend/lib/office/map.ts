// For the map and the panel's lists, no login: /meta, /office.
import type { Router } from "express";
import { forAll } from "../forAll.ts";
import { dayOf, onDay } from "../schedule.ts";
import type { Office } from "./context.ts";
import type { Count } from "./count.ts";
import { clean, dayKey, run } from "./input.ts";
import { KINDS, roleLabel, ROLES } from "./names.ts";
import { sayLive, sayUntil } from "./says.ts";

/** how long the answer may be given without asking the database: a change of it is told of at once (app.ts) */
const KEPT_S = 1800;

export function mapRoutes(r: Router, { q, items, demo, countsOf }: Office): void {
  r.get("/meta", (_req, res) => {
    forAll(res, KEPT_S);
    res.json({ kinds: KINDS, roles: ROLES, demo });
  });

  // the staff on site; the groups of the day with their numbers
  r.get(
    "/office",
    run(async (req, res) => {
      const day = dayKey(req.query.date ?? dayOf(new Date()));
      const [list, countOf, staff, lines] = await Promise.all([items(), countsOf(day), q.staffOn.all(), q.says.all()]);
      const says = lines.filter(sayLive);
      // (a Map: a group may be called "constructor")
      const groups = new Map<string, Pick<Count, "expected" | "present">>();
      for (const l of onDay(list, day)) {
        const key = clean(l.group);
        if (!key || groups.has(key)) continue;
        const c = countOf(key);
        if (c.expected != null || c.marked) groups.set(key, { expected: c.expected, present: c.present });
      }
      // (not longer than the line that ends first; a schedule that could not be had is asked for again)
      const ends = Math.min(...says.map(s => Date.parse(sayUntil(s)) - Date.now())) / 1000;
      if (list.length) forAll(res, Math.max(1, Math.min(KEPT_S, Math.floor(ends))));
      res.json({
        date: day,
        staff: staff.map(p => ({
          id: p.id,
          name: p.name,
          role: p.role,
          roleLabel: roleLabel(p.role),
          floor: p.floor,
        })),
        groups: Object.fromEntries(groups),
        says: Object.fromEntries(says.map(s => [s.name, s.text])),
      });
    }),
  );
}
