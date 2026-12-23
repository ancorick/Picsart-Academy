// For the map and the panel's lists, no login: /meta, /office.
import type { Router } from "express";
import { dayOf, onDay } from "../schedule.ts";
import type { Office } from "./context.ts";
import { rosterCounts } from "./count.ts";
import type { Count } from "./count.ts";
import { clean, dayKey, run } from "./input.ts";
import { KINDS, roleLabel, ROLES } from "./names.ts";
import { sayLive } from "./says.ts";

export function mapRoutes(r: Router, { q, items, demo, countOf }: Office): void {
  r.get("/meta", (_req, res) => {
    res.json({ kinds: KINDS, roles: ROLES, demo });
  });

  // the staff on site; the groups of the day with their numbers
  r.get(
    "/office",
    run((req, res) => {
      const day = dayKey(req.query.date ?? dayOf(new Date()));
      const counts = rosterCounts(q);
      // (a Map: a group may be called "constructor")
      const groups = new Map<string, Pick<Count, "expected" | "present">>();
      for (const l of onDay(items(), day)) {
        const key = clean(l.group);
        if (!key || groups.has(key)) continue;
        const c = countOf(key, day, counts);
        if (c.expected != null || c.marked) groups.set(key, { expected: c.expected, present: c.present });
      }
      res.json({
        date: day,
        staff: q.staffOn
          .all()
          .map(p => ({ id: p.id, name: p.name, role: p.role, roleLabel: roleLabel(p.role), floor: p.floor })),
        groups: Object.fromEntries(groups),
        says: Object.fromEntries(
          q.says
            .all()
            .filter(sayLive)
            .map(s => [s.name, s.text]),
        ),
      });
    }),
  );
}
