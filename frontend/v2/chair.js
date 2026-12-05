// The office chair of v2, drawn in code (it was v1's picture): a five-star base on castors, the gas lift, the seat
// with its cushion, arms on posts, the padded back on a spine from the seat. Black and dark grey, as
// every chair of the office.
//
// It is two whole pieces (boxMesh, stairs.js), each with boxes that never cut into one another:
// - the seat: base, lift, seat, arms; a person sitting on the chair is always drawn after it (see order() in app.js:
//   `seatPiece`, they sit on it);
// - the back: behind the sitter, apart from them along the way they look, so it goes in front of or behind them by
//   the usual order (in front of them seen from behind).
// Sizes in metres in the chair's own frame: u forward (the way the sitter looks), v to the side, z up; all within
// 0.2 m of the middle along u (a desk can stand 0.21 m in front of a chair's middle).
import { boxMesh } from "./stairs.js";

const FRAME = [32, 33, 37], SEAT = [70, 72, 78], CUSHION = [84, 86, 93], BACK = [74, 76, 83], METAL = [120, 124, 132], WHEEL = [22, 22, 25];

// (ci, cj): the chair's middle in tiles; z: the floor under it (tiles); dir: [du, dv] the way its sitter looks, along
// one axis; M: tiles per metre; tint: the mesh back's colour (Аудитория Alan Turing's chairs: orange, burgundy, grey),
// with the mesh's pattern of nested squares on it
export function makeChair(ci, cj, z, dir, M, tint = null) {
  const T = v => v * M;
  const [fx, fy] = dir, sx = -fy, sy = fx;                     // forward and to the side, on the floor
  let boxes = [];
  // a box in the chair's frame (u0..u1 forward, v0..v1 aside, z0..z1 up), turned to the floor's axes
  const B = (u0, u1, v0, v1, z0, z1, rgb) => {
    const xs = [u0 * fx + v0 * sx, u1 * fx + v1 * sx, u0 * fx + v1 * sx, u1 * fx + v0 * sx];
    const ys = [u0 * fy + v0 * sy, u1 * fy + v1 * sy, u0 * fy + v1 * sy, u1 * fy + v0 * sy];
    boxes.push({ b: [ci + T(Math.min(...xs)), cj + T(Math.min(...ys)), ci + T(Math.max(...xs)), cj + T(Math.max(...ys)), z + T(z0), z + T(z1)], rgb });
  };
  const whole = extra => { const p = { ...boxMesh(boxes), ...extra }; boxes = []; return p; };

  // --- the seat piece (few boxes: some hundred chairs are drawn afresh in every frame while the camera turns)
  // the star base as a cross (one bar along, two halves across), the gas lift, the seat, the arms
  B(-0.15, 0.165, -0.016, 0.016, 0.02, 0.07, FRAME);
  B(-0.016, 0.016, 0.016, 0.17, 0.02, 0.07, FRAME);
  B(-0.016, 0.016, -0.17, -0.016, 0.02, 0.07, FRAME);
  B(-0.022, 0.022, -0.022, 0.022, 0.07, 0.42, METAL);
  B(-0.16, 0.19, -0.2, 0.2, 0.42, 0.5, SEAT);
  for (const s of [-1, 1]) {
    const v0 = s > 0 ? 0.2 : -0.23, v1 = s > 0 ? 0.23 : -0.2;
    B(-0.03, 0.01, v0, v1, 0.47, 0.62, FRAME);
    B(-0.11, 0.1, v0 - 0.005, v1 + 0.005, 0.62, 0.65, FRAME);
  }
  const seat = whole({ seatPiece: true, noStroke: true });

  // --- the back piece: the spine up from behind the seat, the padded back leaning back a little and narrowing to its
  // top (three blocks, each a little further back and narrower; all of it behind -0.165, apart from the seat piece)
  B(-0.205, -0.175, -0.03, 0.03, 0.44, 0.55, FRAME);
  const back = tint || BACK, mid = tint ? tint.map(c => Math.min(255, c * 1.1)) : CUSHION;
  B(-0.212, -0.167, -0.19, 0.19, 0.55, 0.72, back);
  B(-0.218, -0.173, -0.185, 0.185, 0.72, 0.88, mid);
  B(-0.225, -0.18, -0.15, 0.15, 0.88, 0.96, back);
  if (tint) {
    // the pattern: two squares one in the other, a little darker, on the face of the back's middle
    const dk = tint.map(c => c * 0.62);
    for (const [w, z0, z1] of [[0.12, 0.735, 0.865], [0.06, 0.765, 0.835]]) {
      B(-0.173, -0.1715, -w, w, z1 - 0.014, z1, dk); B(-0.173, -0.1715, -w, w, z0, z0 + 0.014, dk);
      B(-0.173, -0.1715, -w, -w + 0.014, z0 + 0.014, z1 - 0.014, dk); B(-0.173, -0.1715, w - 0.014, w, z0 + 0.014, z1 - 0.014, dk);
    }
  }
  const backPiece = whole({ noStroke: true });
  return [seat, backPiece];
}

// The gaming chair of Аудитория Vardan Grigoryan (docs/vardan-grigoryan): a Cougar racing seat in dark green leather,
// diamond quilting on the seat and the middle of the back, black side bolsters and wings, the two slots under the
// headrest, padded arms. Two whole pieces as makeChair: the seat (base, lift,
// seat, arms: `seatPiece`, the sitter is drawn after it) and the back, all of it behind u = -0.2.
const G_GREEN = [52, 74, 60], G_DARK = [36, 52, 42], G_QUILT = [78, 104, 86], G_FRAME = [26, 27, 29];
export function makeGamingChair(ci, cj, z, dir, M) {
  const T = v => v * M;
  const [fx, fy] = dir, sx = -fy, sy = fx;
  let boxes = [];
  const B = (u0, u1, v0, v1, z0, z1, rgb) => {
    const xs = [u0 * fx + v0 * sx, u1 * fx + v1 * sx, u0 * fx + v1 * sx, u1 * fx + v0 * sx];
    const ys = [u0 * fy + v0 * sy, u1 * fy + v1 * sy, u0 * fy + v1 * sy, u1 * fy + v0 * sy];
    boxes.push({ b: [ci + T(Math.min(...xs)), cj + T(Math.min(...ys)), ci + T(Math.max(...xs)), cj + T(Math.max(...ys)), z + T(z0), z + T(z1)], rgb });
  };
  const whole = extra => { const p = { ...boxMesh(boxes), ...extra }; boxes = []; return p; };

  // --- the seat: the star base (a cross), the lift, the seat pan with its raised black bolsters, the quilted middle,
  // the arms on their posts
  B(-0.19, 0.2, -0.018, 0.018, 0.02, 0.075, FRAME);
  B(-0.018, 0.018, 0.018, 0.2, 0.02, 0.075, FRAME);
  B(-0.018, 0.018, -0.2, -0.018, 0.02, 0.075, FRAME);
  B(-0.025, 0.025, -0.025, 0.025, 0.075, 0.4, METAL);
  B(-0.19, 0.22, -0.2, 0.2, 0.4, 0.46, G_FRAME);                            // the pan under the cushion
  B(-0.19, 0.22, -0.26, -0.2, 0.4, 0.53, G_DARK);                           // the bolsters
  B(-0.19, 0.22, 0.2, 0.26, 0.4, 0.53, G_DARK);
  B(-0.19, 0.22, -0.2, 0.2, 0.46, 0.5, G_GREEN);                            // the cushion
  for (let u = -0.14; u < 0.2; u += 0.08) B(u, u + 0.012, -0.18, 0.18, 0.5, 0.503, G_QUILT);   // quilting, across
  for (const s of [-1, 1]) {
    const v0 = s > 0 ? 0.27 : -0.31, v1 = s > 0 ? 0.31 : -0.27;
    B(-0.06, -0.02, v0, v1, 0.45, 0.64, FRAME);                             // the arm's post
    B(-0.16, 0.12, v0 - 0.005, v1 + 0.005, 0.64, 0.675, [44, 46, 50]);      // its pad
  }
  const seat = whole({ seatPiece: true, noStroke: true });

  // --- the back: tall, leaning back a little; black wings at its sides, the green middle quilted, the two slots
  // under the headrest
  // (tall and slim, as a racing seat: up to 1.5 m, narrowing to the headrest)
  const blocks = [[0.5, 0.84, 0, 0.26], [0.84, 1.18, 0.014, 0.245], [1.18, 1.5, 0.028, 0.215]];    // [z0, z1, how far back, half width]
  for (const [z0, z1, b, w] of blocks) {
    const ua = -0.3 - b, ub = -0.2 - b;
    B(ua, ub, -w, -0.17, z0, z1, G_DARK);                                  // the wings
    B(ua, ub, 0.17, w, z0, z1, G_DARK);
    B(ua, ub - 0.02, -0.17, 0.17, z0, z1, G_GREEN);                         // the middle (a little back from the wings)
  }
  for (let z = 0.6; z < 1.12; z += 0.09) B(-0.2195, -0.219, -0.16, 0.16, z, z + 0.012, G_QUILT);    // quilting
  for (const s of [-1, 1]) B(-0.2475, -0.247, s > 0 ? 0.05 : -0.12, s > 0 ? 0.12 : -0.05, 1.27, 1.36, [14, 14, 16]);   // the slots
  B(-0.2475, -0.247, -0.04, 0.04, 1.4, 1.45, [120, 124, 130]);           // the badge
  const back = whole({ noStroke: true });
  return [seat, back];
}

// The nesting chair of Аудитория Donald Knuth (docs/donald-knuth): a white frame (the legs, the rails under the seat,
// the arms' posts, the back's uprights; few boxes: two dozen of them are drawn afresh in every frame while the camera
// turns), a grey seat, black arm pads, the back a mesh in a dark rim
// (grey mesh, or black on some of them). Two whole pieces as makeChair: the seat (`seatPiece`, the sitter is drawn
// after it), u -0.16..0.19, and the back, all of it behind u = -0.17.
const N_WHITE = [236, 236, 232], N_SEAT = [150, 150, 152], N_PAD = [30, 30, 33], N_RIM = [64, 66, 72];
export function makeNestChair(ci, cj, z, dir, M, black = false) {
  const T = v => v * M;
  const [fx, fy] = dir, sx = -fy, sy = fx;
  let boxes = [];
  const B = (u0, u1, v0, v1, z0, z1, rgb) => {
    const xs = [u0 * fx + v0 * sx, u1 * fx + v1 * sx, u0 * fx + v1 * sx, u1 * fx + v0 * sx];
    const ys = [u0 * fy + v0 * sy, u1 * fy + v1 * sy, u0 * fy + v1 * sy, u1 * fy + v0 * sy];
    boxes.push({ b: [ci + T(Math.min(...xs)), cj + T(Math.min(...ys)), ci + T(Math.max(...xs)), cj + T(Math.max(...ys)), z + T(z0), z + T(z1)], rgb });
  };
  const whole = extra => { const p = { ...boxMesh(boxes), ...extra }; boxes = []; return p; };

  // --- the seat: the legs, the rails, the seat, the arms' posts and pads
  for (const s of [-1, 1]) {
    const v0 = s > 0 ? 0.185 : -0.215, v1 = v0 + 0.03;
    B(-0.15, -0.125, v0 + 0.005, v1 - 0.005, 0, 0.4, N_WHITE);                                         // the rear leg
    B(0.145, 0.17, v0 + 0.005, v1 - 0.005, 0, 0.4, N_WHITE);                                           // the front leg
    B(-0.16, 0.18, v0, v1, 0.4, 0.43, N_WHITE);                                                        // the rail
    B(-0.06, -0.035, v0 + 0.005, v1 - 0.005, 0.43, 0.62, N_WHITE);                                     // the arm's post
    B(-0.13, 0.1, v0 - 0.008, v1 + 0.008, 0.62, 0.65, N_PAD);                                          // its pad
  }
  B(-0.16, 0.18, -0.185, 0.185, 0.41, 0.48, N_SEAT);                                                    // the seat
  const seat = whole({ seatPiece: true, noStroke: true });

  // --- the back: the white uprights at its sides, the rim, the mesh in it
  for (const s of [-1, 1]) B(-0.215, -0.19, s > 0 ? 0.18 : -0.205, s > 0 ? 0.205 : -0.18, 0.43, 0.88, N_WHITE);
  B(-0.225, -0.2, -0.18, 0.18, 0.52, 0.9, black ? [26, 26, 29] : N_RIM);                               // the rim
  B(-0.2, -0.19, -0.15, 0.15, 0.55, 0.87, black ? [40, 40, 44] : [172, 174, 178]);                     // the mesh
  const back = whole({ noStroke: true });
  return [seat, back];
}

// The cantilever chair of Аудитория Proxima (docs/proxima): a silver tube bent into a sled on the floor and up at the
// front under the seat, a grey seat, white arms, the back a white shell with a grey panel in it and a grey rim on top.
// Two whole pieces as makeChair: the seat (`seatPiece`), u -0.16..0.21, and the back, all of it behind u = -0.17.
const C_TUBE = [196, 198, 204], C_WHITE = [238, 238, 236], C_GREY = [146, 148, 152];
export function makeCantileverChair(ci, cj, z, dir, M, black = false) {
  // (black: Sirius's chairs, the tubes, the shell and the mesh all black)
  const TUBE = black ? [34, 34, 37] : C_TUBE, SHELL = black ? [28, 28, 31] : C_WHITE, PAD = black ? [44, 44, 48] : C_GREY;
  const T = v => v * M;
  const [fx, fy] = dir, sx = -fy, sy = fx;
  let boxes = [];
  const B = (u0, u1, v0, v1, z0, z1, rgb) => {
    const xs = [u0 * fx + v0 * sx, u1 * fx + v1 * sx, u0 * fx + v1 * sx, u1 * fx + v0 * sx];
    const ys = [u0 * fy + v0 * sy, u1 * fy + v1 * sy, u0 * fy + v1 * sy, u1 * fy + v0 * sy];
    boxes.push({ b: [ci + T(Math.min(...xs)), cj + T(Math.min(...ys)), ci + T(Math.max(...xs)), cj + T(Math.max(...ys)), z + T(z0), z + T(z1)], rgb });
  };
  const whole = extra => { const p = { ...boxMesh(boxes), ...extra }; boxes = []; return p; };
  // --- the seat: the sled (the tubes on the floor, the bar across at the front), the tubes up at the front, the seat,
  // the arms on their posts
  for (const s of [-1, 1]) {
    const v0 = s > 0 ? 0.19 : -0.215, v1 = v0 + 0.025;
    B(-0.155, 0.18, v0, v1, 0, 0.025, TUBE);
    B(0.15, 0.175, v0, v1, 0.025, 0.38, TUBE);                                                       // up at the front
    B(-0.12, 0.15, v0, v1, 0.355, 0.38, TUBE);                                                       // back under the seat
    B(-0.08, -0.055, v0, v1, 0.47, 0.6, SHELL);                                                      // the arm's post
    B(-0.13, 0.08, v0 - 0.005, v1 + 0.005, 0.6, 0.63, SHELL);                                        // the arm
  }
  B(0.18, 0.205, -0.215, 0.215, 0, 0.025, TUBE);                                                     // the bar across
  B(-0.15, 0.17, -0.19, 0.19, 0.38, 0.4, SHELL);                                                     // the seat's shell
  B(-0.15, 0.17, -0.19, 0.19, 0.4, 0.47, PAD);                                                      // the seat
  const seat = whole({ seatPiece: true, noStroke: true });
  // --- the back: the white shell, the grey panel in it (towards the sitter), the grey rim on top
  B(-0.23, -0.185, -0.2, 0.2, 0.42, 0.95, SHELL);
  B(-0.185, -0.175, -0.15, 0.15, 0.56, 0.9, PAD);
  B(-0.232, -0.183, -0.18, 0.18, 0.95, 0.975, PAD);
  const back = whole({ noStroke: true });
  return [seat, back];
}

// The kitchen's shell chairs (docs/kitchen): a moulded plastic shell, white or black, on thin chrome legs; high: the bar
// stool of the white bar table (the shell on a chrome sled, a bar to rest the feet on, a low back). Two whole pieces as
// makeChair: the seat (`seatPiece`), u -0.16..0.19, and the back, all of it behind u = -0.17.
const S_CHROME = [196, 198, 204];
export function makeShellChair(ci, cj, z, dir, M, rgb = [240, 240, 238], high = false) {
  const T = v => v * M;
  const [fx, fy] = dir, sx = -fy, sy = fx;
  let boxes = [];
  const B = (u0, u1, v0, v1, z0, z1, c) => {
    const xs = [u0 * fx + v0 * sx, u1 * fx + v1 * sx, u0 * fx + v1 * sx, u1 * fx + v0 * sx];
    const ys = [u0 * fy + v0 * sy, u1 * fy + v1 * sy, u0 * fy + v1 * sy, u1 * fy + v0 * sy];
    boxes.push({ b: [ci + T(Math.min(...xs)), cj + T(Math.min(...ys)), ci + T(Math.max(...xs)), cj + T(Math.max(...ys)), z + T(z0), z + T(z1)], rgb: c });
  };
  const whole = extra => { const p = { ...boxMesh(boxes), ...extra }; boxes = []; return p; };
  const sh = rgb.map(c => c * 0.86), h = high ? 0.72 : 0.43;
  if (high) {
    for (const s of [-1, 1]) {
      const v0 = s > 0 ? 0.17 : -0.19, v1 = v0 + 0.02;
      B(-0.15, 0.17, v0, v1, 0, 0.02, S_CHROME);                                                     // the sled's runner
      for (const u of [-0.14, 0.14]) B(u, u + 0.02, v0, v1, 0.02, h, S_CHROME);                       // its uprights
    }
    B(0.14, 0.16, -0.17, 0.17, 0.28, 0.3, S_CHROME);                                                  // the bar for the feet
  } else {
    for (const u of [-0.14, 0.13]) for (const v of [-0.18, 0.16]) B(u, u + 0.02, v, v + 0.02, 0, h, S_CHROME);   // the legs
  }
  B(-0.16, 0.18, -0.2, 0.2, h, h + 0.04, rgb);                                                        // the shell's seat
  B(-0.16, 0.16, -0.18, 0.18, h + 0.04, h + 0.05, sh);                                                // its dip
  const seat = whole({ seatPiece: true, noStroke: true });
  // the back: rising from the seat's back edge, a little wider at the top (the stool's lower)
  const top = high ? 0.2 : 0.42;
  B(-0.205, -0.17, -0.19, 0.19, h + 0.02, h + top * 0.55, rgb);
  B(-0.215, -0.175, -0.21, 0.21, h + top * 0.55, h + top, rgb);
  const back = whole({ noStroke: true });
  return [seat, back];
}

// The hallway bay's chairs (docs/2nd-floor): a dark grey upholstered shell, its back curving round, on two oak
// A-frames (two legs leaning together under the seat's side, a bar across them). Two whole pieces as makeChair: the
// seat (`seatPiece`), u -0.16..0.2, and the back, all of it behind u = -0.17.
const A_OAK = [196, 138, 74], A_SHELL = [58, 60, 66], A_PAD = [72, 74, 80];
export function makeAFrameChair(ci, cj, z, dir, M) {
  const T = v => v * M;
  const [fx, fy] = dir, sx = -fy, sy = fx;
  let boxes = [];
  const B = (u0, u1, v0, v1, z0, z1, c) => {
    const xs = [u0 * fx + v0 * sx, u1 * fx + v1 * sx, u0 * fx + v1 * sx, u1 * fx + v0 * sx];
    const ys = [u0 * fy + v0 * sy, u1 * fy + v1 * sy, u0 * fy + v1 * sy, u1 * fy + v0 * sy];
    boxes.push({ b: [ci + T(Math.min(...xs)), cj + T(Math.min(...ys)), ci + T(Math.max(...xs)), cj + T(Math.max(...ys)), z + T(z0), z + T(z1)], rgb: c });
  };
  const whole = extra => { const p = { ...boxMesh(boxes), ...extra }; boxes = []; return p; };
  // --- the seat: the A-frames (each leg in steps up its slant), the bar across each, the rail under the seat's side,
  // the shell and its cushion
  const n = 6, step = 0.42 / n;
  for (const s of [-1, 1]) {
    const v0 = s > 0 ? 0.18 : -0.215, v1 = v0 + 0.035;
    for (let k = 0; k < n; k++) {
      const front = 0.15 - k * 0.02, back = -0.14 + k * 0.018;
      B(front - 0.02, front + 0.02, v0, v1, k * step, (k + 1) * step, A_OAK);
      B(back - 0.02, back + 0.02, v0, v1, k * step, (k + 1) * step, A_OAK);
    }
    B(-0.104 + 0.02, 0.11 - 0.02, v0, v1, 0.15, 0.18, A_OAK);                                         // the bar across
    B(-0.08, 0.1, v0, v1, 0.42, 0.45, A_OAK);                                                          // the rail
  }
  B(-0.16, 0.2, -0.235, 0.235, 0.45, 0.47, A_SHELL);
  B(-0.15, 0.19, -0.22, 0.22, 0.47, 0.5, A_PAD);
  const seat = whole({ seatPiece: true, noStroke: true });
  // --- the back: the shell curving round (its middle further back and higher), the padding towards the sitter
  B(-0.235, -0.205, -0.15, 0.15, 0.47, 0.8, A_SHELL);
  for (const s of [-1, 1]) B(-0.215, -0.185, s > 0 ? 0.15 : -0.245, s > 0 ? 0.245 : -0.15, 0.47, 0.75, A_SHELL);
  B(-0.205, -0.19, -0.14, 0.14, 0.52, 0.77, A_PAD);
  const back = whole({ noStroke: true });
  return [seat, back];
}
