// Who is signed in. A store of its own and no state of a component: the client signs out from outside React.
import { create } from "zustand";
import { BACKEND, BACKEND_CHOSEN } from "../../config/backend";
import { createClient } from "../../events/api/client";
import { type OfficeApi, officeApi } from "../../events/api/office";
import type { Me, Meta, SignedIn } from "../../events/api/types";

export interface Session {
  readonly phase: "boot" | "login" | "panel";
  /** the line shown before the service has answered, or when it has not */
  readonly boot: string;
  readonly meta: Meta | null;
  readonly me: Me | null;
}
export const useSession = create<Session>()(() => ({ phase: "boot", boot: "Загрузка…", meta: null, me: null }));

// (a service asked for by ?backend= has a key of its own: the site's own session is not to be sent to it)
const storageKey = (): string => (BACKEND_CHOSEN ? `office-admin-token@${BACKEND}` : "office-admin-token");
let token: string | null = null;
try {
  token = localStorage.getItem(storageKey());
} catch {
  /* storage blocked */
}
function keepToken(next: string | null): void {
  token = next;
  try {
    if (next === null) localStorage.removeItem(storageKey());
    else localStorage.setItem(storageKey(), next);
  } catch {
    /* storage blocked: until the page is left */
  }
}

export const api: OfficeApi = officeApi(createClient({ base: () => BACKEND, token: () => token, onExpired: signOut }));

export function signOut(): void {
  if (token)
    fetch(`${BACKEND}/api/auth/logout`, { method: "POST", headers: { authorization: `Bearer ${token}` } }).catch(
      () => {},
    );
  keepToken(null);
  useSession.setState({ phase: "login", me: null });
}

/** `failed`: told why a token kept did not let one in. */
export async function start(failed?: (e: unknown) => void): Promise<void> {
  if (!BACKEND) {
    useSession.setState({
      phase: "boot",
      boot: "Сервис офиса (backend) не подключён: впишите его адрес в src/config/backend.ts (PUBLISHED) или откройте страницу с ?backend=https://…",
    });
    return;
  }
  let meta: Meta;
  try {
    meta = await api.meta();
  } catch (e) {
    const why = e instanceof Error ? e.message : String(e);
    useSession.setState({ phase: "boot", boot: `Сервис офиса не отвечает (${BACKEND}): ${why}` });
    return;
  }
  // (any failure: not signed in; only a 401 forgets the token)
  const me = token
    ? await api.me().catch((e: unknown) => {
        failed?.(e);
        return null;
      })
    : null;
  useSession.setState({ meta, me, phase: me ? "panel" : "login" });
}

async function enter(asked: Promise<SignedIn>): Promise<void> {
  keepToken((await asked).token);
  const why: unknown[] = [];
  await start(e => why.push(e));
  if (why.length) throw why[0]; // (else the form would stand there emptied, without a word)
}
/** Both throw what is to be told in the form. */
export const signIn = (login: string, password: string): Promise<void> => enter(api.login(login, password));
export const signInDemo = (): Promise<void> => enter(api.demo());
