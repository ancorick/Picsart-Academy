import { tr } from "../../config/lang";
/** (the same rule as the service's: backend/lib/office/members.ts) */
const MIN = 4;
/** What is wrong with a password as it was typed; "": nothing is. fresh: a new one is being thought of. */
export function passwordError(typed: string, fresh: boolean): string {
  if (!typed) return fresh ? tr("Придумайте пароль") : tr("Напишите пароль");
  return fresh && typed.length < MIN ? tr("Не короче {0} символов", MIN) : "";
}
