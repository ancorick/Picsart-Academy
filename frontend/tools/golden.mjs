// The old site's numbers, kept as json for the tests of the new one, which then need no ../vanilla/frontend.
//   node tools/golden.mjs            writes src/office/golden/{plan,edits,poses}.json from the old modules (golden/old.mjs)
//   node tools/golden.mjs --against  writes nothing: what the new office/ and scene/people/pose.ts give that differs from
//                                    the files; exit code 1 when anything does
// Two runs write the same bytes. Tiles, rounded to 1e-6. The rest of the numbers have their own ways of being made:
// config/plan/golden.json and config/golden/wear.json (once, by hand), view/camera/golden.json (GOLDEN=write vitest run
// golden.test.ts), the models (golden/models-*.mjs --golden).
//
// plan.json   { "1": Floor, "2": Floor }: the floors as they stand with the standard furniture, a row a thing, in the old order:
//   rooms    [id, name, i0, j0, w, d, group, nested, walls, sub, [[side, at, half, to, open]...]]
//   objects  [piece, id, ci, cj, L, D, H, z, room, flip, wallLike, passable]     piece: null, a blocker of a model
//            H: null, not said
//   seats    [id, room, i, j, flip, back, teacher, standing, stay, patrol, label, color]
//   spots    [kind, room, i, j, flip, back, teacher, sofa]        benches [i0, j0, i1, j1, flip, back]
//   laptops  [i, j, user i, user j], sorted                        bySofa  [i, j, face i, face j] | null
//   walls    [x0, y0, x1, y1, z0, z1, n, n2, tall, raise]   of plaster, as few boxes as can be; raise: null, a side, "always"; sorted
//   marks    [name, i, j, h]     heights [i, j, h]     centre [i, j]
// edits.json  one change of the furniture each, in metres, and what it does to the rows above:
//   { floor, drop: id | move: [id, dx, dy] | add: item, places: { gone, come }, laptops, objects: their numbers, walls: { gone, come } }
// poses.json  one person's row of pictures: [pose, way, gone, turn, ms, name], each asked after the one before
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const NEW = resolve(import.meta.dirname, ".."),
  DIR = join(NEW, "src/office/golden"),
  PLASTER = "#e9edf3",
  M = 1.6,
  EVERY = 16; // chairs: one in so many is moved, and taken away
const r = v => (typeof v === "number" ? +v.toFixed(6) + 0 : Array.isArray(v) ? v.map(r) : (v ?? null)),
  yes = v => !!v,
  byText = rows => rows.map(q => JSON.stringify(q)).sort().map(q => JSON.parse(q));

// ---------------------------------------------------------------- rows of a floor, the same from both sites
const seatRow = (s, who) => r([s.id, s.room, s.i, s.j, yes(s.flip), yes(s.back), yes(s.teacher), yes(s.standing), yes(who.stay), yes(who.patrol), who.label, who.color]),
  spotRow = p => r([p.kind, p.room, p.i, p.j, yes(p.flip), yes(p.back), yes(p.teacher), yes(p.sofa)]),
  roomRow = o => r([o.id, o.name, o.i0, o.j0, o.w, o.d, o.group, o.nested, yes(o.walls), yes(o.sub), o.doors.map(d => [d.side, d.at, d.half ?? d.w, d.to, yes(d.open)])]),
  // (what a room's model keeps people out of has a name and a room of each site's own; a chair's flip says nothing: which way
  // it looks is by its table)
  objectRow = (o, drawn) => {
    const blocker = !drawn && !o.id;
    return r([blocker ? null : o.piece, o.id, o.ci, o.cj, o.L, o.D, o.H ?? null, o.z || 0, blocker ? null : o.room, yes(o.flip) && o.piece !== "chair", yes(o.wallLike), yes(o.passable)]);
  };

/**
 * Walls of one kind (their normals and all) as few boxes as cover the same: the old ones are cut along their length for the
 * painting's order, and a square where walls meet may be of either. Cut at every line of every wall, then put together,
 * along x first.
 */
function whole(walls) {
  let rows = walls.map(([b, ...kind]) => ({ b: r(b), kind }));
  for (const ax of [0, 1]) {
    const lines = [...new Set(rows.flatMap(({ b }) => [b[ax], b[ax + 2]]))].sort((p, q) => p - q);
    rows = rows.flatMap(({ b, kind }) => {
      const at = lines.filter(v => v >= b[ax] && v <= b[ax + 2]);
      return at.slice(1).map((v, k) => ({ b: b.with(ax, at[k]).with(ax + 2, v), kind }));
    });
  }
  for (const ax of [0, 1]) {
    const strips = Map.groupBy(rows, ({ b, kind }) => JSON.stringify([b.toSpliced(ax + 2, 1).toSpliced(ax, 1), kind]));
    rows = [...strips.values()].flatMap(list => {
      const out = [];
      for (const q of list.sort((p, q) => p.b[ax] - q.b[ax])) {
        const last = out.at(-1);
        if (last && q.b[ax] <= last.b[ax + 2]) last.b[ax + 2] = Math.max(last.b[ax + 2], q.b[ax + 2]);
        else out.push({ b: [...q.b], kind: q.kind });
      }
      return out;
    });
  }
  return byText(rows.map(({ b, kind }) => [...b, ...kind]));
}
const HEIGHTS = [9, 12, 20, 25, 30].flatMap(j => Array.from({ length: 12 }, (_, k) => [7.9 + k * 0.9, j]));

function oldRows(w) {
  const { L } = w;
  return {
    rooms: L.rooms.map(roomRow),
    objects: L.objects.map(o => objectRow(o, !o.noDraw)),
    seats: L.seats.map(s => seatRow(s, { ...s, label: s.desk.label })),
    spots: L.spots.map(spotRow),
    benches: (L.benches ?? []).map(b => r([...b.b, yes(b.flip), yes(b.back)])),
    bySofa: L.bySofa ? r([L.bySofa.i, L.bySofa.j, ...L.bySofa.face]) : null,
    laptops: byText([...w.laptops.values()].flat().map(l => r([...l.at, ...l.user]))),
    walls: whole(w.solids.filter(s => s.kind === "box" && s.wall && s.c === PLASTER).map(s => [s.b, s.n ?? null, s.n2 ?? null, yes(s.tall), s.raiseAlways ? "always" : (s.raise ?? null)])),
    marks: w.marks.map(m => r([m.name, m.x * M, m.y * M, m.z * M])),
    heights: HEIGHTS.map(([i, j]) => r([i, j, w.heightAt(i, j)])),
    centre: r(w.centre),
  };
}
function newRows(F, rgb) {
  return {
    rooms: F.rooms.map(roomRow),
    objects: F.objects.map(o => objectRow(o, o.drawn)),
    seats: F.seats.map(s => seatRow({ ...s, id: s.person.id }, s.person)),
    spots: F.spots.map(spotRow),
    benches: F.benches.map(b => r([...b.rect, b.flip, b.back])),
    bySofa: F.bySofa && r([F.bySofa.i, F.bySofa.j, ...F.bySofa.face]),
    laptops: byText(F.laptops.filter(l => !l.always).map(l => r([l.i, l.j, ...l.user]))),
    // (raise 1 keeps its side in n2)
    walls: whole(F.walls.filter(w => String(w.c) === String(rgb(PLASTER))).map(w => [w.b, w.n, w.raise === 1 ? null : w.n2, w.tall, w.raise === 2 ? "always" : w.raise === 1 ? w.n2 : null])),
    marks: F.plates.filter(p => p.h > 0).map(p => r([p.name, p.i, p.j, p.h])),
    heights: HEIGHTS.map(([i, j]) => r([i, j, F.heightAt(i, j)])),
    centre: r([...F.centre]),
  };
}

// ---------------------------------------------------------------- the furniture changed
/** What of `was` is not in `now`, and the other way round. */
function change(was, now) {
  const left = now.map(q => JSON.stringify(q)),
    gone = was.filter(q => {
      const k = left.indexOf(JSON.stringify(q));
      if (k >= 0) left.splice(k, 1);
      return k < 0;
    });
  return { gone, come: left.map(q => JSON.parse(q)) };
}
const changed = (items, e) =>
  e.drop ? items.filter(o => o.id !== e.drop) : e.move ? items.map(o => (o.id === e.move[0] ? { ...o, x: o.x + e.move[1], y: o.y + e.move[2] } : o)) : [...items, e.add];
/** objects: the rows of the standard floor. A chair a room's own model has taken the place of is not on it: such ones are left
 * alone, moved they stay in the new site and vanish in the old by decision (docs/port/10-floor-plan.md 5.1). */
function edits(n, items, objects) {
  const here = new Set(objects.map(q => q[1])),
    chairs = items.filter(o => o.type === "chair" && here.has(o.id)).filter((_, k) => k % EVERY === 3),
    list = chairs.flatMap(({ id }) => [{ drop: id }, { move: [id, 0.3, 0] }]);
  const add = (type, x, y, L, D, more) => list.push({ add: { id: "new", type, x, y, L, D, ...more } });
  if (n === 1) {
    list.push({ drop: "d2" }, { drop: "d3" });
    add("chair", 18, 7.6, 0.38, 0.38);
    add("bench", 20, 7.6, 1.8, 0.4);
    add("white", 22, 10.1, 0.12, 3, { H: 53 }); // across the bay's edge
    add("column", 27, 0.3, 0.5, 0.5, { H: 80 }); // at the north wall
    add("glass", 26, 9, 2, 0.05, { H: 70 });
  }
  return list.map(e => ({ floor: n, ...e }));
}
const effect = (was, now) => ({
  places: change([...was.seats, ...was.spots], [...now.seats, ...now.spots]),
  laptops: now.laptops.length,
  objects: now.objects.length,
  walls: change(was.walls, now.walls),
});

// ---------------------------------------------------------------- the pictures of a person
/** What is asked, in the old order: [pose, way, gone, turn, ms]. */
function asked(STRIDE, facing) {
  const rows = [],
    Q = Math.PI / 2;
  let ms = 1000;
  const ask = (pose, way, gone, turn, dt) => rows.push([pose, way, gone, turn, (ms += dt)]);
  // every way walked, every moment of a step, at the four turns and between them
  for (const turn of [0, Q, 2 * Q, 3 * Q, 0.4, 5.1]) for (let k = 0; k < 16; k++) ask("walk", (k * Math.PI) / 8 + 0.05, (k * STRIDE) / 16 + 0.01, turn, 16);
  // sitting, as the seats look, the camera going round
  for (const pose of ["sit", "sofa"]) for (const flip of [false, true]) for (const back of [false, true]) for (let k = 0; k < 8; k++) ask(pose, facing(flip, back), 0, k * 0.8, 16);
  // standing while the camera turns: a side is kept a little too long, then left for the next, one in 70 ms
  for (const pose of ["stand", "coffee"]) for (let k = 0; k < 60; k++) ask(pose, 0.3, 0, k * 0.11, 25);
  for (let k = 0; k < 12; k++) ask("stand", 0.3, 0, 3.6, 25);
  return rows.map(q => [q[0], ...q.slice(1).map(v => +v.toFixed(6))]);
}
const facing = (flip, back) => (flip ? (back ? Math.PI : 0) : ((back ? -1 : 1) * Math.PI) / 2);
const STRIDE = (0.8 * 181.3 * 80.625) / 465 / (30 * Math.SQRT2);

async function oldPoses(old) {
  const { masterPose } = await old("masterwalk"),
    { setTurn } = await old("projection"),
    clock = performance.now,
    rb = { i: 0, j: 0, walk3d: { i: 0, j: 0, way: 0, gone: 0, side: 0, on: false, at: 0 } };
  try {
    return asked(STRIDE, facing).map(([pose, way, gone, turn, ms]) => {
      const sits = pose === "sit" || pose === "sofa";
      performance.now = () => ms;
      setTurn(turn, [0, 0]);
      Object.assign(rb, { moving: pose === "walk", cup: pose === "coffee", sitAt: null });
      if (sits) rb.sitAt = { flip: way === 0 || way > 3, back: way > 3 || way < 0, sofa: pose === "sofa" };
      Object.assign(rb.walk3d, { way, gone, on: rb.moving });
      return [pose, way, gone, turn, ms, masterPose(rb).name.replace("master3d-", "")];
    });
  } finally {
    performance.now = clock;
  }
}

// ---------------------------------------------------------------- written, or compared
const line = q => JSON.stringify(q),
  listed = rows => (rows.length ? `[\n  ${rows.map(line).join(",\n  ")}\n ]` : "[]");
const planText = plan =>
  `{\n${Object.entries(plan).map(([n, f]) => `"${n}": {\n${Object.entries(f).map(([k, v]) => ` "${k}": ${Array.isArray(v?.[0]) ? listed(v) : line(v)}`).join(",\n")}\n}`).join(",\n")}\n}\n`;

async function write() {
  const { old, oldFloor, office } = await import("./golden/old.mjs"),
    { FLOORS } = await office(),
    plan = {},
    changes = [];
  for (const n of [1, 2]) {
    const items = FLOORS[n].defaults();
    plan[n] = oldRows(await oldFloor(n));
    for (const e of edits(n, items, plan[n].objects)) changes.push({ ...e, ...effect(plan[n], oldRows(await oldFloor(n, { items: changed(items, e) }))) });
  }
  const poses = await oldPoses(old);
  mkdirSync(DIR, { recursive: true });
  for (const [file, text] of [
    ["plan.json", planText(plan)],
    ["edits.json", `${listed(changes)}\n`],
    ["poses.json", `${listed(poses)}\n`],
  ]) {
    JSON.parse(text);
    writeFileSync(join(DIR, file), text);
    console.log(file, `${Math.round(text.length / 1024)} KB`);
  }
}

async function against() {
  const { runnerImport } = await import("vite");
  const src = async f => (await runnerImport(join(NEW, `src/${f}.ts`), { configFile: false, root: NEW, logLevel: "error" })).module,
    read = f => JSON.parse(readFileSync(join(DIR, f), "utf8")),
    [{ buildFloor }, { defaultItems }, { rgbOf }, { Sides }, { POSE }, frames] = await Promise.all(["office/floor", "config/plan/index", "config/types", "scene/people/pose", "sim/types", "config/robotFrames"].map(src));
  const SHOW = 6;
  let bad = 0;
  const say = (what, { gone, come }) => {
    if (!gone.length && !come.length) return;
    bad += gone.length + come.length;
    console.log(`${what}: ${gone.length} of the old are missing, ${come.length} are not the old site's`);
    for (const q of gone.slice(0, SHOW)) console.log("  old", line(q));
    for (const q of come.slice(0, SHOW)) console.log("  new", line(q));
  };
  const asRows = v => (Array.isArray(v?.[0]) ? v : [v]);
  // (the old site does not say how high most things are: those heights are not compared)
  const known = (n, rows) => ({ ...rows, objects: rows.objects.map((q, k) => (plan[n].objects[k]?.[6] === null ? q.with(6, null) : q)) });
  const plan = read("plan.json"),
    now = {};
  for (const n of [1, 2]) {
    now[n] = known(n, newRows(buildFloor(n), rgbOf));
    for (const [k, v] of Object.entries(plan[n])) {
      const diff = change(asRows(v), asRows(now[n][k]));
      // (a place is known by its number)
      if ((k === "seats" || k === "spots") && !diff.gone.length && !diff.come.length && line(v) !== line(now[n][k])) (bad++, console.log(`floor ${n} ${k}: the same, in another order`));
      say(`floor ${n} ${k}`, diff);
    }
  }
  for (const { places, laptops, objects, walls, ...e } of read("edits.json")) {
    const is = effect(now[e.floor], newRows(buildFloor(e.floor, changed(defaultItems(e.floor), e)), rgbOf)),
      name = `edit ${line(e)}`;
    for (const [k, was] of Object.entries({ places, walls })) for (const w of ["gone", "come"]) say(`${name} ${k} ${w}`, change(was[w], is[k][w]));
    if (is.laptops !== laptops || is.objects !== objects) (bad++, console.log(`${name}: laptops ${laptops} -> ${is.laptops}, objects ${objects} -> ${is.objects}`));
  }
  const sides = new Sides(),
    names = { stand: POSE.stand, coffee: POSE.cup, walk: POSE.walk, sit: POSE.sit, sofa: POSE.sofa };
  const wrong = read("poses.json").map(([pose, way, gone, turn, ms, name]) => [name, frames.FRAMES[sides.frame(0, names[pose], way, gone, turn, ms)].name.replace("master3d-", ""), pose, way, gone, turn]).filter(([a, b]) => a !== b);
  if (wrong.length) (bad += wrong.length, console.log(`poses: ${wrong.length} differ`, wrong.slice(0, 5).map(line).join("\n  ")));
  console.log(bad ? `${bad} differences` : "the same as the old site");
  process.exitCode = bad ? 1 : 0;
}

await (process.argv.includes("--against") ? against() : write());
