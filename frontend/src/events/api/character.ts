// The visitor's account on the map and the characters made in it. The account's token stands where a session's does.
import type { Call } from "./client";
import type { Character, Done, MemberSeen, SeenCharacter, SignedIn } from "./types";

export type CharacterInput = Pick<Character, "first" | "last" | "wear">;
export interface Credentials {
  readonly first: string;
  readonly last: string;
  readonly password: string;
}

export const characterApi = (call: Call) => ({
  /** those let in, as every visitor is told of them */
  all: () => call<{ readonly characters: readonly SeenCharacter[] }>("GET", "/api/character/all"),
  mode: () => call<{ readonly approval: boolean }>("GET", "/api/character/mode"),
  add: (c: CharacterInput) => call<Character>("POST", "/api/character", c),
  change: (id: string, c: CharacterInput) => call<Character>("PUT", `/api/character/${id}`, c),
  drop: (id: string) => call<Done>("DELETE", `/api/character/${id}`),
  /** one made before there were accounts: asked with its own key for a token */
  byKey: () => call<Character>("GET", "/api/character"),

  /** keys: of the characters this browser made before there were accounts, the account's from now on */
  enter: (how: "login" | "register", who: Credentials, keys: readonly string[]) =>
    call<MemberSeen & { readonly token: string }>("POST", `/api/member/${how}`, { ...who, keys }),
  leave: () => call<Done>("POST", "/api/member/logout"),
  /** a teacher's: a session of the page "Управление" */
  panel: () => call<SignedIn>("POST", "/api/member/panel"),
  seen: () => call<MemberSeen>("GET", "/api/member"),
});
