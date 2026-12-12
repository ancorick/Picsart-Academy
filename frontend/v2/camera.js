// The camera of v2's map (app.js): where it looks (cam: the screen's middle in camera space, the zoom, the turn), and how
// it moves: a flight to a place (fitView, flyTo), smooth zoom round a point (zoomAt), a turn (turn), the glide after a
// drag, the arrow keys (keys), keeping the whole floor in view while it turns (follow), keeping a person in view (track).
// env: { W, H, view } (getters: the screen's size, the shapes for the turn now, with their box bb); HUD: the buttons'
// height at the bottom; Z_MAX; px, unproject, setTurn: the projection for the floor shown.
export function createCamera(cam, env, { HUD, Z_MAX, px, unproject, setTurn }) {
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
  function clampCam() {
    if (!env.view) return;
    const [x0, y0, x1, y1] = env.view.bb;
    cam.x = Math.max(x0, Math.min(x1, cam.x));
    cam.y = Math.max(y0, Math.min(y1, cam.y));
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
    if (now) {
      fly = null;
      Object.assign(cam, to);
      return;
    }
    fly = { from: { x: cam.x, y: cam.y, z: cam.z }, to, t: 0 };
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
  const ease = t => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  const keys = new Set();
  function moveCamera(dt) {
    if (cam.a !== cam.aTo && follow) {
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
      const k = Math.exp(-dt / 0.25);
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
      cam.y += ((y0 + y1) / 2 + (HUD / 2 - 10) / z - cam.y) * k;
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
      cam.y += (p[1] - cam.y) * k;
    }
  }
  // a flight to a point of camera space at a zoom (to: { x, y, z }); then (follow) kept on a person
  function flyTo(to, keep = null) {
    zoomTo = null;
    glide = null;
    follow = false;
    track = keep;
    fly = { from: { x: cam.x, y: cam.y, z: cam.z }, to: { ...to, z: clampZ(to.z) }, t: 0 };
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
    // the arrow keys: the same, but a zoom going on goes on
    stopPan() {
      fly = null;
      glide = null;
      follow = false;
      track = null;
    },
    glide(vx, vy) {
      glide = { vx, vy };
    },
    get following() {
      return follow;
    },
    get tracking() {
      return !!track;
    },
  };
}
