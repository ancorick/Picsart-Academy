// @ts-nocheck
export const TW = 64,
  TH = 32;
export const P = (i, j) => [((i - j) * TW) / 2, ((i + j) * TH) / 2];
export const toTile = (x, y) => [y / TH + x / TW, y / TH - x / TW];

export const HQ_SIZE = 22,
  RING = 3;
const HQ_DOOR = 11,
  ROOM_W = 13,
  MODULE = 4.4,
  ROW = 5.6,
  SEATS = 6,
  TABLE_ACCOUNTS = 4,
  GAP = 1;
// Per-room size: w = room width (default ROOM_W), extra = added depth in tiles.
const ROOM_SIZE = {
  "marketing-hub": { w: 17, extra: 3 },
  reel: { w: 15, extra: 1.5 },
  "academy-chatbot": { w: 14, extra: 2 },
  "event-hub": { w: 12 },
};
export const RING_POLY = [
  [3.76, -3],
  [25, -3],
  [25, 18.24],
  [18.24, 25],
  [-3, 25],
  [-3, 3.76],
];
export const COMING = [
  { id: "pulse", tag: "PU", name: "Pulse", color: "#F97316" },
  { id: "event-hub", tag: "EH", name: "Event Hub", color: "#3B82F6" },
];

const TAGS = {
  "academy-chatbot": "AC",
  "paperwork-studio": "PS",
  "marketing-hub": "MH",
  reel: "RL",
  pulse: "PU",
  "event-hub": "EH",
};
const KIND_SPRITE = {
  scout: "scout",
  joiner: "joiner",
  checker: "checker",
  commenter: "commenter",
  mentions: "mentions",
  poster: "poster",
  reels: "reels",
  follower: "likes",
  likes: "likes",
  learner: "learner",
  ceo: "ceo",
  lead: "lead-dev",
  review: "friday-review",
  tidy: "friday-cleanup",
  incident: "incident-check",
  rules: "rule-reviewer",
};
const ROLE_SPRITE = {
  scout: "scout",
  commenter: "commenter",
  poster: "poster",
  checker: "checker",
  learner: "learner",
  hub: "friday-cleanup",
  manager: "ceo",
};
const ROLE_WORD = {
  scout: "Scout",
  joiner: "Joiner",
  checker: "Checker",
  commenter: "Commenter",
  mentions: "Mentions",
  poster: "Poster",
  reels: "Reels",
  follower: "Likes & follows",
  learner: "Learner",
  ceo: "CEO",
  lead: "Lead dev",
  review: "Friday review",
  tidy: "Friday cleanup",
};
const HELPER_SPRITE = [
  ["text-review", "text-reviewer"],
  ["layout-review", "layout-reviewer"],
  ["images-review", "images-reviewer"],
  ["post-review", "layout-reviewer"],
  ["rule", "rule-reviewer"],
  ["incident", "incident-check"],
  ["critic", "critic"],
  ["analyst", "analyst"],
  ["developer", "developer"],
  ["qa", "qa"],
  ["marketer", "marketer"],
  ["finance", "finance"],
  ["researcher", "researcher"],
];
const BACK = new Set(["scout", "commenter", "poster", "reels", "joiner", "checker"]);
const BACK_OF = { likes: "commenter", mentions: "commenter" };

const kindOf = d =>
  String(d.id || "")
    .split("-")
    .pop();

function deskBlock(put, cu, cv) {
  for (let s = 0; s < 3; s++) {
    const su = cu - 1.8 + s * 1.8;
    put("work-desk", su, cv - 0.6, 1.8, 1.2);
    put("work-desk-front", su, cv + 0.6, 1.8, 1.2);
  }
  return put("plates", cu, cv, 0, 0, { plates: [], flat: true, noDraw: true });
}
export function spriteOf(d) {
  if (d.gear) return d.gear;
  return KIND_SPRITE[kindOf(d)] || ROLE_SPRITE[d.role] || "commenter";
}
export function helperSprite(h) {
  const id = String(h.id || "");
  const hit = HELPER_SPRITE.find(([k]) => id.includes(k));
  return hit ? hit[1] : "analyst-plain";
}
export const roleWord = d => ROLE_WORD[kindOf(d)] || d.short || d.label || d.id;
const backOf = sprite => (BACK.has(sprite) ? sprite : BACK_OF[sprite] || null);
export const tagOf = p =>
  TAGS[p.id] ||
  String(p.tag || p.name || p.id)
    .slice(0, 2)
    .toUpperCase();

export function sides(r) {
  const { i0, j0, w, d, ct, cb } = r,
    i1 = i0 + w,
    j1 = j0 + d;
  return [
    { side: "j0", a: [i0 + ct, j0], b: [i1, j0] },
    { side: "i1", a: [i1, j0], b: [i1, j1 - cb] },
    { side: "cb", a: [i1, j1 - cb], b: [i1 - cb, j1] },
    { side: "j1", a: [i1 - cb, j1], b: [i0, j1] },
    { side: "i0", a: [i0, j1], b: [i0, j0 + ct] },
    { side: "ct", a: [i0, j0 + ct], b: [i0 + ct, j0] },
  ];
}
export const poly = r => sides(r).map(s => s.a);
export const sidePoint = (r, side, t) =>
  ({ j0: [r.i0 + t, r.j0], j1: [r.i0 + t, r.j0 + r.d], i0: [r.i0, r.j0 + t], i1: [r.i0 + r.w, r.j0 + t] })[side];
export function inRoom(r, i, j, pad = 0) {
  const u = i - r.i0,
    v = j - r.j0;
  return (
    u >= pad && v >= pad && u <= r.w - pad && v <= r.d - pad && u + v >= r.ct + pad && u + v <= r.w + r.d - r.cb - pad
  );
}
export const footprint = o => [o.ci - o.L / 2, o.cj - o.D / 2, o.ci + o.L / 2, o.cj + o.D / 2];

const SWAP_SIDE = { j0: "i0", i0: "j0", j1: "i1", i1: "j1", ct: "ct", cb: "cb" };

const PLAN = {
  A: { back: 3.4, front: 3.8, door: { side: "j1", at: 9.6 }, annexDoor: { side: "j0", at: 6.6 } },
  B: { back: 3.6, front: 3.6, door: { side: "j0", at: 9.6 }, annexDoor: { side: "j1", at: 3.2 } },
};
const SIGNATURE = {
  "academy-chatbot": { wall: "noticeboard" },
  "paperwork-studio": { wall: "qa-cards" },
  "marketing-hub": { wall: "photo-wall" },
  reel: {
    floor: [
      ["photo-backdrop", 2.4, 2.0],
      ["ring-light", 0.9, 0.9],
    ],
  },
};

function canonical(type, opt) {
  const pl = PLAN[type],
    size = ROOM_SIZE[opt.platform] || {},
    W = size.w || ROOM_W,
    A = type === "A",
    shift = (W - ROOM_W) / 2;
  const rows = [...opt.modules, ...chunk(opt.pod.slice(2), 4).map(desks => ({ pod: desks }))];
  const n = Math.max(1, rows.length);
  const D = pl.back + MODULE + (n - 1) * ROW + pl.front + (size.extra || 0);
  const objects = [],
    seats = [],
    spots = [],
    wall = [],
    rugs = [],
    tables = [],
    helperSpots = [],
    shelf = new Set();
  const doors =
    opt.entry === "corridor"
      ? [{ ...pl.door, kind: "corridor" }]
      : opt.entry === "annex"
        ? [{ side: pl.door.side, at: pl.annexDoor.at, kind: "annex-in" }]
        : [];
  const doorAt = doors.length ? doors[0].at : pl.door.at;
  if (opt.annexOut) doors.push({ ...pl.annexDoor, kind: "annex" });
  /** A piece of furniture put on the floor, with whatever more `o` gives it. @returns {any} */
  const put = (piece, u, v, L, Dd, o = {}) => {
    const ob = { piece, ci: u, cj: v, L, D: Dd, ...o };
    objects.push(ob);
    return ob;
  };
  const sig = SIGNATURE[opt.platform] || { wall: "pictures" };
  const nameAt =
    opt.entry === "corridor"
      ? { side: "j0", ...(A ? (opt.annexOut ? { at: 3.9, max: 2.6 } : { at: 6.9, max: 3.6 }) : { at: 5.4, max: 3.6 }) }
      : null;

  const used = { j0: [], i0: [] },
    span = { j0: [2.5, W], i0: [2.5, D] };
  const take = (side, a, b) => used[side].push([a, b]);
  for (const d of doors) if (used[d.side]) take(d.side, d.at - 1.1, d.at + 1.1);
  if (nameAt) take("j0", nameAt.at - nameAt.max / 2, nameAt.at + nameAt.max / 2);
  const hang = (piece, side, at, w) => {
    for (const off of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6, 2.2, -2.2, 3, -3]) {
      const a = at + off - w / 2,
        b = at + off + w / 2;
      if (a < span[side][0] + 0.2 || b > span[side][1] - 0.2 || used[side].some(([x, y]) => a < y && x < b)) continue;
      take(side, a, b);
      return wall.push({ piece, side, at: at + off, w });
    }
  };
  const against = (side, a, b) => take(side, a, b);

  const pod = (cu, cv, desks) => {
    if (!desks.length) return;
    const o = put("platform-pod", cu, cv, 2.8, 1.4, { plates: [] });
    desks.slice(0, 2).forEach((d, s) => {
      const su = cu - 0.7 + s * 1.4;
      put("chair", su, cv - 1.05, 0.72, 0.72, { seat: true });
      seats.push({ desk: d, i: su, j: cv - 0.85, pod: true });
      o.plates.push({ i: su, j: cv + 0.7, lift: 21, desk: d.id });
    });
  };

  rows.forEach((m, k) => {
    const cu = (A ? 6.0 : 6.6) + shift,
      cv = pl.back + 2.6 + k * ROW;
    if (m.pod) {
      pod(cu - 1.8, cv, m.pod.slice(0, 2));
      pod(cu + 1.8, cv, m.pod.slice(2, 4));
      helperSpots.push({ i: W - 2.3, j: cv, desks: opt.pod.map(d => d.id) });
    } else {
      const t = deskBlock(put, cu, cv);
      tables.push({
        account: m.account,
        platform: opt.platform,
        module: m.index,
        i: cu,
        j: cv,
        board: m.index === 0 ? [A ? 2.0 : 2.2, cv] : null,
      });
      if (m.index === 0)
        put("week-board", A ? 2.0 : 2.2, cv, 0.5, 1.0, { board: true, account: m.account, platform: opt.platform });
      for (let s = 0; s < SEATS; s++) {
        const far = s < 3,
          su = cu - 1.8 + (s % 3) * 1.8,
          d = m.desks[s] || null;
        if (far) {
          put("chair", su, cv - 1.95, 0.72, 0.72, { seat: true });
          if (d) seats.push({ desk: d, i: su, j: cv - 1.7, account: m.account });
          if (d) t.plates.push({ i: su, j: cv - 0.05, lift: 21, desk: d.id });
        } else {
          put("chair-back", su, cv + 1.72, 0.5, 0.5, { code: true, seat: true });
          if (d) seats.push({ desk: d, i: su, j: cv + 1.65, back: true, account: m.account });
          if (d) t.plates.push({ i: su, j: cv + 1.72, lift: 17, desk: d.id });
        }
      }
      for (const [mu, mv] of [
        [W - 1.8, cv - 0.8],
        [W - 1.3, cv + 1.2],
      ]) {
        put("helper-mat", mu, mv, 1.2, 1.2, { flat: true });
        helperSpots.push({ i: mu, j: mv, desks: m.desks.map(d => d.id), account: m.account });
      }
    }
    if ((A ? k % 2 === 0 : k % 2 === 1) && !(m.desks && m.index === 0)) {
      shelf.add(k);
      put("bookshelf", 0.7, cv + (A ? 0.4 : 0), 0.9, 2.2);
      against("i0", cv - 0.7, cv + (A ? 1.5 : 1.1));
    }
  });

  if (A) {
    if (opt.entry === "corridor") {
      put("kitchen", W - 2.6, 0.8, 2.8, 1.1);
      against("j0", W - 4.0, W);
      put("water-cooler", W - 0.7, 1.4, 0.7, 0.7);
      put("plant-tall", W - 1.0, 4.0, 0.9, 0.9);
      if (sig.floor && !opt.annexOut) {
        put(sig.floor[0][0], 5.6, 1.4, sig.floor[0][1], sig.floor[0][2]);
        against("j0", 4.4, 6.8);
      }
      pod(6.6, D - 1.7, opt.pod.slice(0, 2));
      spots.push({ kind: "coffee", i: W - 3.2, j: 2.3 });
      helperSpots.push(
        { i: 4.4, j: D - 3.0, desks: opt.pod.map(d => d.id) },
        { i: 8.6, j: D - 3.1, desks: opt.pod.map(d => d.id) },
      );
      if (sig.wall) hang(sig.wall, opt.annexOut ? "i0" : "j0", opt.annexOut ? D - 4.6 : 3.6, 2.0);
    }
    put("plant-medium", 1.7, 1.7, 0.9, 0.9);
    rugs.push({ i0: 0.4, j0: D - 3.1, w: 4.4, d: 2.8 });
    put("sofa", 2.6, D - 2.4, 3.0, 1.1);
    put("coffee-table", 2.6, D - 1.1, 1.6, 0.8);
    put("plant-medium", 11.6, D - 2.2, 0.9, 0.9);
    spots.push(
      { kind: "sofa", i: 2.0, j: D - 2.25, on: [2.6, D - 2.4] },
      { kind: "sofa", i: 3.2, j: D - 2.25, on: [2.6, D - 2.4] },
    );
    spots.push({ kind: "door", i: doorAt, j: D - 0.8 });
  } else {
    put("kitchen", 0.8, D - 2.4, 1.1, 2.8, { flip: true });
    against("i0", D - 3.9, D - 0.9);
    if (opt.entry === "corridor") {
      pod(3.4, 2.2, opt.pod.slice(0, 2));
      if (sig.floor) {
        put(sig.floor[0][0], 11.8, 1.5, sig.floor[0][1], sig.floor[0][2]);
        if (sig.floor[1]) put(sig.floor[1][0], 7.4, 2.2, sig.floor[1][1], sig.floor[1][2]);
      } else put("plant-medium", 12.0, 1.6, 0.9, 0.9);
      helperSpots.push(
        { i: 5.6, j: 3.2, desks: opt.pod.map(d => d.id) },
        { i: 1.4, j: 3.4, desks: opt.pod.map(d => d.id) },
      );
      if (sig.wall) hang(sig.wall, "i0", 3.7, 2.0);
    }
    spots.push({ kind: "coffee", i: 2.0, j: D - 2.4 });
    rugs.push({ i0: W - 5.8, j0: D - 3.2, w: 4.8, d: 2.8 });
    put("sofa", W - 3.0, D - 2.4, 3.0, 1.1);
    put("coffee-table", W - 3.0, D - 1.1, 1.6, 0.8);
    put("armchair", W - 5.0, D - 1.1, 1.0, 1.0, { flip: true });
    spots.push(
      { kind: "sofa", i: W - 3.6, j: D - 2.25, on: [W - 3.0, D - 2.4] },
      { kind: "sofa", i: W - 2.4, j: D - 2.25, on: [W - 3.0, D - 2.4] },
    );
    spots.push({ kind: "door", i: doorAt, j: 0.8 });
  }
  rows.forEach((m, k) => {
    if (!shelf.has(k)) hang(k ? "pictures" : "window", "i0", pl.back + 2.6 + k * ROW, k ? 1.4 : 2.2);
  });
  if (A) hang("window", "i0", D - 2.0, 2.2);
  return {
    W,
    D,
    objects,
    seats,
    spots,
    wall,
    rugs,
    tables,
    helperSpots,
    doors,
    nameAt,
    accent: opt.entry === "corridor" ? "j0" : null,
  };
}

function place(c, { i0, j0, swap }) {
  const at = (u, v) => (swap ? [i0 + v, j0 + u] : [i0 + u, j0 + v]);
  const side = s => (swap ? SWAP_SIDE[s] : s);
  const pt = o => {
    const [i, j] = at(o.i, o.j);
    return { ...o, i, j, ...(o.on ? { on: at(...o.on) } : {}) };
  };
  const objects = c.objects.map(o => {
    const [ci, cj] = at(o.ci, o.cj);
    return {
      ...o,
      ci,
      cj,
      L: swap ? o.D : o.L,
      D: swap ? o.L : o.D,
      flip: swap ? !o.flip : !!o.flip,
      plates: o.plates && o.plates.map(pt),
    };
  });
  return {
    w: swap ? c.D : c.W,
    d: swap ? c.W : c.D,
    objects,
    seats: c.seats.map(s => ({ ...pt(s), flip: swap })),
    spots: c.spots.map(pt),
    helperSpots: c.helperSpots.map(pt),
    tables: c.tables.map(t => ({ ...pt(t), board: t.board && at(...t.board) })),
    wall: c.wall.map(w => ({ ...w, side: side(w.side) })),
    rugs: c.rugs.map(g => {
      const [a, b] = at(g.i0, g.j0);
      return swap ? { i0: a, j0: b, w: g.d, d: g.w } : { i0: a, j0: b, w: g.w, d: g.d };
    }),
    doors: c.doors.map(d => ({ ...d, side: side(d.side) })),
    nameAt: c.nameAt && { ...c.nameAt, side: side(c.nameAt.side) },
    accent: c.accent && side(c.accent),
  };
}

const SIDE_SLOTS = [
  { hq: "i0", type: "A", swap: true },
  { hq: "j0", type: "A", swap: false },
  { hq: "j1", type: "B", swap: false },
  { hq: "i1", type: "B", swap: true },
];
const ARMS = [
  { id: "TL", band: "j0", dir: -1, type: "A" },
  { id: "BR", band: "j1", dir: 1, type: "B" },
  { id: "BL", band: "j1", dir: -1, type: "B" },
  { id: "TR", band: "j0", dir: 1, type: "A" },
];

/** A room's slot: by a side of the headquarters ({ kind: "side", hq }) or along an arm ({ kind: "arm", id, band, dir }). @returns {any} */
function slotOf(n) {
  if (n < SIDE_SLOTS.length) return { kind: "side", ...SIDE_SLOTS[n] };
  const k = n - SIDE_SLOTS.length;
  return { kind: "arm", ...ARMS[k % ARMS.length], pos: Math.floor(k / ARMS.length) };
}

function chunk(list, n) {
  const out = [];
  for (let k = 0; k < list.length; k += n) out.push(list.slice(k, k + n));
  return out;
}

function modulesOf(accounts) {
  return accounts.flatMap(a => {
    const desks = (a.desks || []).filter(Boolean);
    return chunk(desks.length ? desks : [], SEATS)
      .concat(desks.length ? [] : [[]])
      .map((ds, index) => ({ account: a.id, index, desks: ds }));
  });
}

export function houseLayout(status, { coming = COMING } = {}) {
  const platforms = ((status && status.platforms) || []).filter(Boolean);
  const live = new Set(platforms.map(p => p.id));
  const plots = [...platforms.map(p => ({ p })), ...coming.filter(c => !live.has(c.id)).map(c => ({ c }))];
  const rooms = [],
    objects = [],
    seats = [],
    spots = [],
    helperSpots = [],
    tables = [],
    rests = [],
    corridors = [{ kind: "ring", poly: RING_POLY }];
  const armEnd = { BL: -RING, TR: HQ_SIZE + RING, TL: -RING, BR: HQ_SIZE + RING };
  const hqDoors = [];

  const addRoom = (meta, c, at) => {
    const pl = place(c, at);
    const r = {
      ...meta,
      i0: at.i0,
      j0: at.j0,
      w: pl.w,
      d: pl.d,
      ct: 2.5,
      cb: 2.5,
      doors: pl.doors,
      wall: pl.wall,
      rugs: pl.rugs,
      nameAt: pl.nameAt,
      accent: pl.accent,
      swap: at.swap,
      spots: pl.spots,
    };
    const off = o => ({ ...o, room: r.id });
    objects.push(...pl.objects.map(off));
    seats.push(...pl.seats.map(off));
    spots.push(...pl.spots.map(off));
    helperSpots.push(...pl.helperSpots.map(off));
    tables.push(...pl.tables.map(off));
    rooms.push(r);
    return r;
  };

  plots.forEach((plot, n) => {
    const slot = slotOf(n);
    const p = plot.p,
      cm = plot.c;
    const meta = p
      ? { id: p.id, kind: "platform", platform: p.id, name: p.name || p.id, tag: tagOf(p), color: p.color || "#8A94A6" }
      : { id: cm.id, kind: "coming", platform: cm.id, name: cm.name, tag: cm.tag, color: cm.color };
    const accounts = p ? (p.accounts || []).filter(Boolean) : [];
    const groups = p ? chunk(accounts, TABLE_ACCOUNTS) : [[]];
    if (!groups.length) groups.push([]);
    let prev = null;
    groups.forEach((accs, g) => {
      const c = canonical(slot.type, {
        platform: meta.platform,
        modules: p ? modulesOf(accs) : [],
        pod: g === 0 && p ? (p.desks || []).filter(Boolean) : [],
        entry: g === 0 ? (p ? "corridor" : null) : "annex",
        annexOut: g < groups.length - 1,
      });
      if (!p) {
        c.objects.length = 0;
        c.seats.length = 0;
        c.spots.length = 0;
        c.helperSpots.length = 0;
        c.tables.length = 0;
        c.wall.length = 0;
        c.rugs.length = 0;
      }
      const len = c.D;
      let at;
      if (slot.kind === "side") {
        const out = g === 0 ? 0 : prev.out;
        const align = HQ_DOOR - PLAN[slot.type].door.at;
        if (slot.hq === "i0") at = { i0: -RING - out - len, j0: align, swap: true };
        if (slot.hq === "j0") at = { i0: align, j0: -RING - out - len, swap: false };
        if (slot.hq === "j1") at = { i0: align, j0: HQ_SIZE + RING + out, swap: false };
        if (slot.hq === "i1") at = { i0: HQ_SIZE + RING + out, j0: align, swap: true };
        prev = { out: out + len + GAP };
      } else {
        const up = slot.band === "j0";
        const out = g === 0 ? 0 : prev.out;
        const i0 = g === 0 ? (slot.dir < 0 ? armEnd[slot.id] - GAP - c.W : armEnd[slot.id] + GAP) : prev.i0;
        if (g === 0) armEnd[slot.id] = slot.dir < 0 ? i0 : i0 + c.W;
        at = { i0, j0: up ? -RING - out - len : HQ_SIZE + RING + out, swap: false };
        prev = { out: out + len + GAP, i0 };
      }
      const id = g === 0 ? meta.id : `${meta.id}~${g}`;
      const r = addRoom(
        {
          ...meta,
          id,
          kind: g === 0 ? meta.kind : "annex",
          annexOf: g ? meta.id : null,
          slot: slot.kind === "side" ? slot.hq : slot.id,
          accounts: accs.map(a => a.id),
        },
        c,
        at,
      );
      if (g > 0) {
        const parent = rooms.find(x => x.id === (g === 1 ? meta.id : `${meta.id}~${g - 1}`));
        const pd = parent.doors.find(d => d.kind === "annex"),
          cd = r.doors.find(d => d.kind === "annex-in");
        pd.to = r.id;
        cd.to = parent.id;
        corridors.push({ kind: "link", poly: linkPoly(parent, pd, r, cd) });
      }
      if (g === 0) {
        const door = r.doors.find(d => d.kind === "corridor");
        if (door) door.to = "hq";
        if (slot.kind === "side" && p) hqDoors.push({ side: slot.hq, at: HQ_DOOR, to: r.id, kind: "hq" });
        if (slot.kind === "arm" && door) corridors.push({ kind: "arm", poly: armPoly(slot, r, door) });
      }
    });
  });

  const hq = {
    id: "hq",
    kind: "hq",
    name: "HQ",
    tag: "HQ",
    color: "#8A94A6",
    i0: 0,
    j0: 0,
    w: HQ_SIZE,
    d: HQ_SIZE,
    ct: 5,
    cb: 5,
    doors: hqDoors,
    rugs: [],
    wall: [],
    accent: "j0",
  };
  rooms.unshift(hq);
  hqPlan(hq, ((status && status.hub && status.hub.desks) || []).filter(Boolean), {
    objects,
    seats,
    spots,
    helperSpots,
    rests,
  });

  const next = slotOf(plots.length);
  const sockets = [socketAt(next, armEnd)];
  for (const s of seats) {
    const d = s.desk,
      room = rooms.find(r => r.id === s.room);
    const sprite = spriteOf(d);
    s.sprite = sprite;
    s.backSprite = s.back ? backOf(sprite) : null;
    if (s.back && !s.backSprite) s.back = false;
    s.id = d.id;
    s.color = room.kind === "hq" ? "#8A94A6" : room.color;
    s.tag = room.tag;
    s.platform = room.platform || "hub";
  }
  for (const o of objects)
    for (const pl of o.plates || []) {
      const s = seats.find(x => x.id === pl.desk);
      pl.text = s ? roleWord(s.desk) : pl.text;
      pl.color = s ? (s.platform === "hub" ? "#3c4658" : s.color) : "#3c4658";
    }
  return {
    rooms,
    objects,
    seats,
    spots,
    helperSpots,
    tables,
    rests,
    corridors,
    sockets,
    byId: Object.fromEntries(rooms.map(r => [r.id, r])),
  };
}

function armPoly(slot, r, door) {
  const [di] = sidePoint(r, door.side, door.at);
  const up = slot.band === "j0";
  const j0 = up ? -RING : HQ_SIZE,
    j1 = j0 + RING;
  const a = slot.dir < 0 ? Math.min(di - 1.4, -RING) : up ? HQ_SIZE + RING - 0.01 : HQ_SIZE - 4;
  const b = slot.dir < 0 ? (up ? 4 : -RING + 0.01) : Math.max(di + 1.4, HQ_SIZE + RING);
  return [
    [a, j0],
    [b, j0],
    [b, j1],
    [a, j1],
  ];
}

function linkPoly(a, da, b, db) {
  const [ai, aj] = sidePoint(a, da.side, da.at),
    [bi, bj] = sidePoint(b, db.side, db.at);
  if (da.side[0] === "j")
    return [
      [ai - 1, Math.min(aj, bj)],
      [ai + 1, Math.min(aj, bj)],
      [ai + 1, Math.max(aj, bj)],
      [ai - 1, Math.max(aj, bj)],
    ];
  return [
    [Math.min(ai, bi), aj - 1],
    [Math.max(ai, bi), aj - 1],
    [Math.max(ai, bi), aj + 1],
    [Math.min(ai, bi), aj + 1],
  ];
}

function socketAt(slot, armEnd) {
  if (slot.kind === "side")
    return {
      i: { i0: -1.5, j0: HQ_DOOR, j1: HQ_DOOR, i1: HQ_SIZE + 1.5 }[slot.hq],
      j: { i0: HQ_DOOR, j0: -1.5, j1: HQ_SIZE + 1.5, i1: HQ_DOOR }[slot.hq],
      slot: slot.hq,
    };
  const j0 = slot.band === "j0" ? -RING : HQ_SIZE,
    e = armEnd[slot.id],
    far = e + slot.dir * 7;
  return {
    i: e + slot.dir * 4,
    j: j0 + RING / 2,
    slot: slot.id,
    stub: [
      [Math.min(e, far), j0],
      [Math.max(e, far), j0],
      [Math.max(e, far), j0 + RING],
      [Math.min(e, far), j0 + RING],
    ],
  };
}

function hqPlan(r, desks, out) {
  /** @returns {any} */
  const put = (piece, ci, cj, L, D, o = {}) => {
    const ob = { room: "hq", piece, ci, cj, L, D, ...o };
    out.objects.push(ob);
    return ob;
  };
  const seat = (d, i, j, o = {}) => out.seats.push({ room: "hq", desk: d, i, j, ...o });
  const byKind = k => desks.find(d => kindOf(d) === k);
  const ceo = byKind("ceo"),
    lead = byKind("lead");
  const others = desks.filter(d => d !== ceo && d !== lead);
  r.rugs = [
    { i0: 4, j0: 3, w: 5.2, d: 4.6 },
    { i0: 13.2, j0: 14.6, w: 6, d: 4.4 },
    { i0: 6.2, j0: 17.6, w: 4.4, d: 3.4 },
  ];
  const rest = (i, j, pose, o = {}) => out.rests.push({ room: "hq", i, j, pose, ...o });
  r.kitchen = { i0: 16.4, j0: 0.3, w: 5.4, d: 4.2 };
  r.wall = [
    { piece: "wall-screen", side: "j0", at: 6.6, w: 3.4 },
    { piece: "window", side: "j0", at: 14.5, w: 2.4 },
    { piece: "pictures", side: "i0", at: 16.2, w: 1.8 },
    { piece: "window", side: "i0", at: 18.6, w: 2.4 },
    { piece: "window", side: "j0", at: 18.6, w: 2.4 },
  ];
  const desk = put("ceo-desk", 6.6, 5.3, 3.2, 1.6, { plates: [] });
  put("chair", 6.6, 3.7, 0.72, 0.72, { seat: true });
  if (ceo) {
    seat(ceo, 6.6, 4.05);
    desk.plates.push({ i: 6.6, j: 6.15, lift: 21, desk: ceo.id });
  }
  out.helperSpots.push(
    { room: "hq", i: 9.4, j: 4.0, desks: ceo ? [ceo.id] : [] },
    { room: "hq", i: 9.6, j: 6.2, desks: ceo ? [ceo.id] : [] },
    { room: "hq", i: 3.8, j: 6.6, desks: ceo ? [ceo.id] : [] },
  );
  const dev = put("work-desk", 3.9, 16.6, 2.2, 1.4, { plates: [] });
  put("chair", 3.9, 15.2, 0.72, 0.72, { seat: true });
  put("chair", 5.9, 14.7, 0.72, 0.72, { seat: true });
  put("chair", 7.0, 14.7, 0.72, 0.72, { seat: true });
  put("whiteboard", 1.2, 13.6, 0.8, 2.2);
  if (lead) {
    seat(lead, 3.9, 15.45);
    dev.plates.push({ i: 3.9, j: 17.35, lift: 21, desk: lead.id });
  }
  out.helperSpots.push(
    { room: "hq", i: 5.9, j: 14.95, desks: lead ? [lead.id] : [], sit: true },
    { room: "hq", i: 7.0, j: 14.95, desks: lead ? [lead.id] : [], sit: true },
  );
  const SPOTS = [
    [14.6, 7.6, 1],
    [14.6, 12.0, 1],
    [8.6, 10.8, -1],
  ];
  const tables = Math.max(1, Math.min(SPOTS.length, Math.ceil(others.length / SEATS)));
  const freeSeats = [];
  for (let t = 0; t < tables; t++) {
    const [cu, cv, side] = SPOTS[t];
    const tb = deskBlock(put, cu, cv);
    for (let s = 0; s < SEATS; s++) {
      const far = s < 3,
        su = cu - 1.8 + (s % 3) * 1.8,
        d = others[t * SEATS + s];
      if (far) put("chair", su, cv - 1.95, 0.72, 0.72, { seat: true });
      else put("chair-back", su, cv + 1.72, 0.5, 0.5, { code: true, seat: true });
      if (d) {
        seat(d, su, far ? cv - 1.7 : cv + 1.65, far ? {} : { back: true });
        tb.plates.push({ i: su, j: far ? cv - 0.05 : cv + 1.72, lift: far ? 21 : 17, desk: d.id });
      } else if (far) freeSeats.push([su, cv - 1.7]);
    }
    out.helperSpots.push(
      { room: "hq", i: cu + 3.4 * side, j: cv - 0.6, desks: others.map(d => d.id) },
      { room: "hq", i: cu + 3.4 * side, j: cv + 0.8, desks: others.map(d => d.id) },
    );
  }
  const standing = others.slice(tables * SEATS);
  if (tables === 1) {
    put("rug-round", 9.4, 11.6, 4.0, 4.0, { flat: true });
    put("meeting-table", 9.4, 11.6, 2, 2);
    put("chair", 9.4, 9.8, 0.72, 0.72);
    put("chair", 7.6, 11.6, 0.72, 0.72, { flip: true });
    put("chair-back", 11.0, 11.6, 0.5, 0.5, { code: true });
    put("chair-back", 9.4, 13.15, 0.5, 0.5, { code: true });
    rest(9.4, 10.1, "sofa", { lift: 15 });
    rest(7.9, 11.6, "sofa", { lift: 15, flip: true });
  }
  for (const [i, j] of freeSeats) rest(i, j, "sofa");
  put("kitchen", 19.2, 1.4, 3.4, 1.3);
  put("fridge", 21.1, 3.0, 1, 1);
  put("water-cooler", 16.4, 1.2, 0.8, 0.8);
  put("sofa", 16.2, 15.8, 3.6, 1.3);
  put("coffee-table", 16.2, 17.6, 2, 1.1);
  put("armchair", 14.0, 17.6, 1.1, 1.1, { flip: true });
  put("bookshelf", 0.8, 8.4, 1, 2.4);
  put("bookshelf", 0.8, 6.0, 1, 2.4);
  put("plant-tall", 20.6, 13.6, 1, 1);
  put("plant-medium", 9.6, 1.4, 0.9, 0.9);
  put("plant-small", 3.0, 19.0, 0.6, 0.6);
  put("armchair", 8.7, 18.4, 1.1, 1.1);
  put("armchair", 7.2, 19.8, 1.1, 1.1, { flip: true });
  put("coffee-table", 8.7, 19.8, 1.4, 0.8);
  put("plant-medium", 6.0, 20.2, 0.9, 0.9);
  put("sideboard", 20.9, 7.6, 0.9, 2.4, { flip: true });
  put("plant-medium", 21.0, 4.6, 0.9, 0.9);
  out.spots.push(
    { room: "hq", kind: "coffee", i: 18.6, j: 3.0 },
    { room: "hq", kind: "coffee", i: 16.6, j: 2.4 },
    { room: "hq", kind: "sofa", i: 15.4, j: 15.95, on: [16.2, 15.8] },
    { room: "hq", kind: "sofa", i: 17.0, j: 15.95, on: [16.2, 15.8] },
    { room: "hq", kind: "door", i: 11, j: 21 },
  );
  for (const i of [15.0, 16.2, 17.4]) rest(i, 15.95, "sofa", { on: [16.2, 15.8] });
  rest(8.7, 18.55, "sofa", { on: [8.7, 18.4] });
  rest(7.2, 19.95, "sofa", { on: [7.2, 19.8], flip: true });
  rest(14.0, 17.75, "sofa", { on: [14.0, 17.6], flip: true });
  rest(17.8, 3.5, "coffee");
  rest(19.4, 3.7, "coffee");
  standSpots(r, out, standing.length).forEach(([i, j], k) => seat(standing[k], i, j, { standing: true }));
}

function standSpots(r, out, n) {
  const busy = out.objects.filter(o => o.room === r.id && !o.flat).map(footprint);
  const near = [...out.seats, ...out.helperSpots].filter(x => x.room === r.id);
  const free = [];
  for (let i = r.i0 + 1.2; i < r.i0 + r.w - 1; i += 0.9)
    for (let j = r.j0 + 1.2; j < r.j0 + r.d - 1; j += 0.9) {
      if (!inRoom(r, i, j, 1) || busy.some(([a, b, c, d]) => i > a - 0.6 && i < c + 0.6 && j > b - 0.6 && j < d + 0.6))
        continue;
      if (near.some(x => Math.hypot(x.i - i, x.j - j) < 1.3)) continue;
      if (
        r.doors.some(d => {
          const [di, dj] = sidePoint(r, d.side, d.at);
          return Math.hypot(di - i, dj - j) < 2.2;
        })
      )
        continue;
      free.push([i, j]);
    }
  const [mi, mj] = [r.i0 + r.w / 2, r.j0 + r.d / 2];
  free.sort((a, b) => Math.hypot(a[0] - mi, a[1] - mj) - Math.hypot(b[0] - mi, b[1] - mj));
  const out2 = [];
  for (const p of free) {
    if (out2.length >= n) break;
    if (out2.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) >= 1.3)) out2.push(p);
  }
  return out2;
}
