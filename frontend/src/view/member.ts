// The visitor's account on the map as this browser keeps it: its token and whose it is. Signed in, one stays so till one
// goes out, or an admin gives a new password. What the account has is view/profile.ts's.
import { BACKEND, memberKey } from "../config/backend";
import { characterApi } from "../events/api/character";
import { createClient } from "../events/api/client";
import type { Member } from "../events/api/types";
import { read, store } from "./kept";
import { office, setOffice } from "./store";

type Kept = Partial<Record<keyof Member | "token", unknown>> | null;
let token: string | null = null;

/** The service, asked with this token. */
export const as = (key: string | null, onExpired: () => void = () => {}) =>
  characterApi(createClient({ base: () => BACKEND, token: () => key, onExpired }));
export const tokenNow = (): string | null => token;

export function keepMember(t: string | null, m: Member | null): void {
  token = t;
  store(memberKey(), t && m ? { token: t, ...m } : null);
  setOffice({ member: t ? m : null });
}
function kept(): Kept {
  try {
    return JSON.parse(read(memberKey()) ?? "null") as Kept;
  } catch {
    return null; // (broken by somebody: not signed in)
  }
}
/** As the browser has it. */
export function readMember(): void {
  const v = kept();
  const whole = [v?.token, v?.id, v?.first, v?.last].every((s) => typeof s === "string" && s);
  token = whole ? String(v?.token) : null;
  setOffice({ member: whole ? { id: String(v?.id), first: String(v?.first), last: String(v?.last), ...(v?.teacher === true ? { teacher: true } : {}) } : null });
}
/** One's own person is an account's: till one is signed in the wardrobe is shut. (No service at all: nothing to sign in to.) */
export const isLocked = (s = office()): boolean => BACKEND !== "" && !s.member;
