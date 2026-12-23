// @ts-nocheck
// The Work Space of the second floor, its two west rows of work tables (the row by the whiteboard wall, x 6.5..7.6, and
// the next one, x 9.5..10.6; y 2.1..6.0) as in their photos (docs/workspace), for v2. Sizes in metres. The tables and
// the pieces that stand on them are workrow.js's (white tops on black steel loop frames, two tables long, people on
// both sides); each row has felt panels in black frames down its middle, one after another.
// - the row by the whiteboard wall (three long panels, the north end of the table free of them). Its west side from
//   the north: two monitors; a wide curved one with a white keyboard, a webcam bar and the headphones on their stand;
//   at the south end magazines, a grey fabric box, an orange notebook. Its east side: a plant in a pot on a green book
//   at the north end, a green notebook, a mouse on its pad; a monitor high on a tall silver stand by the join, a white
//   keyboard, a trackpad, a tent calendar; a monitor with its cables lying on the top; a footrest under the south end.
//   North of the row's end, on its east side, a white pedestal of drawers.
// - the next row (four shorter panels). Its west side from the north: a spiky plant in a round-shouldered dark pot on
//   a stand (the shop's tag still on the pot), black notebooks, two big monitors (a mouse pad with a booklet, a cup, a
//   pad of sticky notes at the second); a sheet of paper; a little white box with a succulent; a bin under the south
//   end. Its east side: an arrow-leaved plant at the north end, a monitor and a keyboard; two dark pots of pothos where
//   the cable spine comes down, a green box of tissues, cards, a green pack on a black stand; south of the join a
//   small tree in a ribbed mauve pot, a wooden organiser with pens, a brown leather pad, an aluminium laptop stand.
// Every piece is one whole object (its boxes never cut into one another); the plants are part of the table they
// stand on (plants.js foliage): what is in front of them on it hides them.
import { rowKit, TOP, FELT } from "./workrow";

const ROW_1 = 7.05,
  ROW_2 = 10.05;

export function makeWorkspace2West(M) {
  const { whole, solids, blockers, block, put, monitor, keys, lap, thing, pot, bin, rowOf, pedestal } = rowKit(M);
  const SILVER = [178, 180, 186],
    DARK = [28, 28, 31],
    PAPER = [248, 248, 246];

  // ------------------------------------------------------------------------------- the row by the whiteboard wall
  rowOf(
    ROW_1,
    {
      h: 0.36,
      rgb: FELT,
      panels: [
        [2.4, 3.57],
        [3.59, 4.76],
        [4.78, 5.95],
      ],
    },
    [
      // (its west side, towards the whiteboard)
      {
        k: 0,
        s: -1,
        put(cx, s) {
          monitor(cx, s, 2.66, { w: 0.5 });
          keys(cx, s, 2.66);
        },
      },
      {
        k: 1,
        s: -1,
        put(cx, s) {
          monitor(cx, s, 3.5, { w: 0.5 });
          put(cx, s, 0.24, 0.42, 3.3, 3.31, TOP, TOP + 0.006, [240, 240, 238]);
          put(cx, s, 0.41, 0.42, 3.31, 3.5, TOP, TOP + 0.006, [240, 240, 238]); // a white cable
        },
      },
      {
        k: 2,
        s: -1,
        put(cx, s) {
          // the wide curved monitor, the white keyboard and mouse in front of it, the webcam bar under its south wing
          monitor(cx, s, 4.54, { w: 0.8, h: 0.36, curve: 0.03 });
          keys(cx, s, 4.5, { white: true });
          thing(cx, s, 0.2, 0.27, 4.84, 4.93, 0.035, DARK);
          // the headphones on their stand: the foot, the post, the band over it, the two cups hanging at its sides
          thing(cx, s, 0.2, 0.3, 4.98, 5.08, 0.01, [204, 206, 210]);
          put(cx, s, 0.24, 0.26, 5.02, 5.04, TOP + 0.01, TOP + 0.24, [204, 206, 210]);
          put(cx, s, 0.215, 0.285, 5.01, 5.05, TOP + 0.24, TOP + 0.26, [214, 216, 220]);
          put(cx, s, 0.2, 0.215, 4.995, 5.065, TOP + 0.12, TOP + 0.24, [190, 192, 198]);
          put(cx, s, 0.285, 0.3, 4.995, 5.065, TOP + 0.12, TOP + 0.24, [190, 192, 198]);
        },
      },
      {
        k: 3,
        s: -1,
        put(cx, s) {
          // the magazines lying one on another (their covers), the grey fabric box at the row's end, a notebook, a charger
          thing(cx, s, 0.31, 0.53, 5.3, 5.62, 0.006, [236, 236, 232]);
          put(cx, s, 0.33, 0.41, 5.34, 5.5, TOP + 0.006, TOP + 0.0066, [34, 34, 38]);
          put(cx, s, 0.43, 0.51, 5.38, 5.58, TOP + 0.006, TOP + 0.0066, [60, 110, 170]);
          put(cx, s, 0.34, 0.39, 5.53, 5.6, TOP + 0.006, TOP + 0.0066, [210, 60, 50]);
          thing(cx, s, 0.05, 0.3, 5.6, 5.9, 0.15, [150, 148, 143]);
          put(cx, s, 0.05, 0.3, 5.6, 5.9, TOP + 0.15, TOP + 0.156, [170, 168, 162]);
          thing(cx, s, 0.32, 0.44, 5.66, 5.84, 0.012, [226, 140, 60]);
          thing(cx, s, 0.1, 0.16, 5.4, 5.46, 0.03, [240, 240, 238]);
          lap(cx, s, 5.44, 0.007); // (on the magazines)
        },
      },
      // (its east side)
      {
        k: 0,
        s: 1,
        put(cx, s) {
          // at the north end the plant: its pot on a green book; a green notebook; the mouse on its dark pad
          thing(cx, s, 0.04, 0.3, 2.14, 2.36, 0.02, [34, 84, 56]);
          pot(cx, s, 0.08, 0.26, 2.16, 2.34, 0.14, [46, 48, 52], { kind: "pothos", seed: 12, size: 0.22 }, { z: 0.02 });
          thing(cx, s, 0.08, 0.26, 2.5, 2.63, 0.018, [36, 92, 60]);
          thing(cx, s, 0.3, 0.5, 2.72, 2.98, 0.003, [30, 30, 34]);
          put(cx, s, 0.37, 0.43, 2.82, 2.86, TOP + 0.003, TOP + 0.023, [34, 34, 38]);
          lap(cx, s, 2.55);
        },
      },
      {
        k: 1,
        s: 1,
        put(cx, s) {
          // the monitor high on its tall silver stand, by the join; the white keyboard, the trackpad, a tent calendar,
          // a phone stand
          monitor(cx, s, 3.74, { w: 0.54, rise: 0.22, stand: SILVER });
          keys(cx, s, 3.4, { white: true, mouse: false });
          thing(cx, s, 0.37, 0.48, 3.04, 3.16, 0.008, [40, 40, 44]);
          thing(cx, s, 0.2, 0.26, 3.12, 3.3, 0.1, [246, 246, 242]);
          put(cx, s, 0.26, 0.262, 3.14, 3.28, TOP + 0.05, TOP + 0.09, [196, 60, 54]);
          thing(cx, s, 0.38, 0.44, 3.9, 3.98, 0.06, [150, 152, 158]);
        },
      },
      {
        k: 2,
        s: 1,
        put(cx, s) {
          // a monitor between two places, its cables lying on the top
          monitor(cx, s, 4.98, { w: 0.54 });
          put(cx, s, 0.23, 0.5, 4.99, 5.0, TOP, TOP + 0.006, [20, 20, 22]);
          put(cx, s, 0.3, 0.31, 5.0, 5.3, TOP, TOP + 0.006, [20, 20, 22]);
          put(cx, s, 0.31, 0.46, 5.29, 5.3, TOP, TOP + 0.006, [20, 20, 22]);
          // the footrest under the south end
          put(cx, s, 0.1, 0.44, 5.3, 5.7, 0, 0.07, [30, 30, 33]);
          put(cx, s, 0.12, 0.42, 5.32, 5.68, 0.07, 0.09, [46, 46, 50]);
          lap(cx, s, 4.5);
        },
      },
      {
        k: 3,
        s: 1,
        put(cx, s, y) {
          lap(cx, s, y);
        },
      },
    ],
  );
  {
    // the white pedestal of drawers north of the row's end, on its east side
    const x0 = ROW_1 + 0.11,
      x1 = ROW_1 + 0.53,
      y0 = 1.5,
      y1 = 2.05;
    pedestal(x0, x1, y0, y1, 1);
    solids.push(whole());
    block(x0, x1, y0, y1);
  }

  // ------------------------------------------------------------------------------------------------ the next row
  rowOf(
    ROW_2,
    {
      h: 0.3,
      rgb: FELT,
      panels: [
        [2.15, 3.08],
        [3.1, 4.03],
        [4.07, 5.0],
        [5.02, 5.95],
      ],
    },
    [
      // (its west side)
      {
        k: 0,
        s: -1,
        put(cx, s) {
          // at the north end the spiky plant: its dark pot on a round stand, the white tag on it; black notebooks; the
          // first big monitor
          thing(cx, s, 0.17, 0.41, 2.15, 2.39, 0.012, [36, 36, 40]);
          pot(
            cx,
            s,
            0.2,
            0.38,
            2.18,
            2.36,
            0.13,
            [40, 42, 46],
            { kind: "snake", seed: 7, size: 0.3 },
            { z: 0.012, tag: true },
          );
          thing(cx, s, 0.36, 0.52, 2.44, 2.66, 0.02, DARK);
          put(cx, s, 0.37, 0.51, 2.46, 2.64, TOP + 0.02, TOP + 0.035, [42, 42, 46]);
          monitor(cx, s, 2.9, { w: 0.62 });
        },
      },
      {
        k: 1,
        s: -1,
        put(cx, s) {
          // the second big monitor: a mouse pad with a booklet in front of it, a plastic cup, a pad of sticky notes
          monitor(cx, s, 3.62, { w: 0.62 });
          thing(cx, s, 0.27, 0.5, 3.42, 3.84, 0.003, [44, 50, 62]);
          put(cx, s, 0.3, 0.42, 3.6, 3.8, TOP + 0.003, TOP + 0.008, [70, 110, 170]);
          thing(cx, s, 0.3, 0.36, 3.2, 3.26, 0.09, [232, 236, 238]);
          thing(cx, s, 0.36, 0.43, 3.9, 3.97, 0.01, [240, 214, 80]);
        },
      },
      {
        k: 2,
        s: -1,
        put(cx, s, y) {
          thing(cx, s, 0.26, 0.47, 4.12, 4.36, 0.002, PAPER);
          lap(cx, s, y);
        },
      }, // a sheet of paper
      {
        k: 3,
        s: -1,
        put(cx, s, y) {
          // the little white box with a succulent, its wire handle over it; the bin under the south end
          thing(cx, s, 0.06, 0.14, 4.9, 4.98, 0.07, [244, 244, 240]);
          put(cx, s, 0.07, 0.13, 4.91, 4.97, TOP + 0.07, TOP + 0.1, [112, 152, 110]);
          put(cx, s, 0.095, 0.105, 4.9, 4.905, TOP + 0.07, TOP + 0.17, [206, 206, 204]);
          put(cx, s, 0.095, 0.105, 4.975, 4.98, TOP + 0.07, TOP + 0.17, [206, 206, 204]);
          put(cx, s, 0.095, 0.105, 4.905, 4.975, TOP + 0.165, TOP + 0.17, [206, 206, 204]);
          bin(cx, s, 5.7);
          lap(cx, s, y);
        },
      },
      // (its east side)
      {
        k: 0,
        s: 1,
        put(cx, s) {
          // the arrow-leaved plant at the north end, a monitor and its keyboard
          pot(cx, s, 0.05, 0.25, 2.16, 2.36, 0.15, [34, 34, 38], { kind: "syngonium", seed: 23, size: 1.2 });
          monitor(cx, s, 2.84, { w: 0.54 });
          keys(cx, s, 2.84);
        },
      },
      {
        k: 1,
        s: 1,
        put(cx, s, y) {
          // where the cable spine comes down: two dark pots of pothos (the tags on them); the green box of tissues, cards,
          // a green pack on a black stand
          pot(
            cx,
            s,
            0.05,
            0.21,
            3.22,
            3.38,
            0.15,
            [26, 26, 29],
            { kind: "pothos", seed: 3, size: 0.24 },
            { tag: true },
          );
          pot(cx, s, 0.04, 0.26, 3.4, 3.62, 0.11, [48, 50, 54], { kind: "pothos", seed: 8, size: 0.18 }, { tag: true });
          thing(cx, s, 0.07, 0.19, 3.7, 3.82, 0.07, [96, 186, 120]);
          put(cx, s, 0.1, 0.16, 3.74, 3.78, TOP + 0.07, TOP + 0.074, PAPER);
          thing(cx, s, 0.3, 0.44, 3.78, 3.88, 0.004, [30, 34, 44]);
          put(cx, s, 0.32, 0.36, 3.8, 3.86, TOP + 0.004, TOP + 0.0046, [236, 236, 232]);
          thing(cx, s, 0.05, 0.13, 3.9, 3.99, 0.09, [24, 24, 27]);
          put(cx, s, 0.055, 0.125, 3.905, 3.985, TOP + 0.09, TOP + 0.12, [70, 170, 96]);
          lap(cx, s, y);
        },
      },
      {
        k: 2,
        s: 1,
        put(cx, s, y) {
          // just south of the join the small tree in its ribbed mauve pot; the wooden organiser with pens; the leather pad
          pot(cx, s, 0.07, 0.25, 4.16, 4.34, 0.16, [152, 130, 130], { kind: "zz", seed: 5, size: 0.6 });
          for (const y of [4.19, 4.25, 4.31])
            put(cx, s, 0.25, 0.252, y - 0.012, y + 0.012, TOP + 0.02, TOP + 0.15, [132, 110, 110]); // its ribs
          thing(cx, s, 0.06, 0.2, 4.44, 4.62, 0.11, [92, 42, 28]);
          put(cx, s, 0.09, 0.11, 4.47, 4.49, TOP + 0.11, TOP + 0.19, [214, 50, 60]);
          put(cx, s, 0.14, 0.16, 4.55, 4.57, TOP + 0.11, TOP + 0.17, [40, 40, 44]);
          thing(cx, s, 0.22, 0.34, 4.71, 4.99, 0.018, [124, 68, 42]);
          put(cx, s, 0.22, 0.34, 4.845, 4.855, TOP + 0.018, TOP + 0.019, [90, 48, 30]);
          lap(cx, s, y);
        },
      },
      {
        k: 3,
        s: 1,
        put(cx, s, y) {
          // the aluminium laptop stand: its plate on the top, its support standing behind it
          thing(cx, s, 0.1, 0.34, 5.04, 5.28, 0.004, [150, 152, 158]);
          put(cx, s, 0.065, 0.08, 5.06, 5.26, TOP, TOP + 0.2, [128, 130, 136]);
          lap(cx, s, y);
        },
      },
    ],
  );

  return {
    solids,
    blockers,
    // the part of the room it lays out (the plan's two tables there are gone; their chairs stay, and the people on them)
    area: [6.32, 1.45, 11.2, 6.1],
  };
}
