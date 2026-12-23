// @ts-nocheck
// Words: a number with its Russian noun, and names made alike to be compared.

/**
 * A number with the noun in the form Russian wants after it: ru(3, "урок", "урока", "уроков") -> "3 урока".
 * @param {number} n  @param {string} one  @param {string} few  @param {string} many
 */
export const ru = (n, one, few, many) => {
  const a = n % 10,
    b = n % 100;
  return `${n} ${a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many}`;
};

/**
 * A group's (or anyone's) name with its spaces made single: the key it is kept and looked up by.
 * @param {string} [g]
 */
export const groupKey = g => (g ? String(g).split(/\s+/).filter(Boolean).join(" ") : "");

/** The same in small letters: for names typed by hand. @param {string} [s] */
export const nameKey = s => groupKey(s).toLowerCase();
