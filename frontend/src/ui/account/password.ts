/** (the same rule as the service's: backend/lib/office/members.ts) */
const MIN = 4;
/** What is wrong with a password as it was typed; "": nothing is. fresh: a new one is being thought of. */
export function passwordError(typed: string, fresh: boolean): string {
  if (!typed) return fresh ? "Придумайте пароль" : "Напишите пароль";
  return fresh && typed.length < MIN ? `Не короче ${MIN} символов` : "";
}
