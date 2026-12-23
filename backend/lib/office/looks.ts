// What the teachers have on till they, or an admin, dress them otherwise: ready looks, a man's and a woman's by the first
// name (one not known for a woman's gets nothing of a woman's). Of a few things only, in many colours: each thing's
// pictures are some 250 KB, and a phone loads all that are on its map.
import { isHerName } from "../../../frontend/src/config/names.ts";
import { stamp } from "./input.ts";
import type { Queries } from "./queries.ts";
import { isTeacher } from "./teachers.ts";

const HIS = [
  "shoes:brown jeans:blue shirt:blue glasses:gold",
  "sneakers:white jeans:black hoodie:violet headphones:black",
  "shoes:black trousers:navy shirt:white tie:burgundy",
  "sneakers:black jeans:grey sweatshirt:green cap:black",
  "shoes:brown trousers:brown shirt:green glasses:black",
  "sneakers:blue jeans:sky hoodie:white headphones:navy",
  "shoes:black trousers:grey shirt:black tie:red",
  "sneakers:red jeans:blue sweatshirt:grey cap:red",
  "sneakers:white jeans:blue hoodie:black glasses:black",
  "shoes:burgundy trousers:black sweatshirt:beige glasses:gold",
  "sneakers:violet jeans:black sweatshirt:white headphones:violet",
  "shoes:brown jeans:black shirt:red",
  "sneakers:white trousers:navy sweatshirt:black cap:blue",
  "sneakers:black jeans:blue hoodie:red headphones:white",
  "shoes:black trousers:navy shirt:blue tie:blue glasses:black",
  "sneakers:blue jeans:grey hoodie:sky cap:white",
].map(look => look.split(" "));
const HERS = [
  "shoes:black skirt:black shirt:white pearls:cream curls:chestnut",
  "sneakers:white skirt:pink sweatshirt:white bangs:blond",
  "shoes:burgundy skirt:red sweatshirt:black pearls:white bangs:chestnut",
  "sneakers:violet skirt:violet hoodie:white curls:ginger",
  "shoes:white skirt:white shirt:blue glasses:gold curls:black",
  "shoes:brown trousers:grey sweatshirt:beige pearls:cream bangs:black",
  "sneakers:red skirt:black hoodie:red bangs:chestnut",
  "shoes:black jeans:blue shirt:red glasses:black curls:chestnut",
].map(look => look.split(" "));

/** The teachers never dressed yet by anybody, each in the look fewest of them have. Was there any? */
export async function dressTeachers(q: Queries): Promise<boolean> {
  const all = (await q.characters.all()).filter(isTeacher),
    // (taken off by themselves, it is changed since it was made: they wish to have nothing on)
    bare = all.filter(c => c.wear === "[]" && c.updated_at === c.created_at).sort((a, b) => (a.first < b.first ? -1 : 1)),
    worn = all.map(c => c.wear);
  for (const c of bare) {
    const looks = (isHerName(c.first) ? HERS : HIS).map(look => JSON.stringify(look)),
      times = looks.map(look => worn.filter(w => w === look).length),
      look = looks[times.indexOf(Math.min(...times))] ?? "[]";
    worn.push(look);
    await q.setCharacter.run(c.first, c.last, look, c.status, stamp(), c.id);
  }
  return bare.length > 0;
}
