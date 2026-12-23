// The visitor's own character with the office's service: its key, given once, stands where a session's token does.
import type { Call } from "./client";
import type { Character, Done, SeenCharacter } from "./types";

export type CharacterInput = Pick<Character, "first" | "last" | "wear">;

export type CharacterApi = ReturnType<typeof characterApi>;
export const characterApi = (call: Call) => ({
  /** those let in, as every visitor is told of them */
  all: () => call<{ readonly characters: readonly SeenCharacter[] }>("GET", "/api/character/all"),
  mode: () => call<{ readonly approval: boolean }>("GET", "/api/character/mode"),
  add: (c: CharacterInput) => call<Character & { readonly key: string }>("POST", "/api/character", c),
  mine: () => call<Character>("GET", "/api/character"),
  change: (c: CharacterInput) => call<Character>("PUT", "/api/character", c),
  drop: () => call<Done>("DELETE", "/api/character"),
});
