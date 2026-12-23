/** "Hayk  Darbinyan " -> the name and all the rest of it, as an account keeps them. */
export function splitName(typed: string): { first: string; last: string } {
  const [first = "", ...rest] = typed.split(/\s+/).filter(Boolean);
  return { first, last: rest.join(" ") };
}
