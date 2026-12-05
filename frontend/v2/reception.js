// Аудитория 7 (Reception) as in docs/aud-7.jpg and aud-7.2.jpg, for v2's first floor. The furniture stays where the
// plan has it (the booths along the dark wall, the tables with wooden fronts along the walkway); this file gives it
// the photos' look and adds what the room is known by:
// - charcoal table tops on black steel frames, warm teak benches and wooden fronts (restyle());
// - a dark platform under the whole room with an LED strip along its edge to the hall (ground());
// - the east wall clad in anthracite, and on it, while the camera looks at it (the wall stands tall then): the
//   illuminated "Picsart Academy" sign on a black mesh panel along all of it, an LED line along the top (wall());
// - the south wall at the room's end (towards the hall's whiteboard) clad in anthracite too, with the two wall lights
//   casting light up and down, the LED line along its top and an upright LED strip in its corner by the hall, where
//   the strip along the platform's edge comes to it (endWall()).

const TABLE = "#36383c",
  BENCH = "#c27430",
  FRONT = "#b4652a",
  FRAME = "#141518",
  CLAD = "#3a3b3f";

export function restyle(objects) {
  for (const o of objects) {
    if (o.room !== "reception" || o.piece !== "box" || o.alpha || o.wallLike) continue;
    o.grain = true;
    if (o.legs) {
      o.top = (o.H || 20) >= 20 ? TABLE : BENCH;
      o.legColor = FRAME;
    } else {
      o.top = FRONT;
      o.H = 21;
    } // the wooden fronts, just under the table tops
  }
}

// r: the reception room (tiles). Returns the cladding (boxes, made by the caller's box()) and the sign's place.
export function reception(r, M) {
  const i1 = r.i0 + r.w,
    face = i1 - 0.11; // the east wall's inner face (the wall is 0.22 thick)
  const south = r.j0 + r.d - 0.11; // the south wall's inner face
  return {
    cladding: [face - 0.07, r.j0, face, r.j0 + r.d],
    endCladding: [r.i0, south - 0.07, face - 0.07, south],
    sign: { i: face - 0.075, j0: r.j0 + 0.15, j1: south - 0.07 },
    end: { j: south - 0.075, i0: r.i0, i1: face - 0.07 },
    platform: [r.i0, r.j0, i1, r.j0 + r.d],
    strip: { i: r.i0 - 0.05, j0: r.j0 + 0.05, j1: south - 0.07 },
  };
}

// the floor: a dark platform and a warm LED strip along its edge to the hall. px(x, y, z) projects to camera space.
export function ground(R, px, PX) {
  const [a, b, c, d] = R.platform,
    P = (x, y) => px(x, y, 0.005);
  const plat = new Path2D();
  [
    [a, b],
    [c, b],
    [c, d],
    [a, d],
  ].forEach(([x, y], k) => {
    const [sx, sy] = P(x, y);
    k ? plat.lineTo(sx, sy) : plat.moveTo(sx, sy);
  });
  plat.closePath();
  const line = new Path2D(),
    [x0, y0] = P(R.strip.i, R.strip.j0),
    [x1, y1] = P(R.strip.i, R.strip.j1);
  line.moveTo(x0, y0);
  line.lineTo(x1, y1);
  return [
    { path: plat, fill: "rgba(22,23,26,.86)" },
    { path: line, stroke: "rgba(255,226,170,.16)", lw: PX * 0.32 },
    { path: line, stroke: "rgba(255,236,196,.35)", lw: PX * 0.12 },
    { path: line, stroke: "rgba(255,250,236,.95)", lw: PX * 0.03 },
  ];
}

// the wall's dressing as one shape: drawn on the wall's plane through an affine map, faded by `show` (0..1)
export function wall(R, M, px, show) {
  const { i, j0, j1 } = R.sign,
    T = v => v * M,
    len = j1 - j0;
  const O = px(i, j0, 0),
    A = px(i, j0 + 1, 0),
    B = px(i, j0, 1);
  const ax = A[0] - O[0],
    ay = A[1] - O[1],
    bx = B[0] - O[0],
    by = B[1] - O[1];
  const corners = [
    [0, 0],
    [len, 0],
    [len, T(2.45)],
    [0, T(2.45)],
  ].map(([u, z]) => [O[0] + ax * u + bx * z, O[1] + ay * u + by * z]);
  const bb = [
    Math.min(...corners.map(p => p[0])),
    Math.min(...corners.map(p => p[1])),
    Math.max(...corners.map(p => p[0])),
    Math.max(...corners.map(p => p[1])),
  ];
  const draw = g => {
    if (show < 0.02) return;
    g.save();
    g.globalAlpha = show;
    // local coordinates: u along the wall (tiles), v down the wall (tiles, minus the height)
    g.transform(ax, ay, -bx, -by, O[0], O[1]);
    const zTop = T(2.32),
      panel = [T(0.05), -T(2.26), len - T(0.1), T(1.02)];
    // the LED line under the ceiling
    for (const [w, c] of [
      [T(0.12), "rgba(255,236,200,.18)"],
      [T(0.05), "rgba(255,244,222,.45)"],
      [T(0.015), "rgba(255,252,242,1)"],
    ]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(0, -zTop - T(0.08));
      g.lineTo(len, -zTop - T(0.08));
      g.stroke();
    }
    // the black mesh panel along all of the wall and the illuminated letters spread over it
    g.fillStyle = "#18191b";
    g.fillRect(...panel);
    g.strokeStyle = "rgba(255,255,255,.05)";
    g.lineWidth = T(0.006);
    g.beginPath();
    for (let x = panel[0]; x <= panel[0] + panel[2]; x += T(0.04)) {
      g.moveTo(x, panel[1]);
      g.lineTo(x, panel[1] + panel[3]);
    }
    for (let y = panel[1]; y <= panel[1] + panel[3]; y += T(0.04)) {
      g.moveTo(panel[0], y);
      g.lineTo(panel[0] + panel[2], y);
    }
    g.stroke();
    // (the text is set at 100 px and scaled down: canvas fonts below a pixel are not reliable; big letters, about 0.85 m,
    // the gaps between them a little wider so the words run nearly the panel's length, in its middle)
    const text = "Picsart Academy";
    g.font = '600 100px "Segoe UI", Inter, system-ui, sans-serif';
    const widths = [...text].map(ch => g.measureText(ch).width),
      total = widths.reduce((a, b) => a + b, 0);
    let k = T(0.85) / 100;
    const room = (panel[2] - T(0.5)) / k;
    if (total > room) k *= room / total;
    const gap = Math.min(
      (0.3 * total) / text.length,
      Math.max(0, ((panel[2] - T(0.5)) / k - total) / (text.length - 1)),
    );
    const run = (total + gap * (text.length - 1)) * k;
    g.translate(panel[0] + (panel[2] - run) / 2, panel[1] + panel[3] / 2);
    g.scale(k, k);
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.lineJoin = "round";
    for (const pass of [0, 1, 2]) {
      let x = 0;
      [...text].forEach((ch, n) => {
        if (pass === 0) {
          g.strokeStyle = "rgba(170,220,255,.12)";
          g.lineWidth = 26;
          g.strokeText(ch, x, 0);
        } else if (pass === 1) {
          g.strokeStyle = "rgba(200,235,255,.25)";
          g.lineWidth = 12;
          g.strokeText(ch, x, 0);
        } else {
          g.fillStyle = "#f4fbff";
          g.fillText(ch, x, 0);
        }
        x += widths[n] + gap;
      });
    }
    g.restore();
  };
  return { bb, parts: [{ draw }] };
}

// The room's south end wall's dressing (drawn on its plane as wall() is, faded by `show`): the two wall lights throwing
// light up and down, the LED line under the ceiling, the upright LED strip in its corner by the hall (u = 0).
export function endWall(R, M, px, show) {
  const { j, i0, i1 } = R.end,
    T = v => v * M,
    len = i1 - i0;
  const O = px(i0, j, 0),
    A = px(i0 + 1, j, 0),
    B = px(i0, j, 1);
  const ax = A[0] - O[0],
    ay = A[1] - O[1],
    bx = B[0] - O[0],
    by = B[1] - O[1];
  const corners = [
    [0, 0],
    [len, 0],
    [len, T(2.45)],
    [0, T(2.45)],
  ].map(([u, z]) => [O[0] + ax * u + bx * z, O[1] + ay * u + by * z]);
  const bb = [
    Math.min(...corners.map(p => p[0])) - 4,
    Math.min(...corners.map(p => p[1])) - 4,
    Math.max(...corners.map(p => p[0])) + 4,
    Math.max(...corners.map(p => p[1])) + 4,
  ];
  const draw = g => {
    if (show < 0.02) return;
    g.save();
    g.globalAlpha = show;
    g.transform(ax, ay, -bx, -by, O[0], O[1]);
    const zTop = T(2.32);
    // the two wall lights, a metre apart about the wall's middle
    for (const f of [-0.5, 0.5]) {
      const u = len / 2 + T(f),
        z = T(1.6);
      for (const dir of [-1, 1]) {
        const gr = g.createLinearGradient(u, -z, u, -z + dir * T(0.75));
        gr.addColorStop(0, "rgba(255,228,180,.55)");
        gr.addColorStop(1, "rgba(255,228,180,0)");
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(u - T(0.04), -z);
        g.lineTo(u + T(0.04), -z);
        g.lineTo(u + T(0.3), -z + dir * T(0.75));
        g.lineTo(u - T(0.3), -z + dir * T(0.75));
        g.closePath();
        g.fill();
      }
      g.fillStyle = "#1b1c1f";
      g.fillRect(u - T(0.045), -z - T(0.06), T(0.09), T(0.12));
    }
    // the LED line under the ceiling and the upright strip in the corner by the hall, from the floor up to it
    for (const [w, c] of [
      [T(0.12), "rgba(255,236,200,.18)"],
      [T(0.05), "rgba(255,244,222,.45)"],
      [T(0.015), "rgba(255,252,242,1)"],
    ]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(len, -zTop - T(0.08));
      g.lineTo(T(0.03), -zTop - T(0.08));
      g.lineTo(T(0.03), 0);
      g.stroke();
    }
    g.restore();
  };
  return { bb, parts: [{ draw }] };
}
