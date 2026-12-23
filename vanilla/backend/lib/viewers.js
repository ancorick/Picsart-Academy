// Who is looking at the map now: a dot each on the others' maps, and how many they are. A browser with the map open
// keeps a WebSocket to /api/live and says where on which floor it looks (the pointer on a computer, the middle of the
// screen on a phone); the service passes that on to the others on that floor, a few times a second, and tells
// everybody how many are connected.
//
// Nobody is known here. A connection gets a random number for as long as it lasts (the others colour its dot by it),
// and has a floor and a point on it, nothing else: no name, no account, no cookie, and the address it came from is
// never read. All of it is in memory only: nothing is written to the disk or to the log, and it is gone when the
// connection ends.
//
// From a browser to here (JSON, 256 bytes at most):
//   { t: "at", f, x, y }   where it looks: floor 1 or 2 (0: nowhere, both floors shown at once), the floor's tiles
//   { t: "eye", on }       false: it neither shows itself nor is told of the others (it is still counted); true: again
// From here to a browser:
//   { t: "hi", id, n }     at the start: its own number, how many are connected
//   { t: "n", n }          how many are connected, when that changes
//   { t: "at", f, l: [[id, x, y], …] }  where those on floor f, its own, look now: all of them when it comes to the
//                          floor, those who moved after that
//   { t: "gone", id }      that one left the floor (or the map, or hid)
//
// Kept from harm without knowing anybody: only pages of the sites allowed to read the service (CORS_ORIGINS, and
// localhost) are let in; no more than `max` at once (VIEWERS_MAX, 200; 0: nobody, the whole thing off); a connection
// may say 8 things a second, the rest is dropped, and one that keeps flooding, or sends what is not this, is closed.
// What one connection can make the service do for the others is kept small as well: it changes floors once a second
// at most (a change asked sooner waits its turn), how many are connected is told three times a second at most, and
// one that does not read what it is sent (64 KB waiting) is let go, so nothing piles up in memory for it.
import { WebSocketServer } from "ws";
import { randomInt } from "node:crypto";

const RATE = 8, // messages a second from one connection
  BURST = 12,
  FLOOD = 60, // messages over the rate in a row: closed
  FAR = 500, // tiles: no floor is that large
  FLOOR_MS = 1000, // between two changes of floor by one connection
  UNREAD = 64 * 1024; // bytes waiting to be read by a connection: more, and it is let go

/**
 * @param {import("node:http").Server} server
 * @param {object} how
 * @param {(origin: string | undefined) => boolean} how.allowed  may a page of this site connect?
 * @param {number} [how.max]
 * @param {string} [how.path]
 * @param {number} [how.tickMs]  how often the points that moved are passed on
 * @param {number} [how.beatMs]  how often a connection is asked whether it is still there
 */
export function attachViewers(server, { allowed, max = 200, path = "/api/live", tickMs = 300, beatMs = 30_000 }) {
  // (closeTimeout: one closed from here is read for a second more, not for half a minute)
  const wss = new WebSocketServer({ noServer: true, maxPayload: 256, perMessageDeflate: false, closeTimeout: 1000 });
  /** @type {Set<any>} */
  const all = new Set();
  const say = (c, m) => {
    if (c.ws.readyState !== 1) return;
    if (c.ws.bufferedAmount > UNREAD) return c.ws.terminate();
    c.ws.send(typeof m === "string" ? m : JSON.stringify(m));
  };
  const onFloor = (f, but) => [...all].filter(c => c !== but && c.f === f && !c.hidden);
  // how many they are, to all: at once, or, told a moment ago, once that moment is over (many coming and going at
  // once are one telling, not one each)
  let toldAt = 0,
    /** @type {any} */
    later = null;
  const count = () => {
    if (later) return;
    const wait = toldAt + tickMs - Date.now();
    if (wait > 0) {
      later = setTimeout(() => {
        later = null;
        count();
      }, wait);
      later.unref();
      return;
    }
    toldAt = Date.now();
    const m = JSON.stringify({ t: "n", n: all.size });
    for (const c of all) say(c, m);
  };
  // it is no longer where it was: those there are told
  const drop = c => {
    if (!c.shown) return;
    c.shown = false;
    c.moved = false;
    const m = JSON.stringify({ t: "gone", id: c.id });
    for (const o of onFloor(c.f, c)) say(o, m);
  };
  // it looks at this point of this floor now
  const place = (c, f, x, y) => {
    c.next = null;
    if (f !== c.f) {
      drop(c);
      c.f = f;
      c.came = Date.now();
      // (come to a floor: where the others on it are)
      const l = onFloor(f, c)
        .filter(o => o.shown)
        .map(o => [o.id, o.x, o.y]);
      if (f && l.length) say(c, { t: "at", f, l });
    }
    if (!f) return;
    c.x = Math.round(x * 10) / 10;
    c.y = Math.round(y * 10) / 10;
    c.shown = c.moved = true;
  };

  server.on("upgrade", (req, socket, head) => {
    const refuse = (code, text) => {
      socket.write(`HTTP/1.1 ${code} ${text}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
      socket.destroy();
    };
    let at = "";
    try {
      at = new URL(req.url || "", "http://x").pathname;
    } catch {
      /* not an address */
    }
    if (at !== path || !max) return refuse(404, "Not Found");
    if (!allowed(req.headers.origin)) return refuse(403, "Forbidden");
    if (all.size >= max) return refuse(503, "Service Unavailable");
    wss.handleUpgrade(req, socket, head, join);
  });

  function join(ws) {
    const c = {
      ws,
      id: randomInt(1, 2 ** 31),
      f: 0,
      x: 0,
      y: 0,
      came: 0, // when it came to its floor
      /** @type {[number, number, number] | null} the floor it asked for too soon after the last one, and its point there */
      next: null,
      shown: false, // the others on its floor have its dot
      moved: false, // … and are to be told where it is now
      hidden: false,
      tokens: BURST,
      at: Date.now(),
      over: 0,
      alive: true,
    };
    all.add(c);
    say(c, { t: "hi", id: c.id, n: all.size });
    count();
    ws.on("pong", () => (c.alive = true));
    ws.on("error", () => {});
    ws.on("close", () => {
      drop(c);
      all.delete(c);
      count();
    });
    ws.on("message", (data, binary) => {
      if (binary) return ws.close(1003);
      const now = Date.now();
      c.tokens = Math.min(BURST, c.tokens + ((now - c.at) * RATE) / 1000);
      c.at = now;
      if (c.tokens < 1) {
        if (++c.over > FLOOD) ws.close(1008);
        return;
      }
      c.tokens -= 1;
      c.over = 0;
      let m;
      try {
        m = JSON.parse(String(data));
      } catch {
        return ws.close(1007);
      }
      if (!m || typeof m !== "object") return ws.close(1007);
      if (m.t === "eye") {
        if (m.on === true) c.hidden = false;
        else if (!c.hidden) {
          drop(c);
          c.hidden = true;
          c.f = 0;
          c.next = null;
        }
        return;
      }
      if (m.t !== "at" || c.hidden) return;
      const { f, x, y } = m;
      if (
        ![0, 1, 2].includes(f) ||
        !Number.isFinite(x) ||
        !Number.isFinite(y) ||
        Math.abs(x) > FAR ||
        Math.abs(y) > FAR
      )
        return;
      // (another floor too soon after the last change: once its second is over, at the next passing on)
      if (f !== c.f && now - c.came < FLOOR_MS) c.next = [f, x, y];
      else place(c, f, x, y);
    });
  }

  // those who moved since the last time, to the others on their floor (one alone is not told of itself)
  const tick = setInterval(() => {
    const now = Date.now();
    for (const c of all) if (c.next && now - c.came >= FLOOR_MS) place(c, ...c.next);
    for (const f of [1, 2]) {
      const there = onFloor(f, null),
        movers = there.filter(c => c.moved);
      if (!movers.length) continue;
      for (const c of movers) c.moved = false;
      if (there.length < 2) continue;
      const m = JSON.stringify({ t: "at", f, l: movers.map(c => [c.id, c.x, c.y]) });
      for (const c of there) if (movers.length > 1 || c !== movers[0]) say(c, m);
    }
  }, tickMs);
  // (a connection that went without saying so, a phone out of reach: found and let go)
  const beat = setInterval(() => {
    for (const c of all) {
      if (!c.alive) {
        c.ws.terminate();
        continue;
      }
      c.alive = false;
      c.ws.ping();
    }
  }, beatMs);
  tick.unref();
  beat.unref();
  return {
    get count() {
      return all.size;
    },
    close() {
      clearInterval(tick);
      clearInterval(beat);
      clearTimeout(later);
      for (const c of all) c.ws.terminate();
      wss.close();
    },
  };
}
