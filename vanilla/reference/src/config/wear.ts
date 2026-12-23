// @ts-nocheck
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
//   hair: it is hair: headphones sink into it, not go in under it;
//   lift: it stands higher by so many of the picture's pixels (on wheels);
//   rare: how much rarer than the others of its place it is dealt to people on the map (1: as they are);
//   season: winter or summer: nobody is dealt both at once;
//   with: the tops it is dealt with ("": with none on); in the wardrobe it goes with any;
//   second: the shade of what is painted in another colour than it is (a deer, a number, a lit sole), by its colour, "":
//     with any other;
//   colors: black, white and three more (COLORS), the first is the one it is first put on in; tint: its own shades of them.
// (the tools read the beginning of these lines as they stand, id to over: robots/master3d/tools/wear.py)
/**
 * @typedef {{ id: string, name: string, on: string, over: number, colors: string[], also?: string[], not?: string[],
 *   style?: string, seen?: string, hood?: boolean, hair?: boolean, lift?: number, rare?: number,
 *   tint?: Record<string, string>, second?: Record<string, string>,
 *   season?: string, with?: string[] }} Thing
 */
/** @type {Thing[]} */
// prettier-ignore
export const WEAR = [
  { id: "sneakers", name: "Кроссовки", on: "feet", over: 10, colors: ["red", "blue", "violet", "black", "white"], style: "street" },
  { id: "keds", name: "Кеды", on: "feet", over: 10, colors: ["red", "blue", "green", "black", "white"], style: "street" },
  { id: "lights", name: "Кроссовки с подсветкой", on: "feet", over: 10, colors: ["sky", "pink", "violet", "black", "white"], style: "street", second: { black: "#3fc4ff", white: "#3fc4ff", sky: "#3fb4ff", pink: "#ff5fa8", violet: "#9a62ff" } },
  { id: "rollers", name: "Ролики", on: "feet", over: 10, colors: ["pink", "violet", "sky", "black", "white"], style: "street", lift: 20, rare: 0.4 },
  { id: "shoes", name: "Туфли", on: "feet", over: 10, colors: ["brown", "burgundy", "grey", "black", "white"], style: "smart", tint: { grey: "#6d717b" } },
  { id: "winter-boots", name: "Зимние ботинки", on: "feet", over: 10, colors: ["brown", "beige", "burgundy", "black", "white"], season: "winter" },
  { id: "rain-boots", name: "Резиновые сапоги", on: "feet", over: 10, colors: ["yellow", "green", "red", "black", "white"], style: "street", rare: 0.5 },
  { id: "cowboy-boots", name: "Ковбойские сапоги", on: "feet", over: 10, colors: ["brown", "beige", "burgundy", "black", "white"], style: "street", rare: 0.5 },
  { id: "sandals", name: "Сандалии", on: "feet", over: 10, colors: ["brown", "blue", "beige", "black", "white"], style: "street", rare: 0.6, season: "summer" },
  { id: "bunnies", name: "Тапочки-зайцы", on: "feet", over: 10, colors: ["pink", "grey", "sky", "black", "white"], style: "street", rare: 0.4 },
  { id: "jeans", name: "Джинсы", on: "bottom", over: 20, colors: ["blue", "sky", "grey", "black", "white"], style: "street", tint: { blue: "#3a5896", sky: "#86acd8", grey: "#7c818c" } },
  { id: "cargo", name: "Карго", on: "bottom", over: 20, colors: ["khaki", "beige", "grey", "black", "white"], style: "street" },
  { id: "shorts", name: "Шорты", on: "bottom", over: 20, colors: ["blue", "beige", "red", "black", "white"], style: "street", season: "summer" },
  { id: "trousers", name: "Классические брюки", on: "bottom", over: 20, colors: ["grey", "navy", "brown", "black", "white"], style: "smart", tint: { grey: "#6d717b", brown: "#6b4a38" } },
  { id: "skirt", name: "Юбка в складку", on: "bottom", over: 20, colors: ["pink", "red", "violet", "black", "white"] },
  { id: "overalls", name: "Полукомбинезон", on: "bottom", over: 35, colors: ["blue", "yellow", "green", "black", "white"], style: "street", tint: { blue: "#3a5896" }, with: ["", "tee", "sweatshirt", "shirt"] },
  { id: "tee", name: "Футболка", on: "top", over: 30, colors: ["violet", "yellow", "pink", "black", "white"], style: "street" },
  { id: "hoodie", name: "Худи", on: "top", over: 30, colors: ["violet", "red", "sky", "black", "white"], style: "street", hood: true },
  { id: "sweatshirt", name: "Свитшот", on: "top", over: 30, colors: ["grey", "green", "beige", "black", "white"], style: "street" },
  { id: "shirt", name: "Рубашка в клетку", on: "top", over: 30, colors: ["red", "blue", "green", "black", "white"] },
  { id: "bomber", name: "Бомбер", on: "top", over: 30, colors: ["khaki", "blue", "red", "black", "white"], style: "street" },
  { id: "denim-jacket", name: "Джинсовая куртка", on: "top", over: 30, colors: ["blue", "sky", "grey", "black", "white"], style: "street", tint: { blue: "#3a5896", sky: "#86acd8", grey: "#7c818c" } },
  { id: "deer-sweater", name: "Новогодний свитер", on: "top", over: 30, colors: ["red", "green", "blue", "black", "white"], rare: 0.5, second: { "": "#ececf0", white: "#c8323a" }, season: "winter" },
  { id: "jersey", name: "Баскетбольная майка", on: "top", over: 30, colors: ["violet", "orange", "blue", "black", "white"], style: "street", second: { "": "#ececf0", white: "#5b3fb0" }, season: "summer" },
  { id: "tuxedo", name: "Смокинг", on: "top", over: 30, also: ["bottom"], colors: ["black", "white", "burgundy", "navy", "violet"], style: "smart" },
  { id: "necklace", name: "Тонкая цепочка", on: "necklace", over: 40, colors: ["gold", "silver", "rose", "black", "white"], tint: { black: "#4a4c56", white: "#ffffff*1.15" } },
  { id: "chain", name: "Цепь PA", on: "necklace", over: 40, colors: ["gold", "silver", "violet", "black", "white"], style: "street", tint: { black: "#4a4c56", white: "#ffffff*1.15" } },
  { id: "heart", name: "Кулон-сердце", on: "necklace", over: 40, colors: ["red", "gold", "pink", "black", "white"] },
  { id: "pearls", name: "Жемчуг", on: "necklace", over: 40, colors: ["cream", "pink", "sky", "black", "white"], style: "smart" },
  { id: "scarf", name: "Шарф", on: "tie", over: 50, colors: ["red", "green", "violet", "black", "white"], season: "winter" },
  { id: "tie", name: "Галстук", on: "tie", over: 50, colors: ["red", "blue", "burgundy", "black", "white"], style: "smart", with: ["shirt"] },
  { id: "bag", name: "Сумка через плечо", on: "bag", over: 60, colors: ["brown", "beige", "green", "black", "white"] },
  { id: "backpack", name: "Рюкзак", on: "back", over: 62, colors: ["violet", "yellow", "blue", "black", "white"], style: "street", seen: "back-left" },
  { id: "wings", name: "Крылья", on: "back", over: 62, colors: ["gold", "sky", "pink", "black", "white"], rare: 0.35, seen: "back" },
  { id: "gloves", name: "Перчатки", on: "hands", over: 66, colors: ["red", "blue", "brown", "black", "white"], season: "winter" },
  { id: "watch", name: "Умные часы", on: "wrists", over: 70, colors: ["silver", "pink", "blue", "black", "white"], seen: "front-left" },
  { id: "bracelets", name: "Браслеты", on: "bracelets", over: 72, colors: ["gold", "silver", "violet", "black", "white"], tint: { black: "#4a4c56", white: "#ffffff*1.15" }, seen: "front-right" },
  { id: "glasses", name: "Круглые очки", on: "eyes", over: 80, colors: ["gold", "red", "blue", "black", "white"], tint: { black: "#4a4c56", white: "#ffffff*1.15" } },
  { id: "sunglasses", name: "Солнцезащитные очки", on: "eyes", over: 80, colors: ["gold", "red", "violet", "black", "white"], tint: { black: "#4a4c56" }, style: "street", season: "summer" },
  { id: "cap", name: "Кепка", on: "head", over: 90, colors: ["red", "blue", "violet", "black", "white"], style: "street" },
  { id: "beanie", name: "Шапка с помпоном", on: "head", over: 90, colors: ["red", "yellow", "sky", "black", "white"], style: "street", season: "winter" },
  { id: "panama", name: "Панама", on: "head", over: 90, colors: ["beige", "khaki", "pink", "black", "white"], style: "street", season: "summer" },
  { id: "beret", name: "Берет", on: "head", over: 90, colors: ["red", "burgundy", "blue", "black", "white"] },
  { id: "graduate", name: "Шапочка выпускника", on: "head", over: 90, colors: ["violet", "blue", "burgundy", "black", "white"], rare: 0.4 },
  { id: "santa", name: "Колпак Санты", on: "head", over: 90, colors: ["red", "green", "blue", "black", "white"], rare: 0.5, season: "winter" },
  { id: "cat-ears", name: "Кошачьи ушки", on: "head", over: 90, colors: ["pink", "violet", "grey", "black", "white"], style: "street", rare: 0.5 },
  { id: "bangs", name: "Причёска с чёлкой", on: "head", over: 90, colors: ["chestnut", "blond", "pink", "black", "white"], hair: true },
  { id: "curls", name: "Кудри", on: "head", over: 90, colors: ["chestnut", "ginger", "violet", "black", "white"], hair: true },
  { id: "hoops", name: "Серьги-кольца", on: "earrings", over: 95, not: ["ears"], colors: ["gold", "silver", "rose", "black", "white"], tint: { black: "#4a4c56", white: "#ffffff*1.15" } },
  { id: "headphones", name: "Наушники", on: "ears", over: 100, colors: ["black", "white", "burgundy", "navy", "violet"] },
  { id: "crown", name: "Корона", on: "above", over: 110, not: ["head"], colors: ["gold", "silver", "rose", "black", "white"], rare: 0.4, tint: { black: "#4a4c56", white: "#ffffff*1.15" } },
  { id: "halo", name: "Нимб", on: "above", over: 110, colors: ["gold", "sky", "pink", "black", "white"], rare: 0.4 },
  { id: "star", name: "Звезда на антенне", on: "above", over: 110, colors: ["gold", "red", "sky", "black", "white"], rare: 0.6 },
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
  rose: ["розовое золото", "#f2a893"],
  yellow: ["жёлтый", "#f3c02c"],
  pink: ["розовый", "#f07fb0"],
  green: ["зелёный", "#2f8f57"],
  orange: ["оранжевый", "#ee7a26"],
  beige: ["бежевый", "#d9c09a"],
  khaki: ["хаки", "#767a4e"],
  brown: ["коричневый", "#7d5136"],
  cream: ["кремовый", "#f3e8d2"],
  chestnut: ["каштановый", "#6e4229"],
  blond: ["блонд", "#e8c47c"],
  ginger: ["рыжий", "#c4622a"],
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
export const ON_HEAD = ["eyes", "head", "earrings"];

const BY_ID = new Map(WEAR.map(t => [t.id, t]));
/** "hoodie:red" -> its thing and its colour. @param {string} w */
export function partsOf(w) {
  const [id, c] = String(w).split(":"),
    t = BY_ID.get(id);
  return t ? { t, id, color: t.colors.includes(c) ? c : t.colors[0] } : null;
}
/** The shade a thing's colour has. @param {Thing} t @param {string} color */
export const shadeOf = (t, color) => t.tint?.[color] || COLORS[color][1];
/** The shade of its second paint with that colour. @param {Thing} t @param {string} color */
export const secondOf = (t, color) => t.second?.[color] || t.second?.[""] || "#ececf0";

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

/** @type {[string, string[]][]} */
// prettier-ignore
const WHOLE = [
  ["Без вещей", []],
  ["Каждый день", ["sneakers:white", "jeans:blue", "hoodie:violet"]],
  ["Picsart Academy", ["keds:white", "jeans:black", "tee:violet", "backpack:violet"]],
  ["Рэпер", ["lights:black", "cargo:black", "bomber:black", "chain:gold", "sunglasses:gold", "cap:red"]],
  ["Программист", ["bunnies:grey", "jeans:grey", "sweatshirt:grey", "glasses:black", "headphones:white"]],
  ["Вечерний", ["shoes:black", "tuxedo:black"]],
  ["Профессор", ["shoes:brown", "trousers:brown", "shirt:blue", "tie:burgundy", "glasses:gold"]],
  ["Выпускник", ["shoes:black", "trousers:navy", "shirt:white", "tie:blue", "graduate:blue"]],
  ["Баскетболист", ["sneakers:red", "shorts:red", "jersey:orange", "headphones:black"]],
  ["Ковбой", ["cowboy-boots:brown", "jeans:blue", "shirt:red", "bag:brown", "panama:beige"]],
  ["Новый год", ["winter-boots:brown", "jeans:blue", "deer-sweater:red", "scarf:green", "santa:red"]],
  ["Зимняя прогулка", ["winter-boots:beige", "cargo:khaki", "denim-jacket:blue", "scarf:red", "gloves:red", "beanie:yellow"]],
  ["Дождливый день", ["rain-boots:yellow", "overalls:blue", "sweatshirt:beige"]],
  ["Каникулы", ["sandals:brown", "shorts:beige", "tee:yellow", "sunglasses:red", "panama:pink"]],
  ["На роликах", ["rollers:pink", "skirt:pink", "tee:white", "cat-ears:pink", "bracelets:silver"]],
  ["Рокер", ["keds:black", "jeans:black", "tee:black", "necklace:silver", "bangs:black", "hoops:silver"]],
  ["Диско", ["lights:pink", "trousers:white", "shirt:black", "sunglasses:violet", "curls:chestnut", "heart:gold"]],
  ["Художник", ["shoes:burgundy", "cargo:beige", "sweatshirt:black", "bag:beige", "beret:red"]],
  ["Ангел", ["sandals:white", "wings:white", "halo:gold", "pearls:cream"]],
  ["Король", ["shoes:black", "tuxedo:burgundy", "pearls:cream", "crown:gold"]],
  ["Звезда", ["lights:white", "tuxedo:violet", "star:gold", "watch:silver"]],
];
/** Whole looks, for the wardrobe's first tab. */
export const LOOKS = WHOLE.map(([name, list]) => /** @type {[string, string[]]} */ ([name, asWorn(list)]));

// ---------- what people on the map have on ----------
// Everyone their own look, dealt by their seat's id: the same at every visit. One to four things of one style and one
// season which can be worn together, their colours quiet but for one, which others of them may repeat.
// A floor's people are dealt from a part of the things only, the same at every visit too (POOL: so many of a place): each
// thing's pictures are some 250 KB, and a phone loads those of the floor it shows.
const CHANCE = { top: 0.82, bottom: 0.68, feet: 0.6, eyes: 0.2, head: 0.34, ears: 0.16, necklace: 0.14, back: 0.12 },
  RARE = 0.07, // (a place not named above)
  MOST = 4,
  POOL = { top: 4, bottom: 3, feet: 3, head: 2, eyes: 1, ears: 1, necklace: 1 },
  ODD = 2, // (of the places not named there: so many things in all)
  NEVER = [
    ["necklace", "tie"],
    ["back", "bag"],
    ["hands", "wrists"],
    ["hands", "bracelets"],
    ["head", "above"],
  ], // (one hides the other)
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
const one = (a, roll) => a[Math.floor(roll() * a.length)];
/** One of the things, the rare ones seldom. @param {Thing[]} a @param {() => number} roll */
function thingOf(a, roll) {
  let k = roll() * a.reduce((n, t) => n + (t.rare ?? 1), 0);
  return a.find(t => (k -= t.rare ?? 1) < 0) || a[a.length - 1];
}
/** The things a floor's people are dealt from. @param {string | number} floor @returns {Thing[]} */
export function poolOf(floor) {
  const roll = dice(`floor ${floor}`),
    pool = [];
  const take = (from, n) => {
    for (let left = from.filter(t => !pool.includes(t)); n > 0 && left.length; n--) {
      const t = thingOf(left, roll);
      pool.push(t);
      left = left.filter(x => x !== t);
    }
  };
  // (the smart ones' suit, and what they have with it)
  for (const id of ["tuxedo", "shoes"]) pool.push(BY_ID.get(id));
  for (const [p, n] of Object.entries(POOL))
    take(
      WEAR.filter(t => t.on === p),
      n - pool.filter(t => t.on === p).length,
    );
  take(
    WEAR.filter(t => !(t.on in POOL) && (!t.with || t.with.some(id => !id || pool.some(x => x.id === id)))),
    ODD,
  );
  return pool;
}
/** @param {string} seed @param {Thing[]} [from] what it is dealt from @returns {string[]} */
export function lookOf(seed, from = WEAR) {
  const roll = dice(seed),
    style = roll() < 0.18 ? "smart" : "street",
    season = roll() < 0.5 ? "winter" : "summer",
    fits = from.filter(t => (!t.style || t.style === style) && (!t.season || t.season === season)),
    places = [...new Set(fits.map(t => t.on))].sort((a, b) => (CHANCE[b] ?? RARE) - (CHANCE[a] ?? RARE));
  roll();
  /** @type {string[]} */
  let worn = [];
  let loud = "";
  const suits = t => {
    const on = worn.map(w => /** @type {any} */ (partsOf(w)).t),
      top = on.find(x => x.on === "top")?.id || "";
    return (
      on.every(x => goTogether(x, t) && !NEVER.some(n => n.includes(x.on) && n.includes(t.on) && x.on !== t.on)) &&
      (!t.with || t.with.includes(top))
    );
  };
  const add = t => {
    if (!t) return;
    const calm = t.colors.filter(c => QUIET.includes(c)),
      rest = t.colors.filter(c => !QUIET.includes(c) && !METAL.includes(c)),
      metal = METAL.includes(t.colors[0]);
    let c;
    // (a black suit, blue jeans, a gold chain, brown hair: what a thing is mostly seen in)
    if (roll() < (t.hair ? 0.6 : 0.4) && (metal || t.hair || calm.includes(t.colors[0]))) c = t.colors[0];
    else if (!loud && rest.length && (roll() < 0.75 || !calm.length)) c = loud = one(rest, roll);
    else
      c =
        t.colors.includes(loud) && roll() < 0.35
          ? loud
          : one(metal ? [...t.colors.filter(k => METAL.includes(k)), ...calm] : calm.length ? calm : t.colors, roll);
    worn = putOn(worn, `${t.id}:${c}`);
  };
  // (the smart one always has its suit, or its trousers)
  if (style === "smart")
    add(
      one(
        fits.filter(t => t.style === "smart" && (t.on === "top" || t.on === "bottom")),
        roll,
      ),
    );
  for (const p of places) {
    if (worn.length >= MOST) break;
    const here = fits.filter(t => t.on === p && suits(t));
    if (here.length && roll() < (CHANCE[p] ?? RARE)) add(thingOf(here, roll));
  }
  if (!worn.length)
    add(
      one(
        fits.filter(t => t.on === "top"),
        roll,
      ),
    );
  return worn;
}

// The page's address may dress everyone in the same: ?wear=hoodie:red,jeans:blue (?wear= : in nothing).
const ASKED = new URLSearchParams(location.search).get("wear"),
  SAME = ASKED === null ? null : asWorn(ASKED.split(","));
/** What each of a floor's `robots` has on, kept with them. */
export function dressAll(robots, floor) {
  const pool = poolOf(floor);
  for (const rb of robots) rb.wear = SAME || lookOf(`${floor}/${rb.id}`, pool);
}
