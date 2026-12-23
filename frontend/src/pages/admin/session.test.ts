import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { setPage } from "../../config/backend";
import { signIn, signOut, useSession } from "./session";

const account = { id: "a", login: "admin", name: "Админ", role: "admin", personId: null, active: true };
let me: () => Response;
beforeEach(() => {
  setPage({
    location: { href: "http://localhost/admin/", hostname: "localhost" },
    document: { documentElement: { dataset: {} } },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  });
  vi.stubGlobal("fetch", async (url: string) => {
    if (url.endsWith("/api/auth/me")) return me();
    return Response.json(url.endsWith("/login") ? { token: "t", account } : { kinds: {}, roles: {}, demo: false });
  });
});
afterEach(() => {
  signOut();
  vi.unstubAllGlobals();
});

it("signed in: the panel", async () => {
  me = () => Response.json({ account, teacherName: null });
  await signIn("admin", "x");
  expect(useSession.getState()).toMatchObject({ phase: "panel", me: { account } });
});
it("the password is right, but the service fails at the next question: said, not an empty form", async () => {
  me = () => Response.json({ error: "Ошибка сервера" }, { status: 500 });
  await expect(signIn("admin", "x")).rejects.toThrow("Ошибка сервера");
  expect(useSession.getState().phase).toBe("login");
});
