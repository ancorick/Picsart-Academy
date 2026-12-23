// What every subject's addresses are given to work with.
import type { Auth } from "../auth.ts";
import type { Db, ScheduleItem } from "../types.ts";
import type { CountOf } from "./count.ts";
import type { People } from "./person.ts";
import type { Queries } from "./queries.ts";
import type { Rights } from "./rights.ts";

export interface Office {
  db: Db;
  auth: Auth;
  items: () => ScheduleItem[];
  integrationKey: string;
  demo: boolean;
  q: Queries;
  rights: Rights;
  people: People;
  countOf: CountOf;
}
