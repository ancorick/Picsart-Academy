// Who of the office is signed in in this browser (the page "Управление", pages/admin/session.ts)? The logs and that page are
// an admin's and a teacher's, the editor an admin's: until the service has said so there are no buttons of them, and none
// when it does not answer. A teacher signs in on the map: their account there gives them a session of that page.
import { BACKEND, tokenKey } from "../config/backend";
import { createClient } from "../events/api/client";
import { officeApi } from "../events/api/office";
import type { AccountRole } from "../events/api/types";
import { shutPanel } from "../ui/panels";
import { as, tokenNow } from "../view/member";
import { office, setOffice, useOffice } from "../view/store";

const token = (): string | null => {
  try {
    return localStorage.getItem(tokenKey());
  } catch {
    return null; // (storage blocked: no session is kept)
  }
};
function keep(next: string | null): boolean {
  try {
    if (next === null) localStorage.removeItem(tokenKey());
    else localStorage.setItem(tokenKey(), next);
    return true;
  } catch {
    return false;
  }
}

let role: AccountRole | null = null;
function tell(now: AccountRole | null): void {
  role = now;
  const { panel } = office(),
    staff = now !== null,
    admin = now === "admin";
  if ((!staff && (panel === "logs" || panel === "more")) || (!admin && panel === "admin")) shutPanel("swap");
  if (office().admin !== admin || office().staff !== staff) setOffice({ admin, staff });
}

export function startSignedIn(): void {
  let over = false;
  const api = officeApi(createClient({ base: () => BACKEND, token, onExpired: () => void (over = true) }));
  async function ask(): Promise<void> {
    const mine = token();
    if (!BACKEND) return tell(null);
    if (!mine) return renew();
    over = false;
    const me = await api.me().catch(() => null);
    if (token() !== mine) return; // (signed out, or in as another, meanwhile: that one's answer is on its way)
    if (me) tell(me.account.role);
    else if (over) await renew(); // (no answer at all: as it was)
  }
  /** A session by the account on the map, when it is a teacher's. */
  async function renew(): Promise<void> {
    const mine = tokenNow(),
      got = mine && office().member?.teacher ? await as(mine).panel().catch(() => null) : null;
    if (tokenNow() !== mine) return;
    tell(got && keep(got.token) ? got.account.role : null);
  }
  void ask();
  // in or out of an account on the map: a teacher's session comes and goes with it, in the place of any other
  useOffice.subscribe((s, was) => {
    if (s.member?.id === was.member?.id) return;
    if (s.member?.teacher) return void renew();
    if (role !== "teacher") return;
    void api.logout().catch(() => {});
    keep(null);
    tell(null);
  });
  // signed in or out in another tab; come back to from the page "Управление" by the browser's "back"
  addEventListener("storage", (e) => {
    if (e.key === tokenKey() || e.key === null) void ask();
  });
  addEventListener("pageshow", (e) => {
    if (e.persisted) void ask();
  });
}
