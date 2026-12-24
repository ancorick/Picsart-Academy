// The page "Управление" by the map's own form: a login of the panel typed where the name is, no surname with it. Whose it
// is and whether the password is right is the service's to say; no account of the map is made or signed in to.
import { BACKEND, SITE_ROOT, tokenKey } from "../config/backend";
import { ApiError, createClient } from "../events/api/client";
import { officeApi } from "../events/api/office";
import { setOffice } from "./store";

/** May it be a login of the panel (the same rule as the service's: backend/lib/office/accounts.ts)? */
export const isLogin = (typed: string): boolean => /^[\w.@-]{3,60}$/.test(typed.trim());

/** Signed in, and on to that page. Throws what is to be told in the form. */
export async function enterPanel(login: string, password: string): Promise<void> {
  const api = officeApi(createClient({ base: () => BACKEND, token: () => null, onExpired: () => {} })),
    { token } = await api.login(login.trim(), password);
  try {
    localStorage.setItem(tokenKey(), token); // (pages/admin/session.ts finds it there)
  } catch {
    // (the storage is shut to us: that page asks once more)
  }
  setOffice({ door: null }); // (come back to by the browser's "back", the map has no window over it)
  location.assign(`${SITE_ROOT}admin/`);
}
/** Not a login of the panel's, or not its password. */
export const isRefused = (e: unknown): boolean => e instanceof ApiError && e.status === 401;
