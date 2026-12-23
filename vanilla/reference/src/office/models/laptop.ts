// @ts-nocheck
// The office's laptop, the same everywhere in v2: a MacBook (13", 30.4 x 21.5 cm), open, as boxes in metres.
// - the aluminium base, 1.4 cm thick;
// - the keyboard: five rows of black keys sunk in the aluminium (its gaps between the rows), from just in front of the
//   hinge towards the person; the big glass trackpad in front of it;
// - the lid up at the hinge on the base's far edge (seen from behind its aluminium back and the white logo); on its
//   face towards the person the black bezel and the lit screen in it.
// Every laptop is part of one whole object (the desk it stands on, boxMesh): its boxes never cut into one another
// (the lid stands just past the base's edge, the bezel and the screen on its face, the keys and the pad on the base).

export const MACBOOK = { W: 0.304, D: 0.215, base: 0.014, lid: 0.205 };
const ALU = [196, 200, 207],
  ALU_LID = [204, 208, 214],
  KEYS = [28, 29, 32],
  PAD = [176, 180, 187],
  BEZEL = [14, 14, 16],
  SCREEN = [62, 92, 132],
  LOGO = [238, 239, 242];

// B(x0, x1, y0, y1, z0, z1, rgb, extra): the file's box maker (metres). (cx, cy): the base's middle, z: the table's
// top; lid: the side the lid is on, away from the person ("n", "s", "e", "w"); extra: put on every box (the lap).
export function macbook(B, cx, cy, z, lid, extra = {}) {
  const { W, D } = MACBOOK,
    f = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[lid] || [0, -1];
  // a box from (u0..u1 towards the lid, v0..v1 across it, z0..z1)
  // (role: "front" the bezel and the screen, seen only from the person's side; "back" the logo, only from behind)
  const R = (u0, u1, v0, v1, z0, z1, rgb, role) => {
    const xs = f[0] ? [cx + f[0] * u0, cx + f[0] * u1] : [cx + v0, cx + v1];
    const ys = f[1] ? [cy + f[1] * u0, cy + f[1] * u1] : [cy + v0, cy + v1];
    B(
      Math.min(...xs),
      Math.max(...xs),
      Math.min(...ys),
      Math.max(...ys),
      z0,
      z1,
      rgb,
      role ? { ...extra, role } : extra,
    );
  };
  const h = D / 2,
    top = z + MACBOOK.base;
  R(-h, h, -W / 2, W / 2, z, top, ALU); // the base
  // the keys: four rows, the narrower function row by the hinge
  const rows = [
    [h - 0.028, h - 0.018],
    [h - 0.05, h - 0.032],
    [h - 0.072, h - 0.054],
    [h - 0.094, h - 0.076],
    [h - 0.116, h - 0.098],
  ];
  for (const [u0, u1] of rows) R(u0, u1, -0.128, 0.128, top, top + 0.0012, KEYS);
  R(-h + 0.012, h - 0.124, -0.066, 0.066, top, top + 0.0008, PAD); // the trackpad
  // the lid: its aluminium back just past the base's far edge, the logo on it; the bezel and the screen on its face
  R(h, h + 0.006, -W / 2, W / 2, z, z + MACBOOK.lid, ALU_LID);
  R(h + 0.006, h + 0.0066, -0.013, 0.013, z + 0.1, z + 0.126, LOGO, "back");
  R(h - 0.002, h, -W / 2 + 0.004, W / 2 - 0.004, top, z + MACBOOK.lid - 0.004, BEZEL, "front");
  R(h - 0.0035, h - 0.002, -W / 2 + 0.014, W / 2 - 0.014, top + 0.016, z + MACBOOK.lid - 0.014, SCREEN, "front");
}
