// ?stress: the building with many times its people, to measure the page by. Linked from nowhere, kept nowhere.

/**
 * How many times the usual number of people, by the address's query ("?stress=5"): 2..10, ?stress alone 10; null: as usual.
 * The copies are made by sim/people.ts.
 */
export function stressOf(search: string): number | null {
  const asked = new URLSearchParams(search).get("stress");
  if (asked === null) return null;
  const n = asked.trim() === "" ? NaN : Math.round(Number(asked));
  return Number.isNaN(n) ? 10 : Math.max(2, Math.min(10, n));
}
