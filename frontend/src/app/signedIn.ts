// Is an admin of the office signed in in this browser (the page "Управление", pages/admin/session.ts)? The logs and the
// editor are theirs: until the service has said so there are no buttons of them, and none when it does not answer.
import { BACKEND, tokenKey } from "../config/backend";
import { createClient } from "../events/api/client";
import { officeApi } from "../events/api/office";
import { shutPanel } from "../ui/panels";
import { office, setOffice } from "../view/store";

const token = (): string | null => {
  try {
    return localStorage.getItem(tokenKey());
  } catch {
    return null; // (storage blocked: no session is kept)
  }
};

function tell(admin: boolean): void {
  const { panel } = office();
  if (!admin && (panel === "logs" || panel === "admin" || panel === "more")) shutPanel("swap");
  if (office().admin !== admin) setOffice({ admin });
}

export function startSignedIn(): void {
  const api = officeApi(createClient({ base: () => BACKEND, token, onExpired: () => tell(false) }));
  async function ask(): Promise<void> {
    const mine = token();
    if (!mine || !BACKEND) return tell(false);
    const me = await api.me().catch(() => null);
    // (signed out, or in as another, meanwhile: that one's answer is on its way. No answer: as it was)
    if (me && token() === mine) tell(me.account.role === "admin");
  }
  void ask();
  // signed in or out in another tab; come back to from the page "Управление" by the browser's "back"
  addEventListener("storage", (e) => {
    if (e.key === tokenKey() || e.key === null) void ask();
  });
  addEventListener("pageshow", (e) => {
    if (e.persisted) void ask();
  });
}
