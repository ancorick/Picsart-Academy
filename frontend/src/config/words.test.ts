import { expect, test } from "vitest";
import { groupKey, nameKey, ru } from "./words";

test("the noun after a number", () => {
  const f = (n: number) => ru(n, "урок", "урока", "уроков");
  expect([1, 2, 5, 11, 12, 14, 21, 22, 25, 101, 111, 112].map(f)).toEqual([
    "1 урок", "2 урока", "5 уроков", "11 уроков", "12 уроков", "14 уроков", "21 урок", "22 урока", "25 уроков", "101 урок", "111 уроков", "112 уроков",
  ]);
});
test("names made alike", () => {
  expect(groupKey("  AI   12 ")).toBe("AI 12");
  expect(groupKey(undefined)).toBe("");
  expect(nameKey("Ada  Lovelace")).toBe("ada lovelace");
});
