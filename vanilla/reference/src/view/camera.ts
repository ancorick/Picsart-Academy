// @ts-nocheck
// The camera of v2's map (app.js): where it looks (cam: the screen's middle in camera space, the zoom, the turn), and how
// it moves: a flight to a place (fitView, flyTo), smooth zoom round a point (zoomAt), a turn (turn), the glide after a
// drag, the arrow keys (keys), keeping the whole floor in view while it turns (follow), keeping a person in view (track).
// env: { W, H, view } (getters: the screen's size, the shapes for the turn now, with their box bb); HUD: the buttons'
// height at the bottom; Z_MAX; px, unproject, setTurn: the projection for the floor shown.
// rubber (FEATURES.rubberEdge): the floor's edge gives under the hand, more stiffly the further it is pulled, and the
// camera comes back to the edge by itself when let go, slowing as it comes, never past it; the glide after a throw is
// longer. calm(): the visitor asked for less motion: the edge is a wall again and nothing glides.
// cover(px) (a phone's sheets, sheet.js): so much of the screen's bottom is under a sheet. The camera then looks at the
// middle of what is left above it: the view goes up by half of that as the sheet comes and back down as it goes, and a
// flight to a room or a person, the whole floor fitted, a person kept in view all aim at that middle. The floor's box
// is that much longer at the bottom meanwhile, so that its last rooms come up over the sheet too.
export function createCamera(cam, env, { HUD, Z_MAX, px, unproject, setTurn, rubber = false, calm = () => false }) {
  const clampZ = z => Math.max(minZ(), Math.min(Z_MAX, z));
  const minZ = () => (fitZ() || 0.2) * 0.6;
  function fitZ() {
    if (!env.view) return 0;
    const [x0, y0, x1, y1] = env.view.bb;
    return Math.min((env.W - 60) / (x1 - x0), (env.H - HUD - 50) / (y1 - y0));
  }
  // The zoom the map opens at and the "whole floor" button brings: the whole floor; on a phone held upright closer in
  // (up to 3.2 times the whole floor's zoom, the floor filling most of the height: fitted by its width it was a small strip in
  // the middle of a tall screen). Its sides are then off the screen, a drag away; pinching out still shows it all.
  function homeZ() {
    const z = fitZ();
    // (whole: what is shown is to be seen all of it, on a phone too: both floors at once, both.js)
    if (!z || env.view.whole || !(env.W < 700 && env.H > env.W * 1.2)) return z;
    const [, y0, , y1] = env.view.bb;
    return Math.max(z, Math.min(z * 3.2, (1.8 * (env.H - HUD - 50)) / (y1 - y0), Z_MAX));
  }
  // keep some of the floor on screen
  let cover = 0, // px of the screen's bottom under a sheet
    lift = 0; // px the view is up by for it now: half of the cover, come to gently
  // the floor's box the camera stays in
  const box = () => {
    const [x0, y0, x1, y1] = env.view.bb;
    return [x0, y0, x1, y1 + lift / cam.z];
  };
  function clampCam() {
    if (!env.view || slack) return; // (slack: pulled past the edge by the hand, on its way back by itself, below)
    const [x0, y0, x1, y1] = box();
    cam.x = Math.max(x0, Math.min(x1, cam.x));
    cam.y = Math.max(y0, Math.min(y1, cam.y));
  }
  // The rubber edge. The hand moves the camera by (dx, dy) of camera space: inside the floor's box all of it; past an
  // edge a part of it only, the smaller the further out the camera is already (a drag past the edge shows 0.55 of
  // itself at first and less and less after, never more than `span`, the screen's own size, in all: the curve of a
  // phone's lists). Back towards the floor the same way, so the hand's place on the floor is the one it left.
  const GIVE = 0.55;
  let slack = false, // the camera is past the edge, or may be: clampCam leaves it, back() brings it home
    held = false; // a hand is on the map
  const past = (v, lo, hi) => (v < lo ? v - lo : v > hi ? v - hi : 0);
  function give(v, d, lo, hi, span) {
    const out = past(v, lo, hi),
      k = Math.max(1e-6, GIVE * (1 - Math.min(1, Math.abs(out) / span)) ** 2);
    if (!out) {
      // inside: at full length as far as the edge ahead, what is left of the move past it
      const room = d > 0 ? hi - v : lo - v;
      return Math.abs(d) <= Math.abs(room) ? v + d : v + room + (d - room) * GIVE;
    }
    if (out * d > 0) return v + d * k; // further out
    // back in: as stiff as it was on the way out, as far as the edge; what is left of the move inside
    const need = -out / k;
    return Math.abs(d) <= Math.abs(need) ? v + d * k : give(v - out, d - need, lo, hi, span);
  }
  function pull(dx, dy) {
    if (!env.view) return;
    if (!rubber || calm()) {
      cam.x += dx;
      cam.y += dy;
      return clampCam();
    }
    const [x0, y0, x1, y1] = box();
    cam.x = give(cam.x, dx, x0, x1, env.W / cam.z);
    cam.y = give(cam.y, dy, y0, y1, env.H / cam.z);
    slack = !!(past(cam.x, x0, x1) || past(cam.y, y0, y1));
  }
  // let go past the edge (or thrown past it): home to the edge, each frame a part of what is left, so it slows as it
  // arrives and stops on the edge
  function back(dt) {
    if (!slack || !env.view) return;
    const [x0, y0, x1, y1] = box(),
      ox = past(cam.x, x0, x1),
      oy = past(cam.y, y0, y1);
    if (held) return;
    if (Math.abs(ox) * cam.z < 0.5 && Math.abs(oy) * cam.z < 0.5 && !glide) {
      slack = false;
      return clampCam();
    }
    const k = 1 - Math.exp(-dt / 0.11);
    cam.x -= ox * k;
    cam.y -= oy * k;
  }
  let fly = null,
    zoomTo = null,
    glide = null,
    follow = false; // follow: keep the whole floor in view while turning
  function fitView(now = false) {
    if (!env.view) return;
    const [x0, y0, x1, y1] = env.view.bb,
      z = homeZ(),
      to = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 + (HUD / 2 - 10) / z, z };
    zoomTo = null;
    glide = null;
    follow = false;
    slack = false;
    if (now) {
      fly = null;
      Object.assign(cam, to);
      cam.y += lift / cam.z;
      return;
    }
    fly = { from: { x: cam.x, y: cam.y - lift / cam.z, z: cam.z }, to, t: 0 };
  }
  // zoom smoothly round a point on the screen: the floor under it stays under it
  function zoomAt(f, sx, sy) {
    fly = null;
    follow = false;
    const z = clampZ((zoomTo ? zoomTo.z : cam.z) * f);
    zoomTo = { z, sx, sy, wx: cam.x + (sx - env.W / 2) / cam.z, wy: cam.y + (sy - env.H / 2) / cam.z };
  }
  // turning keeps the floor at the middle of the screen where it is
  function turn(k) {
    // looking at the whole floor: it stays fitted while it turns; closer in: the middle of the screen stays put
    if (!follow) follow = !zoomTo && cam.z <= fitZ() * 1.1;
    cam.aTo += (k * Math.PI) / 2;
    fly = null;
    glide = null;
  }
  // The hand turns the map (two fingers, input.js): the turn is where the hand has it, the floor under the point (sx, sy)
  // of the screen staying under it, and where it is turning to the quarter nearest to that; let go (untwist), the turn
  // goes on to that quarter as one by the buttons does.
  const QUARTER = Math.PI / 2;
  let twisting = false;
  function twist(a, sx, sy) {
    twisting = true;
    fly = null;
    glide = null;
    zoomTo = null;
    follow = false;
    track = null;
    const dx = (sx - env.W / 2) / cam.z,
      dy = (sy - env.H / 2) / cam.z;
    setTurn(cam.a);
    const [wx, wy] = unproject(cam.x + dx, cam.y + dy);
    cam.a = a;
    cam.aTo = Math.round(a / QUARTER) * QUARTER;
    setTurn(a);
    const [x, y] = px(wx, wy, 0);
    cam.x = x - dx;
    cam.y = y - dy;
  }
  const ease = t => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  const keys = new Set();
  function moveCamera(dt) {
    // (a sheet come or gone: the view up or down with it, all at once for one who asked for less motion)
    const up = cover / 2 - lift;
    if (up) {
      const step = calm() || Math.abs(up) < 0.5 ? up : up * (1 - Math.exp(-dt / 0.09));
      lift += step;
      if (!fly) cam.y += step / cam.z;
      // (a zoom on its way holds a point of the floor under a point of the screen: that point goes up with the view)
      if (zoomTo) zoomTo.sy -= step;
    }
    if (twisting) {
      // (the hand has the turn)
    } else if (cam.a !== cam.aTo && follow) {
      cam.a += (cam.aTo - cam.a) * Math.min(1, dt * 8);
      if (Math.abs(cam.aTo - cam.a) < 0.003) cam.a = cam.aTo;
    } else if (cam.a !== cam.aTo) {
      // the floor point at the middle of the screen stays there while the camera turns
      setTurn(cam.a);
      const [wx, wy] = unproject(cam.x, cam.y);
      cam.a += (cam.aTo - cam.a) * Math.min(1, dt * 8);
      if (Math.abs(cam.aTo - cam.a) < 0.003) cam.a = cam.aTo;
      setTurn(cam.a);
      [cam.x, cam.y] = px(wx, wy, 0);
      if (zoomTo) {
        zoomTo.wx = cam.x + (zoomTo.sx - env.W / 2) / cam.z;
        zoomTo.wy = cam.y + (zoomTo.sy - env.H / 2) / cam.z;
      }
    }
    if (fly) {
      fly.t = Math.min(1, fly.t + dt / 0.55);
      const e = ease(fly.t);
      for (const k of ["x", "y", "z"]) cam[k] = fly.from[k] + (fly.to[k] - fly.from[k]) * e;
      cam.y += lift / cam.z; // (a flight's ends are where the camera would look with no sheet: over one, that much up)
      if (fly.t >= 1) fly = null;
      return;
    }
    if (zoomTo) {
      const k = 1 - Math.exp(-dt * 14);
      cam.z = Math.exp(Math.log(cam.z) + (Math.log(zoomTo.z) - Math.log(cam.z)) * k);
      if (Math.abs(cam.z / zoomTo.z - 1) < 0.002) cam.z = zoomTo.z;
      cam.x = zoomTo.wx - (zoomTo.sx - env.W / 2) / cam.z;
      cam.y = zoomTo.wy - (zoomTo.sy - env.H / 2) / cam.z;
      if (cam.z === zoomTo.z) zoomTo = null;
    }
    if (glide) {
      cam.x -= (glide.vx * dt) / cam.z;
      cam.y -= (glide.vy * dt) / cam.z;
      // (the rubber edge: the glide goes on for longer, and what of it runs past the edge dies there at once: the
      // camera goes a little past and comes home, back())
      let k = Math.exp(-dt / (glide.soft ? 0.4 : 0.25));
      if (glide.soft && env.view) {
        const [x0, y0, x1, y1] = box();
        if (past(cam.x, x0, x1) || past(cam.y, y0, y1)) k = Math.exp(-dt / 0.045);
      }
      glide.vx *= k;
      glide.vy *= k;
      if (Math.hypot(glide.vx, glide.vy) < 8) glide = null;
    }
    if (keys.size) {
      // arrows / WASD: pan at a steady speed on screen
      const sp = (700 * dt) / cam.z;
      if (keys.has("left")) cam.x -= sp;
      if (keys.has("right")) cam.x += sp;
      if (keys.has("up")) cam.y -= sp;
      if (keys.has("down")) cam.y += sp;
      zoomTo = null;
    }
    back(dt);
    clampCam();
  }
  // After the view of a frame is made: the whole floor kept in view while it turns (follow), a person kept in view
  // (track: a function giving their point in camera space, or null when they are gone from the floor shown).
  let track = null;
  function settle(dt) {
    if (follow) {
      // ease towards the fit of the floor as it is turned this frame
      const [x0, y0, x1, y1] = env.view.bb,
        z = fitZ(),
        k = Math.min(1, dt * 10);
      cam.z += (z - cam.z) * k;
      cam.x += ((x0 + x1) / 2 - cam.x) * k;
      cam.y += ((y0 + y1) / 2 + (HUD / 2 - 10 + lift) / z - cam.y) * k;
      if (cam.a === cam.aTo && Math.abs(cam.z / z - 1) < 0.002) follow = false;
    }
    if (track && !fly) {
      const p = track();
      if (!p) {
        track = null;
        return;
      }
      const k = Math.min(1, dt * 4);
      cam.x += (p[0] - cam.x) * k;
      cam.y += (p[1] + lift / cam.z - cam.y) * k;
    }
  }
  // a flight to a point of camera space at a zoom (to: { x, y, z }); then (follow) kept on a person
  function flyTo(to, keep = null) {
    zoomTo = null;
    glide = null;
    follow = false;
    slack = false;
    track = keep;
    fly = { from: { x: cam.x, y: cam.y - lift / cam.z, z: cam.z }, to: { ...to, z: clampZ(to.z) }, t: 0 };
  }
  return {
    clampZ,
    minZ,
    fitZ,
    homeZ,
    clampCam,
    fitView,
    zoomAt,
    turn,
    keys,
    settle,
    flyTo,
    move: moveCamera,
    // the hand takes over (a drag, a pinch, the admin panel): whatever the camera was doing stops
    stop() {
      fly = null;
      glide = null;
      zoomTo = null;
      follow = false;
      track = null;
    },
    // the hand on the map and off it (input.js): while it is on, the camera past the edge stays where the hand has it
    hold(on) {
      held = on;
    },
    // the hand moves the camera by this much of camera space (a drag): the edge gives, above
    pull,
    // the hand turns the map, and lets it go
    twist,
    untwist() {
      twisting = false;
    },
    // so much of the screen's bottom is under a sheet (0: none)
    cover(px) {
      cover = Math.max(0, px);
    },
    get covered() {
      return cover;
    },
    // the arrow keys: the same, but a zoom going on goes on
    stopPan() {
      fly = null;
      glide = null;
      follow = false;
      track = null;
    },
    glide(vx, vy) {
      if (rubber && calm()) return; // (less motion asked for: let go, the map stays where it is)
      glide = { vx, vy, soft: rubber };
      if (rubber) slack = true;
    },
    get following() {
      return follow;
    },
    get tracking() {
      return !!track;
    },
  };
}
