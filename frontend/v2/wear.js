// What the white robots (masterwalk.js: everyone on the map) can wear, each thing pictures of its own laid over the
// robot's (dress.js), each in five colours. What someone has on is a list of "<thing>:<colour>", in the order of WEAR's
// `over`: ["jeans:blue", "hoodie:red"].
// A new thing is one line here and its sheets in piecesV2/wear (robots/master3d/tools: wardrobe.py makes its form by its
// id, layers.py renders it, things_to_site.py packs it):
//   on: its place, one thing to a place (PLACES); also: other places it takes (a tuxedo the trousers' too);
//   not: places it is not worn with (a crown and a hat);
//   over: its turn over the others, the greater the higher; what is much nearer to the eye is seen over it all the same
//     (a hood over a chain, a rucksack from behind: dress.js, by the depth in the pictures), except on the head;
//   seen: the side it is shown from in the wardrobe (none: from the front);
//   hood: a top with a hood, a chain goes in under it (dress.js);
//   style: street or smart: nobody is dealt both at once; without: goes with any;
//   colors: black, white and three more (COLORS), the first is the one it is first put on in; tint: its own shades of them.
// (the tools read the beginning of these lines as they stand, id to over: robots/master3d/tools/wear.py)
/**
 * @typedef {{ id: string, name: string, on: string, over: number, colors: string[], also?: string[], not?: string[],
 *   style?: string, seen?: string, hood?: boolean, tint?: Record<string, string> }} Thing
 */
/** @type {Thing[]} */
// prettier-ignore
export const WEAR = [
  { id: "sneakers", name: "Кроссовки", on: "feet", over: 1, colors: ["red", "blue", "violet", "black", "white"], style: "street" },
  { id: "jeans", name: "Джинсы", on: "bottom", over: 2, colors: ["blue", "sky", "grey", "black", "white"], style: "street", tint: { blue: "#3a5896", sky: "#86acd8", grey: "#7c818c" } },
  { id: "hoodie", name: "Худи", on: "top", over: 3, colors: ["violet", "red", "sky", "black", "white"], style: "street", hood: true },
  { id: "tuxedo", name: "Смокинг", on: "top", over: 3, also: ["bottom"], colors: ["black", "white", "burgundy", "navy", "violet"], style: "smart" },
  { id: "chain", name: "Цепь PA", on: "necklace", over: 4, colors: ["gold", "silver", "violet", "black", "white"], style: "street", tint: { black: "#4a4c56", white: "#ffffff*1.15" } },
  { id: "glasses", name: "Круглые очки", on: "eyes", over: 8, colors: ["gold", "red", "blue", "black", "white"], tint: { black: "#4a4c56", white: "#ffffff*1.15" } },
  { id: "cap", name: "Кепка", on: "head", over: 9, colors: ["red", "blue", "violet", "black", "white"], style: "street" },
  { id: "headphones", name: "Наушники", on: "ears", over: 10, colors: ["black", "white", "burgundy", "navy", "violet"] },
];

/** The colours by name: what it is called (of a thing: «Худи, красный»), and its shade. @type {Record<string, [string, string]>} */
export const COLORS = {
  black: ["чёрный", "#2a2a30"],
  white: ["белый", "#e2e2e7"],
  violet: ["фиолетовый", "#7048c8"],
  red: ["красный", "#d62d34"],
  sky: ["голубой", "#63aee6"],
  blue: ["синий", "#2f5cc4"],
  grey: ["серый", "#8b8f99"],
  burgundy: ["бордовый", "#801a32"],
  navy: ["тёмно-синий", "#25315f"],
  gold: ["золото", "#ffc45a"],
  silver: ["серебро", "#cdcfd6"],
};
/** The wardrobe's shelves (wardrobe.js): a tab, its name, the places on it. @type {[string, string, [string, string][]][]} */
// prettier-ignore
export const SHELVES = [
  ["clothes", "Одежда", [["top", "Верх"], ["bottom", "Низ"], ["feet", "Обувь"]]],
  ["extras", "Аксессуары", [["eyes", ""], ["ears", ""], ["back", ""], ["bag", ""], ["tie", ""], ["wrists", ""], ["hands", ""]]],
  ["head", "Голова", [["head", ""]]],
  ["jewels", "Украшения", [["necklace", ""], ["earrings", ""], ["bracelets", ""], ["above", ""]]],
];
/** Things on the head lie over one another by their turn alone, whatever is nearer (but the headphones: dress.js). */
export const ON_HEAD = ["eyes", "head", "earrings", "above"];

const BY_ID = new Map(WEAR.map(t => [t.id, t]));
/** "hoodie:red" -> its thing and its colour. @param {string} w */
export function partsOf(w) {
  const [id, c] = String(w).split(":"),
    t = BY_ID.get(id);
  return t ? { t, id, color: t.colors.includes(c) ? c : t.colors[0] } : null;
}
/** The shade a thing's colour has. @param {Thing} t @param {string} color */
export const shadeOf = (t, color) => t.tint?.[color] || COLORS[color][1];

const takes = t => [t.on, ...(t.also || [])];
/** Can the two be on at once? @param {Thing} a @param {Thing} b */
export const goTogether = (a, b) =>
  !takes(a).some(p => takes(b).includes(p) || b.not?.includes(p)) && !takes(b).some(p => a.not?.includes(p));

/** What is on with `w` put on too: what cannot be worn with it comes off. @param {string[]} worn @param {string} w */
export function putOn(worn, w) {
  const p = partsOf(w);
  if (!p) return worn;
  const rest = worn.map(partsOf).filter(q => q && goTogether(q.t, p.t));
  return [...rest, p].sort((a, b) => a.t.over - b.t.over).map(q => `${q.id}:${q.color}`);
}
/** A list from anywhere (the page's address, what the browser kept), as it can be worn. @param {string[]} list @returns {string[]} */
export const asWorn = list => list.reduce(putOn, /** @type {string[]} */ ([]));

/** Whole looks, for the wardrobe's first tab. @type {[string, string[]][]} */
// prettier-ignore
export const LOOKS = [
  ["Без вещей", []],
  ["Каждый день", ["sneakers:white", "jeans:blue", "hoodie:violet"]],
  ["Рэпер", ["sneakers:red", "jeans:black", "hoodie:black", "chain:gold", "cap:red"]],
  ["Программист", ["jeans:grey", "hoodie:sky", "glasses:black", "headphones:white"]],
  ["Вечерний", ["tuxedo:black"]],
  ["Диджей", ["tuxedo:violet", "headphones:black"]],
  ["Профессор", ["tuxedo:navy", "glasses:gold"]],
  ["Всё белое", ["sneakers:white", "jeans:white", "hoodie:white", "cap:white", "chain:silver"]],
];

// ---------- what people on the map have on ----------
// Everyone their own look, dealt by their seat's id: the same at every visit. One to four things of one style which can
// be worn together, their colours quiet but for one, which others of them may repeat.
const CHANCE = { top: 0.8, bottom: 0.62, feet: 0.55, eyes: 0.2, head: 0.28, ears: 0.2, necklace: 0.16 },
  RARE = 0.12, // (a place not named above)
  MOST = 4,
  QUIET = ["black", "white", "grey", "navy", "blue"],
  METAL = ["gold", "silver"];
function dice(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909);
    h = (h + 0x6d2b79f5) | 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
}
/** @param {string} seed @returns {string[]} */
export function lookOf(seed) {
  const roll = dice(seed),
    one = a => a[Math.floor(roll() * a.length)],
    style = roll() < 0.22 ? "smart" : "street",
    fits = WEAR.filter(t => !t.style || t.style === style),
    places = [...new Set(fits.map(t => t.on))];
  roll();
  /** @type {string[]} */
  let worn = [];
  let loud = "";
  const add = t => {
    const calm = t.colors.filter(c => QUIET.includes(c)),
      rest = t.colors.filter(c => !QUIET.includes(c) && !METAL.includes(c)),
      metal = METAL.includes(t.colors[0]);
    let c;
    // (a black suit, blue jeans, a gold chain: what a thing is mostly seen in)
    if (roll() < 0.4 && (metal || calm.includes(t.colors[0]))) c = t.colors[0];
    else if (!loud && rest.length && (roll() < 0.75 || !calm.length)) c = loud = one(rest);
    else
      c =
        t.colors.includes(loud) && roll() < 0.35
          ? loud
          : one(metal ? [...t.colors.filter(k => METAL.includes(k)), ...calm] : calm.length ? calm : t.colors);
    if (worn.map(partsOf).every(p => p && goTogether(p.t, t))) worn = putOn(worn, `${t.id}:${c}`);
  };
  // (the smart one always has its suit)
  if (style === "smart") add(one(fits.filter(t => t.style === "smart" && t.on === "top")));
  for (const p of places) {
    if (worn.length >= MOST) break;
    if (roll() < (CHANCE[p] ?? RARE)) add(one(fits.filter(t => t.on === p)));
  }
  if (!worn.length) add(one(fits.filter(t => t.on === "top")));
  return worn;
}

// The page's address may dress everyone in the same: ?wear=hoodie:red,jeans:blue (?wear= : in nothing).
const ASKED = new URLSearchParams(location.search).get("wear"),
  SAME = ASKED === null ? null : asWorn(ASKED.split(","));
/** What each of a floor's `robots` has on, kept with them. */
export function dressAll(robots, floor) {
  for (const rb of robots) rb.wear = SAME || lookOf(`${floor}/${rb.id}`);
}
