// What the white robots can wear: 53 things, each pictures of its own laid over the robot's (public/piecesV2/wear), each in
// five colours; and what everybody on the map has on. What someone wears is a list of "<thing>:<colour>" in the order of
// `over`: ["jeans:blue", "hoodie:red"]. Pure: the address (?wear=) is read by app/ and passed in (askedWear).
// A new thing is one line here and its sheets (robots/master3d/tools: wardrobe.py makes its form by its id, layers.py
// renders it, things_to_site.py packs it).
import { tr } from "./lang";
import { isHerName } from "./names";

/** where a thing is worn: one thing to a place */
export type WearPlace =
  | "feet" | "bottom" | "top" | "necklace" | "tie" | "bag" | "back" | "hands" | "wrists" | "bracelets"
  | "eyes" | "head" | "earrings" | "ears" | "above";
export type ColorId =
  | "black" | "white" | "violet" | "red" | "sky" | "blue" | "grey" | "burgundy" | "navy" | "gold" | "silver" | "rose"
  | "yellow" | "pink" | "green" | "orange" | "beige" | "khaki" | "brown" | "cream" | "chestnut" | "blond" | "ginger";

export interface Thing {
  readonly id: string;
  readonly name: string;
  readonly on: WearPlace;
  /** its turn over the others, the greater the higher; what is much nearer to the eye is seen over it all the same */
  readonly over: number;
  /** black, white and three more; the first is the one it is first put on in */
  readonly colors: readonly ColorId[];
  /** other places it takes: a tuxedo the trousers' too */
  readonly also?: readonly WearPlace[];
  /** places it is not worn with: a crown and a hat */
  readonly not?: readonly WearPlace[];
  /** nobody is dealt both styles at once; without: goes with any */
  readonly style?: "street" | "smart";
  /** nobody is dealt both at once */
  readonly season?: "winter" | "summer";
  /** the side it is shown from in the wardrobe; without: from the front */
  readonly seen?: "front-left" | "front-right" | "back" | "back-left";
  /** a top with a hood: a chain goes in under it */
  readonly hood?: boolean;
  /** headphones sink into it, not go in under it */
  readonly hair?: boolean;
  /** who has it on stands higher by so many of the picture's pixels (wheels) */
  readonly lift?: number;
  /** how much rarer than the others of its place it is dealt; 1: as they are */
  readonly rare?: number;
  /** its own shades of the colours; "*1.15": so much lighter still, for white metal */
  readonly tint?: Readonly<Partial<Record<ColorId, string>>>;
  /** the shade of what is painted in another colour (a deer, a number, a lit sole), by its colour; "": with any other */
  readonly second?: Readonly<Partial<Record<ColorId | "", string>>>;
  /** the tops it is dealt with ("": with none on); in the wardrobe it goes with any */
  readonly with?: readonly string[];
}

// prettier-ignore
export const WEAR: readonly Thing[] = [
  { id: "sneakers", name: tr("Кроссовки"), on: "feet", over: 10, colors: ["red", "blue", "violet", "black", "white"], style: "street" },
  { id: "keds", name: tr("Кеды"), on: "feet", over: 10, colors: ["red", "blue", "green", "black", "white"], style: "street" },
  { id: "lights", name: tr("Кроссовки с подсветкой"), on: "feet", over: 10, colors: ["sky", "pink", "violet", "black", "white"], style: "street", second: { black: "#3fc4ff", white: "#3fc4ff", sky: "#3fb4ff", pink: "#ff5fa8", violet: "#9a62ff" } },
  { id: "rollers", name: tr("Ролики"), on: "feet", over: 10, colors: ["pink", "violet", "sky", "black", "white"], style: "street", lift: 20, rare: 0.4 },
  { id: "shoes", name: tr("Туфли"), on: "feet", over: 10, colors: ["brown", "burgundy", "grey", "black", "white"], style: "smart", tint: { grey: "#6d717b" } },
  { id: "winter-boots", name: tr("Зимние ботинки"), on: "feet", over: 10, colors: ["brown", "beige", "burgundy", "black", "white"], season: "winter" },
  { id: "rain-boots", name: tr("Резиновые сапоги"), on: "feet", over: 10, colors: ["yellow", "green", "red", "black", "white"], style: "street", rare: 0.5 },
  { id: "cowboy-boots", name: tr("Ковбойские сапоги"), on: "feet", over: 10, colors: ["brown", "beige", "burgundy", "black", "white"], style: "street", rare: 0.5 },
  { id: "sandals", name: tr("Сандалии"), on: "feet", over: 10, colors: ["brown", "blue", "beige", "black", "white"], style: "street", rare: 0.6, season: "summer" },
  { id: "bunnies", name: tr("Тапочки-зайцы"), on: "feet", over: 10, colors: ["pink", "grey", "sky", "black", "white"], style: "street", rare: 0.4 },
  { id: "jeans", name: tr("Джинсы"), on: "bottom", over: 20, colors: ["blue", "sky", "grey", "black", "white"], style: "street", tint: { blue: "#3a5896", sky: "#86acd8", grey: "#7c818c" } },
  { id: "cargo", name: tr("Карго"), on: "bottom", over: 20, colors: ["khaki", "beige", "grey", "black", "white"], style: "street" },
  { id: "shorts", name: tr("Шорты"), on: "bottom", over: 20, colors: ["blue", "beige", "red", "black", "white"], style: "street", season: "summer" },
  { id: "trousers", name: tr("Классические брюки"), on: "bottom", over: 20, colors: ["grey", "navy", "brown", "black", "white"], style: "smart", tint: { grey: "#6d717b", brown: "#6b4a38" } },
  { id: "skirt", name: tr("Юбка в складку"), on: "bottom", over: 20, colors: ["pink", "red", "violet", "black", "white"] },
  { id: "overalls", name: tr("Полукомбинезон"), on: "bottom", over: 35, colors: ["blue", "yellow", "green", "black", "white"], style: "street", tint: { blue: "#3a5896" }, with: ["", "tee", "sweatshirt", "shirt"] },
  { id: "tee", name: tr("Футболка"), on: "top", over: 30, colors: ["violet", "yellow", "pink", "black", "white"], style: "street" },
  { id: "hoodie", name: tr("Худи"), on: "top", over: 30, colors: ["violet", "red", "sky", "black", "white"], style: "street", hood: true },
  { id: "sweatshirt", name: tr("Свитшот"), on: "top", over: 30, colors: ["grey", "green", "beige", "black", "white"], style: "street" },
  { id: "shirt", name: tr("Рубашка в клетку"), on: "top", over: 30, colors: ["red", "blue", "green", "black", "white"] },
  { id: "bomber", name: tr("Бомбер"), on: "top", over: 30, colors: ["khaki", "blue", "red", "black", "white"], style: "street" },
  { id: "denim-jacket", name: tr("Джинсовая куртка"), on: "top", over: 30, colors: ["blue", "sky", "grey", "black", "white"], style: "street", tint: { blue: "#3a5896", sky: "#86acd8", grey: "#7c818c" } },
  { id: "deer-sweater", name: tr("Новогодний свитер"), on: "top", over: 30, colors: ["red", "green", "blue", "black", "white"], rare: 0.5, second: { "": "#ececf0", white: "#c8323a" }, season: "winter" },
  { id: "jersey", name: tr("Баскетбольная майка"), on: "top", over: 30, colors: ["violet", "orange", "blue", "black", "white"], style: "street", second: { "": "#ececf0", white: "#5b3fb0" }, season: "summer" },
  { id: "tuxedo", name: tr("Смокинг"), on: "top", over: 30, also: ["bottom"], colors: ["black", "white", "burgundy", "navy", "violet"], style: "smart" },
  { id: "necklace", name: tr("Тонкая цепочка"), on: "necklace", over: 40, colors: ["gold", "silver", "rose", "black", "white"], tint: { black: "#4a4c56", white: "#ffffff*1.15" } },
  { id: "chain", name: tr("Цепь PA"), on: "necklace", over: 40, colors: ["gold", "silver", "violet", "black", "white"], style: "street", tint: { black: "#4a4c56", white: "#ffffff*1.15" } },
  { id: "heart", name: tr("Кулон-сердце"), on: "necklace", over: 40, colors: ["red", "gold", "pink", "black", "white"] },
  { id: "pearls", name: tr("Жемчуг"), on: "necklace", over: 40, colors: ["cream", "pink", "sky", "black", "white"], style: "smart" },
  { id: "scarf", name: tr("Шарф"), on: "tie", over: 50, colors: ["red", "green", "violet", "black", "white"], season: "winter" },
  { id: "tie", name: tr("Галстук"), on: "tie", over: 50, colors: ["red", "blue", "burgundy", "black", "white"], style: "smart", with: ["shirt"] },
  { id: "bag", name: tr("Сумка через плечо"), on: "bag", over: 60, colors: ["brown", "beige", "green", "black", "white"] },
  { id: "backpack", name: tr("Рюкзак"), on: "back", over: 62, colors: ["violet", "yellow", "blue", "black", "white"], style: "street", seen: "back-left" },
  { id: "wings", name: tr("Крылья"), on: "back", over: 62, colors: ["gold", "sky", "pink", "black", "white"], rare: 0.35, seen: "back" },
  { id: "gloves", name: tr("Перчатки"), on: "hands", over: 66, colors: ["red", "blue", "brown", "black", "white"], season: "winter" },
  { id: "watch", name: tr("Умные часы"), on: "wrists", over: 70, colors: ["silver", "pink", "blue", "black", "white"], seen: "front-left" },
  { id: "bracelets", name: tr("Браслеты"), on: "bracelets", over: 72, colors: ["gold", "silver", "violet", "black", "white"], tint: { black: "#4a4c56", white: "#ffffff*1.15" }, seen: "front-right" },
  { id: "glasses", name: tr("Круглые очки"), on: "eyes", over: 80, colors: ["gold", "red", "blue", "black", "white"], tint: { black: "#4a4c56", white: "#ffffff*1.15" } },
  { id: "sunglasses", name: tr("Солнцезащитные очки"), on: "eyes", over: 80, colors: ["gold", "red", "violet", "black", "white"], tint: { black: "#4a4c56" }, style: "street", season: "summer" },
  { id: "cap", name: tr("Кепка"), on: "head", over: 90, colors: ["red", "blue", "violet", "black", "white"], style: "street" },
  { id: "beanie", name: tr("Шапка с помпоном"), on: "head", over: 90, colors: ["red", "yellow", "sky", "black", "white"], style: "street", season: "winter" },
  { id: "panama", name: tr("Панама"), on: "head", over: 90, colors: ["beige", "khaki", "pink", "black", "white"], style: "street", season: "summer" },
  { id: "beret", name: tr("Берет"), on: "head", over: 90, colors: ["red", "burgundy", "blue", "black", "white"] },
  { id: "graduate", name: tr("Шапочка выпускника"), on: "head", over: 90, colors: ["violet", "blue", "burgundy", "black", "white"], rare: 0.4 },
  { id: "santa", name: tr("Колпак Санты"), on: "head", over: 90, colors: ["red", "green", "blue", "black", "white"], rare: 0.5, season: "winter" },
  { id: "cat-ears", name: tr("Кошачьи ушки"), on: "head", over: 90, colors: ["pink", "violet", "grey", "black", "white"], style: "street", rare: 0.5 },
  { id: "bangs", name: tr("Причёска с чёлкой"), on: "head", over: 90, colors: ["chestnut", "blond", "pink", "black", "white"], hair: true },
  { id: "curls", name: tr("Кудри"), on: "head", over: 90, colors: ["chestnut", "ginger", "violet", "black", "white"], hair: true },
  { id: "hoops", name: tr("Серьги-кольца"), on: "earrings", over: 95, not: ["ears"], colors: ["gold", "silver", "rose", "black", "white"], tint: { black: "#4a4c56", white: "#ffffff*1.15" } },
  { id: "headphones", name: tr("Наушники"), on: "ears", over: 100, colors: ["black", "white", "burgundy", "navy", "violet"] },
  { id: "crown", name: tr("Корона"), on: "above", over: 110, not: ["head"], colors: ["gold", "silver", "rose", "black", "white"], rare: 0.4, tint: { black: "#4a4c56", white: "#ffffff*1.15" } },
  { id: "halo", name: tr("Нимб"), on: "above", over: 110, colors: ["gold", "sky", "pink", "black", "white"], rare: 0.4 },
  { id: "star", name: tr("Звезда на антенне"), on: "above", over: 110, colors: ["gold", "red", "sky", "black", "white"], rare: 0.6 },
];

/** Things of one account's only; on anybody else an admin puts them. The service holds to it: backend/lib/office/characters.ts. */
const RESERVED: readonly string[] = ["wings", "halo"],
  RESERVED_FOR = "rafayel zakharyan";
/** Is it there for them in the wardrobe: by the account's name, and by what their person has on already. */
export const isOffered = (id: string, account: string, has: readonly string[]): boolean =>
  !RESERVED.includes(id) || account.toLowerCase() === RESERVED_FOR || has.some((w) => w.split(":")[0] === id);

/** The colours by name: what it is called (of a thing: «Худи, красный»), and its shade. */
export const COLORS: Readonly<Record<ColorId, readonly [name: string, shade: string]>> = {
  black: [tr("чёрный"), "#2a2a30"],
  white: [tr("белый"), "#e2e2e7"],
  violet: [tr("фиолетовый"), "#7048c8"],
  red: [tr("красный"), "#d62d34"],
  sky: [tr("голубой"), "#63aee6"],
  blue: [tr("синий"), "#2f5cc4"],
  grey: [tr("серый"), "#8b8f99"],
  burgundy: [tr("бордовый"), "#801a32"],
  navy: [tr("тёмно-синий"), "#25315f"],
  gold: [tr("золото"), "#ffc45a"],
  silver: [tr("серебро"), "#cdcfd6"],
  rose: [tr("розовое золото"), "#f2a893"],
  yellow: [tr("жёлтый"), "#f3c02c"],
  pink: [tr("розовый"), "#f07fb0"],
  green: [tr("зелёный"), "#2f8f57"],
  orange: [tr("оранжевый"), "#ee7a26"],
  beige: [tr("бежевый"), "#d9c09a"],
  khaki: [tr("хаки"), "#767a4e"],
  brown: [tr("коричневый"), "#7d5136"],
  cream: [tr("кремовый"), "#f3e8d2"],
  chestnut: [tr("каштановый"), "#6e4229"],
  blond: [tr("блонд"), "#e8c47c"],
  ginger: [tr("рыжий"), "#c4622a"],
};
/** The wardrobe's shelves: a tab, its name, the places on it with their headings ("": none). */
// prettier-ignore
export const SHELVES: readonly (readonly [id: string, name: string, places: readonly (readonly [place: WearPlace, heading: string])[]])[] = [
  ["clothes", tr("Одежда"), [["top", tr("Верх")], ["bottom", tr("Низ")], ["feet", tr("Обувь")]]],
  ["extras", tr("Аксессуары"), [["eyes", ""], ["ears", ""], ["back", ""], ["bag", ""], ["tie", ""], ["wrists", ""], ["hands", ""]]],
  ["head", tr("Голова"), [["head", ""]]],
  ["jewels", tr("Украшения"), [["necklace", ""], ["earrings", ""], ["bracelets", ""], ["above", ""]]],
];
/** Things on the head lie over one another by their turn alone, whatever is nearer (but the headphones). */
export const ON_HEAD: readonly WearPlace[] = ["eyes", "head", "earrings"];

const INDEX: ReadonlyMap<string, number> = new Map(WEAR.map((t, k) => [t.id, k]));
/** A thing's number in WEAR, which is its row in the scene's textures; -1: no such thing. */
export const wearIndex = (id: string): number => INDEX.get(id) ?? -1;
/** A colour's number among the thing's five; one it has not: the first, as when it is put on. */
export const colorIndex = (t: Thing, color: string): number => Math.max(0, (t.colors as readonly string[]).indexOf(color));

/** A thing with the colour it is worn in. */
export interface Worn {
  readonly t: Thing;
  readonly id: string;
  readonly color: ColorId;
}
/** "hoodie:red" -> its thing and its colour (an unknown one: its first); null: no such thing. */
export function partsOf(w: string): Worn | null {
  const [id, c = ""] = w.split(":"),
    t = WEAR[wearIndex(id)];
  return t ? { t, id, color: t.colors[colorIndex(t, c)] } : null;
}
/** The shade a thing's colour has: "#rrggbb", or "#rrggbb*1.15". */
export const shadeOf = (t: Thing, color: ColorId): string => t.tint?.[color] || COLORS[color][1];
/** The shade of its second paint with that colour. */
export const secondOf = (t: Thing, color: ColorId): string => t.second?.[color] || t.second?.[""] || "#ececf0";
/** A shade as light: linear r, g, b, 1 for white; over 1 for "*1.15". Single precision: so were the old page's tables. */
export function linearOf(shade: string): [r: number, g: number, b: number] {
  const [hex, more = "1"] = shade.split("*"),
    one = (k: number): number => {
      const v = parseInt(hex.slice(k, k + 2), 16) / 255;
      return Math.fround(v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * Number(more);
    };
  return [one(1), one(3), one(5)];
}

const takes = (t: Thing): readonly WearPlace[] => (t.also ? [t.on, ...t.also] : [t.on]);
/** Can the two be on at once? */
export const goTogether = (a: Thing, b: Thing): boolean =>
  !takes(a).some((p) => takes(b).includes(p) || b.not?.includes(p)) && !takes(b).some((p) => a.not?.includes(p));

/** What is on with `w` put on too, as a new list: what cannot be worn with it comes off. */
export function putOn(worn: readonly string[], w: string): string[] {
  const p = partsOf(w);
  if (!p) return [...worn];
  const rest = worn.map(partsOf).filter((q) => q !== null && goTogether(q.t, p.t)) as Worn[];
  return [...rest, p].sort((a, b) => a.t.over - b.t.over).map((q) => `${q.id}:${q.color}`);
}
/** A list from anywhere (the page's address, what the browser kept), as it can be worn: of two that do not go together the later. */
export const asWorn = (list: readonly string[]): string[] => list.reduce<string[]>(putOn, []);
/**
 * What ?wear= dresses everybody in, by the value the address gives. Not there (null): the teachers in their own looks.
 * There and empty: [], in nothing: test the answer for null, never for its length.
 */
export const askedWear = (value: string | null): string[] | null => (value === null ? null : asWorn(value.split(",")));

// prettier-ignore
const WHOLE: readonly (readonly [string, readonly string[]])[] = [
  [tr("Без вещей"), []],
  [tr("Каждый день"), ["sneakers:white", "jeans:blue", "hoodie:violet"]],
  ["Picsart Academy", ["keds:white", "jeans:black", "tee:violet", "backpack:violet"]],
  [tr("Рэпер"), ["lights:black", "cargo:black", "bomber:black", "chain:gold", "sunglasses:gold", "cap:red"]],
  [tr("Программист"), ["bunnies:grey", "jeans:grey", "sweatshirt:grey", "glasses:black", "headphones:white"]],
  [tr("Вечерний"), ["shoes:black", "tuxedo:black"]],
  [tr("Профессор"), ["shoes:brown", "trousers:brown", "shirt:blue", "tie:burgundy", "glasses:gold"]],
  [tr("Выпускник"), ["shoes:black", "trousers:navy", "shirt:white", "tie:blue", "graduate:blue"]],
  [tr("Баскетболист"), ["sneakers:red", "shorts:red", "jersey:orange", "headphones:black"]],
  [tr("Ковбой"), ["cowboy-boots:brown", "jeans:blue", "shirt:red", "bag:brown", "panama:beige"]],
  [tr("Новый год"), ["winter-boots:brown", "jeans:blue", "deer-sweater:red", "scarf:green", "santa:red"]],
  [tr("Зимняя прогулка"), ["winter-boots:beige", "cargo:khaki", "denim-jacket:blue", "scarf:red", "gloves:red", "beanie:yellow"]],
  [tr("Дождливый день"), ["rain-boots:yellow", "overalls:blue", "sweatshirt:beige"]],
  [tr("Каникулы"), ["sandals:brown", "shorts:beige", "tee:yellow", "sunglasses:red", "panama:pink"]],
  [tr("На роликах"), ["rollers:pink", "skirt:pink", "tee:white", "cat-ears:pink", "bracelets:silver"]],
  [tr("Рокер"), ["keds:black", "jeans:black", "tee:black", "necklace:silver", "bangs:black", "hoops:silver"]],
  [tr("Диско"), ["lights:pink", "trousers:white", "shirt:black", "sunglasses:violet", "curls:chestnut", "heart:gold"]],
  [tr("Художник"), ["shoes:burgundy", "cargo:beige", "sweatshirt:black", "bag:beige", "beret:red"]],
  [tr("Ангел"), ["sandals:white", "wings:white", "halo:gold", "pearls:cream"]],
  [tr("Король"), ["shoes:black", "tuxedo:burgundy", "pearls:cream", "crown:gold"]],
  [tr("Звезда"), ["lights:white", "tuxedo:violet", "star:gold", "watch:silver"]],
];
/** Whole looks, for the wardrobe's first tab. */
export const LOOKS: readonly (readonly [name: string, wear: readonly string[]])[] = WHOLE.map(([name, list]) => [name, asWorn(list)]);

// ---------- what people on the map have on ----------
// The teachers only: everybody else is the bare white robot (teacherLook, at the end). A look is dealt by the seat's id:
// the same at every visit, so the order of the rolls below is data. One to four things of one style and one season which can be worn together, their colours quiet but for one, which others of
// them may repeat. A floor's people are dealt from a part of the things only (POOL: so many of a place): each thing's
// pictures are some 250 KB, and a phone loads those of the floor it shows.
type ByPlace = Readonly<Partial<Record<WearPlace, number>>>;
const CHANCE: ByPlace = { top: 0.82, bottom: 0.68, feet: 0.6, eyes: 0.2, head: 0.34, ears: 0.16, necklace: 0.14, back: 0.12 },
  /** (a place not named above) */
  RARE = 0.07,
  MOST = 4,
  POOL: ByPlace = { top: 4, bottom: 3, feet: 3, head: 2, eyes: 1, ears: 1, necklace: 1 },
  /** (of the places not named there: so many things in all) */
  ODD = 2,
  /** one hides the other */
  NEVER: readonly (readonly WearPlace[])[] = [["necklace", "tie"], ["back", "bag"], ["hands", "wrists"], ["hands", "bracelets"], ["head", "above"]],
  QUIET: readonly ColorId[] = ["black", "white", "grey", "navy", "blue"],
  METAL: readonly ColorId[] = ["gold", "silver"];
type Roll = () => number;
function dice(seed: string): Roll {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909);
    h = (h + 0x6d2b79f5) | 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
}
const one = <T>(a: readonly T[], roll: Roll): T => a[Math.floor(roll() * a.length)];
const chanceOf = (p: WearPlace): number => CHANCE[p] ?? RARE;
/** One of the things, the rare ones seldom. */
function thingOf(a: readonly Thing[], roll: Roll): Thing {
  let k = roll() * a.reduce((n, t) => n + (t.rare ?? 1), 0);
  return a.find((t) => (k -= t.rare ?? 1) < 0) ?? a[a.length - 1];
}
/** The things a floor's people are dealt from. */
export function poolOf(floor: number): Thing[] {
  const roll = dice(`floor ${floor}`),
    // (the smart ones' suit, and what they have with it)
    pool = ["tuxedo", "shoes"].map((id) => WEAR[wearIndex(id)]);
  const take = (from: readonly Thing[], n: number): void => {
    for (let left = from.filter((t) => !pool.includes(t)); n > 0 && left.length; n--) {
      const t = thingOf(left, roll);
      pool.push(t);
      left = left.filter((x) => x !== t);
    }
  };
  for (const [p, n] of Object.entries(POOL)) take(WEAR.filter((t) => t.on === p), n - pool.filter((t) => t.on === p).length);
  take(
    WEAR.filter((t) => !(t.on in POOL) && (!t.with || t.with.some((id) => !id || pool.some((x) => x.id === id)))),
    ODD,
  );
  return pool;
}
/** Somebody's look by their seed, `${born}/${id}`; `from`: what it is dealt from, the pool of the floor they were born on. */
export function lookOf(seed: string, from: readonly Thing[] = WEAR): string[] {
  const roll = dice(seed),
    style = roll() < 0.18 ? "smart" : "street",
    season = roll() < 0.5 ? "winter" : "summer",
    fits = from.filter((t) => (!t.style || t.style === style) && (!t.season || t.season === season)),
    places = [...new Set(fits.map((t) => t.on))].sort((a, b) => chanceOf(b) - chanceOf(a));
  roll(); // (a roll of a rule long gone: without it everybody would change their clothes)
  let worn: string[] = [];
  let loud: ColorId | null = null;
  const suits = (t: Thing): boolean => {
    const on = worn.flatMap((w) => partsOf(w)?.t ?? []),
      top = on.find((x) => x.on === "top")?.id ?? "";
    return (
      on.every((x) => goTogether(x, t) && !NEVER.some((n) => n.includes(x.on) && n.includes(t.on) && x.on !== t.on)) &&
      (!t.with || t.with.includes(top))
    );
  };
  const add = (t: Thing | undefined): void => {
    if (!t) return;
    const calm = t.colors.filter((c) => QUIET.includes(c)),
      rest = t.colors.filter((c) => !QUIET.includes(c) && !METAL.includes(c)),
      metal = METAL.includes(t.colors[0]);
    let c: ColorId;
    // (a black suit, blue jeans, a gold chain, brown hair: what a thing is mostly seen in)
    if (roll() < (t.hair ? 0.6 : 0.4) && (metal || t.hair || calm.includes(t.colors[0]))) c = t.colors[0];
    else if (!loud && rest.length && (roll() < 0.75 || !calm.length)) c = loud = one(rest, roll);
    else if (loud && t.colors.includes(loud) && roll() < 0.35) c = loud;
    else if (metal) c = one([...t.colors.filter((k) => METAL.includes(k)), ...calm], roll);
    else c = one(calm.length ? calm : t.colors, roll);
    worn = putOn(worn, `${t.id}:${c}`);
  };
  // (the smart one always has its suit, or its trousers)
  if (style === "smart") add(one(fits.filter((t) => t.style === "smart" && (t.on === "top" || t.on === "bottom")), roll));
  for (const p of places) {
    if (worn.length >= MOST) break;
    const here = fits.filter((t) => t.on === p && suits(t));
    if (here.length && roll() < chanceOf(p)) add(thingOf(here, roll));
  }
  if (!worn.length) add(one(fits.filter((t) => t.on === "top"), roll));
  return worn;
}

// Of a woman's: dealt to those with a woman's name only. In the wardrobe everything is there for anyone.
const HERS: readonly string[] = ["skirt", "bunnies", "cat-ears", "bangs", "wings", "necklace", "heart", "pearls", "hoops", "bracelets"],
  HER_COLORS: readonly ColorId[] = ["pink", "rose"];
/** The same things without a woman's, and without the colours that are. */
const forAnyone = (from: readonly Thing[]): Thing[] =>
  from.filter((t) => !HERS.includes(t.id)).map((t) => ({ ...t, colors: t.colors.filter((c) => !HER_COLORS.includes(c)) }));

const dealt = new Map<string, readonly string[]>();
/**
 * What a teacher has on, by the floor and the id of their seat and the name they are shown by (a name not known for a
 * woman's: nothing of a woman's). The same list, not a like one, each time it is asked for.
 */
export function teacherLook(floor: number, id: string, name: string): readonly string[] {
  const hers = isHerName(name),
    key = `${floor}/${id}|${hers}`,
    known = dealt.get(key);
  if (known) return known;
  const from = hers ? poolOf(floor) : forAnyone(poolOf(floor)),
    hasTop = (look: readonly string[]): boolean => look.some((w) => partsOf(w)?.t.on === "top");
  let look = lookOf(`${floor}/${id}`, from);
  // (nobody teaches in trousers alone: dealt again until there is a top)
  for (let k = 1; k < 50 && !hasTop(look); k++) look = lookOf(`${floor}/${id}+${k}`, from);
  // (dealt as ever, then taken off: the others' looks stay as they were)
  look = look.filter((w) => isOffered(w.split(":")[0]!, name, []));
  dealt.set(key, look);
  return look;
}
