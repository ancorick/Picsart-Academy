# 90. Files and exported behaviour the specs 01-17 do not carry

A critic's pass, not a reader's. Every file the three old pages load was followed by its imports (`index.html`, `admin/index.html`, `schedules/index.html`; the `v2/gl/*` files come by `import()` at `app.js:69, 76`), its exports, texts and numbers were looked for in specs 01-17, and the line ranges no spec cites were read. Paths are of the old site, `frontend/v2/` when no folder is given. **[run]** = the old module was called in node and the numbers printed. Metres unless "t" (tiles, 1.6 per metre) is said. Line numbers `file.js:12` are the old files'; the raw copies are in `new/reference/src/` (`.map.json` there gives old name -> new name; a line there may be shifted by 1).

Not repeated here: what `90-gaps-user.md` has (leaving "both floors", the double tap, the icons, the README) and what `90-gaps-contradictions.md` has (one builder, both flights kept, module paths).

**Result.** No loaded file is without a spec. Eight things inside covered files are missing or only named: A-H, by weight. A is the big one: 12 modules of room furniture whose numbers 09 leaves out; they are given here in full, in the notation of 08, compared with what the old code builds.

| | what | belongs to | who needs it |
|---|---|---|---|
| A | the boxes of Shannon, Turing, Shockley, Proxima, Sirius, the studio, tech support, the Work Space's three parts, the windows | 09 | `office/models/*` |
| B | the models that are not boxes: what is geometry, what is old drawing; the small parts of pod, bin, screen, stairs, counter | 09 | `office/models/*`, `office/geom` |
| C | the hall's own models: blockers, their rooms, the places they add | 10 | `office/floor.ts`, sim, golden counts |
| D | the glass railing at the landing of floor 2 | 09 | `office/models` |
| E | plain stand-ins for pieces the editor can put down | 09 §2.6, 10 | editor, `office/floor.ts` |
| F | the padlock, stroke by stroke | 01 | `scene/` texture |
| G | the marble's recipe | 01 | `scene/` texture |
| H | two facts about laptops | 08, 09 | `office/models`, sim |

## 1. Coverage

116 files with `officeMap.js` (below), without `gl/three.min.js`. Files are grouped by the specs that cite them by name or by its short form.

| specs | files |
|---|---|
| 01, 02, 04, 05, 07, 08, 09, 10, 11, 14, 17 | `floor.js` |
| 01, 02, 05, 07, 09, 10 | `view.js` |
| 01, 02, 07, 08 | `gl/scene.js` |
| 01, 02, 08, 09, 10 | `shapes.js` |
| 01, 02, 09, 10 | `reception.js`, `roof.js` |
| 01, 03, 04, 05, 06, 07, 08, 10, 12, 14, 15, 16, 17 | `app.js` |
| 01, 03, 04, 05, 10, 13 | `projection.js` |
| 01, 03, 05, 07, 08, 17 | `gl/gl.js` |
| 01, 04, 05, 06, 09 | `lessonwave.js` |
| 01, 04, 06, 08, 09 | `life.js` |
| 01, 04, 10 | `order.js` |
| 01, 05, 08, 09, 10, 11, 13, 14, 17 | `house-floor.js` |
| 01, 06, 08, 09 | `plants.js`, `stairs.js` |
| 01, 07 | `gl/drawn.js` |
| 01, 08 | `cooler.js` |
| 01, 08, 09 | `decal.js`, `proxima.js` |
| 01, 08, 09, 10 | `glass.js`, `laptop.js` |
| 01, 09, 10 | `sofa.js`, `tables.js` |
| 01, 09, 10, 14 | `walls.js` |
| 02, 03, 04, 06, 07, 08, 09, 10, 17 | `building.js` |
| 02, 04, 05, 06, 11, 17 | `intro.js` |
| 02, 04, 06, 07 | `light.js` |
| 02, 04, 08, 09, 11 | `paint.js` |
| 02, 07 | `gl/ground.js` |
| 02, 08, 09 | `windows.js` |
| 03, 04, 05, 11, 13, 17 | `focus.js` |
| 03, 05, 06, 07 | `floorbuild.js` |
| 03, 05, 06, 07, 12, 17 | `both.js` |
| 03, 05, 06, 12, 14 | `input.js` |
| 03, 05, 06, 13, 14, 17 | `names.js` |
| 03, 05, 12 | `minimap.js` |
| 03, 06, 07 | `floorfade.js` |
| 03, 07, 12, 13, 15 | `viewers.js` |
| 03, 10, 11, 14, 15 | `admin.js` |
| 03, 12, 13 | `sheet.js` |
| 03, 12, 13, 17 | `camera.js` |
| 04 | `house-pieces.js` |
| 04, 05, 06, 07, 08, 09, 10, 14, 15, 17 | `pictures.js` |
| 04, 06 | `scenes.js`, `gl/intro.js`, `gl/people.js` |
| 04, 06, 11, 17 | `masterwalk.js` |
| 04, 06, 12 | `taphop.js` |
| 04, 08, 09 | `chair.js` |
| 04, 10, 11, 13, 14 | `crowd.js` |
| 04, 10, 11, 17 | `house-walk.js` |
| 04, 11, 14, 17 | `wear.js` |
| 04, 14 | `dress.js` |
| 05 | `colour.js` |
| 05, 11, 12, 13, 15 | `schedule-data.js` |
| 05, 11, 13, 15 | `lessons.js` |
| 05, 13 | `words.js` |
| 06 | `celestial.js`, `gl/scenes.js` |
| 06, 07, 12 | `dusk.js` |
| 06, 08 | `kitchen.js` |
| 06, 09 | `vase.js` |
| 06, 11, 15 | `teachers.js` |
| 06, 12 | `hello.js`, `hudin.js` |
| 06, 12, 13 | `boot.js` |
| 06, 12, 13, 15 | `appmode.js` |
| 06, 12, 15 | `config.js`, `index.html` |
| 06, 12, 17 | `features.js` |
| 06, 17 | `snow.js` |
| 07 | `alike.js` |
| 07, 11, 13 | `flights.js` |
| 07, 12 | `gl/nogl.js` |
| 08 | `bay.js`, `booths.js`, `darthvader.js`, `entrance.js`, `hack.js`, `hopper.js`, `knuth.js`, `library.js` |
| 08, 09 | `ceo.js`, `studio.js`, `workspace2.js` |
| 08, 10 | `fence.js` |
| 08, 10, 11 | `lecture.js` |
| 09 | `pod.js`, `shannon.js`, `shockley.js`, `sirius.js`, `techsupport.js`, `turing.js`, `workrow.js`, `workspace2e.js`, `workspace2w.js` |
| 10 | `house-layout.js` |
| 10, 12, 14 | `house-editor.js` |
| 11, 12, 13, 14 | `me.js`, `timebox.js` |
| 12 | `perf.js` |
| 12, 13 | `place.js` |
| 12, 13, 14 | `logs.js`, `morph.js`, `search.js` |
| 12, 13, 14, 17 | `wardrobe.js` |
| 12, 14 | `settings.js`, `style.css` |
| 15 | `admin/admin.css`, `admin/admin.js`, `admin/index.html`, `schedules/app.js`, `schedules/index.html`, `schedules/style.css` |
| 17 | `state.js` |

**Loaded, not to be ported** (each looked at; nothing in them is needed): `vase.js` (`paint.js` still imports its painter, but no floor makes a vase: `makeVase` has no caller), `celestial.js` (a drawn person for one name, only without the white robots; 06 says so), `dusk.js` (only puts the class `night` on the page; 12), `makeStairsDown` in `stairs.js:457-656` (exported, never called), the effects of `scenes.js:77-126` (never drawn for the white robots; 06), the beacon branch `names.js:128`, `gl/three.min.js` (the npm package takes its place), the painters of `shapes.js`, `stairs.js:705-1366`, `sofa.js:442-648` (canvas only).

`officeMap.js` is named in no spec, but all of it is covered: `spot` and `at` in 06 §2.10; `lessons, goRoom, goPerson, under, ready` in 12, 13 and `90-gaps-contradictions.md` §7.3.

## 2. Findings

### A. The rooms' numbers (09 §2.3 leaves them out)

09:9 says the lists of boxes are "not repeated here ... to be carried over mechanically". 08 did that for its half (its Appendix A); for the other half nobody has, and by hand it is about 8700 boxes. **The appendix below is that half**: each room's code turned by a script into calls of 08's `ModelBuilder` (the base agreed in `90-gaps-contradictions.md` §4.1), in metres, loops and seeded numbers kept.

How it was checked [run]: the appendix was run against a recording builder, the old `makeX(M)` in node, both lists sorted and compared: every box (footprint, height, colour, edge, grain; bands of one box joined by height), lining, laptop, flat, chair, blocker, place and pane. **56 comparisons, 55 the same, 1 off by 1 cm** (H.1). The blocks were then taken back out of this file and run once more, with the same result.

| room | floor | boxes | linings | laptops | flats | chairs | blocks | places | panes | pieces (`m.end`) |
|---|---|---|---|---|---|---|---|---|---|---|
| shannon | 2 | 1662 | 6 | 37 | 85 | 37 | 20 | - | 1 | 25 |
| turing | 2 | 1280 | 5 | 19 | 62 | 19 | 11 | - | - | 16 |
| shockley | 2 | 2060 | 5 | 23 | 76 | 23 | 13 | 22 | - | 18 |
| proxima | 2 | 25 | 3 | 2 | 28 | 2 | 4 | 3 | 1 | 4 |
| sirius | 2 | 52 | 1 | - | 28 | 6 | 1 | 6 | 1 | 2 |
| studio | 1 | 778 (35 of them the gaming chair) | 4 | 1 | 11 | 2 | 5 | 6 | - | 10 |
| techsupport | 1 | 465 | 1 | - | - | 1 | 6 | - | - | 7 |
| workspace2 | 2 | 94 (3: the plant's pot) | - | - | - | - | 5 | - | - | 5 |
| workspace2w | 2 | 220 (6: sorting boxes of the table plants, not drawn) | - | 9 | - | - | 3 | - | - | 5 |
| workspace2e | 2 | 624 (with the 3 open MacBooks and the pots) | - | 3 always open, no record | - | - | 14 | 2 | - | 12, one a seat |
| windows | 1 / 2 | 154 / 54 | - | - | - | - | - | - | - | 6 / 2 |

These are the numbers for a golden test, with one caution: they are **after** joining the bands the old code cuts a box into. `m.box` is called more often than that where the old code itself stacks boxes of one footprint and colour. Calls of `m.box`: shannon 2123, turing 1620, shockley 2479, proxima 25, sirius 52, studio 863, techsupport 465, workspace2 91, workspace2w 214, workspace2e 585. These are 09's own counts too (its "Boxes" + "Wall" columns, e.g. shannon 329 + 1794; the studio's 898 has the gaming chair in it, tech support's 463 leaves out the two poles, the Work Space's three numbers have the pots). A test that counts calls takes these; a test that compares geometry joins first.

**Not compared**, so look at them on the picture: the bean bags, the studio's cup bin and the cooler (custom solids), what is inside the two glass marks (one and one, only counted), the leaves of plants, and any `look` other than edge and grain.

What the appendix asks of the builder over 08's list:
- `m.foliage({x, y, z, r, kind, seed, size})`: leaves only, in a pot the table's own boxes draw (`foliage`, `plants.js:70`).
- `m.plant({..., w: 0, h})`: leaves only as well, no stand and no pot. With a stand drawn there, WS2E gets black legs through its cabinets.
- `m.beanBag(x, y, print, rot)`; `m.cooler`, `m.cupBin`; `m.chair(x, y, {style: "gaming", dir})`.
- `m.laptop(x, y, z, lid, {always: true})` (H.2).
- `FROST` = [234, 240, 240] and `MACBOOK` = {W .304, D .215, base .014, lid .205} come from 08.

How to compile it: `common.js` first (it is one file for all: `office/seeded.ts` and `office/models/paint.ts`); `windowParts` of the windows block is used by shannon and turing; the `workrow` block (`rowKit`) by workspace2w and workspace2e; `label` (the bean bag's print, `proxima.js:71-112`) by proxima and by the second bean bag of workspace2e. Each block is the constants and then the body of `(m: ModelBuilder) => void`; the blocks are plain JavaScript. A trial of three of them under `tsc --strict` asked for: types of the helpers' parameters (235 of 332 errors), optional ones marked `?` (67), a type for option objects that default to `{}` (25), tuple types for lists of mixed literals such as `[[10.75, [30, 60, 160]], ...]`, and a type for lists that start empty. No number has to change for it. The last comment of a block gives what the old function returned besides solids (teacher's seat, area, glass line, chairs to leave out): it belongs in the room's own record, which 10 §2.10 reads.

**Trap.** The order of the calls of `seeded(...)()` is data. A colour picked "a line earlier" for tidiness changes every book after it.

### B. The models that are not boxes (09 §2.3, §3.1)

09 gives the looks and the big formulas. Missing: which lines are the shape and which are the old painter, and the small parts.

**Keep / leave.**

| file | keep (pure geometry) | leave |
|---|---|---|
| `plants.js` | 17-66 `plantOnStand`; 77-270 `leavesOf` (seed `seed * 7919 + 17`) | 272-424, all that draws in `growth` |
| `sofa.js` | 13-73 (trace, `arc`, `PROFILE`, `SECTION`, `MATERIAL`), 78-123 `spine`, 125-346 `makeSofa`, 354-440 `geometry` | 441-648 |
| `stairs.js` | 12-125 (`COL`, `face`, `boxFaces`, `prismX`), 130-449 `makeStairs` | 457-656 (dead), 705-1366 (`boxMesh`, `hiddenFaces` 729-775 are 01's `compile`) |
| `pod.js` | all | - |
| `proxima.js` | 71-112 `label`, 114-135 `bagPoint` | 136-256 (formula in 01:209, 09) |
| `reception.js` | 17-46 `restyle`, `reception` (data) | the rest is paint; its facts are in 09 |

In `geometry` (`sofa.js:354-440`) the planter is shut with velvet where `w < 1 \|\| s < .16 \|\| s > L - .3`: `soil` and `lip` become velvet at height .8. The leaves' outlines are in 01:205-207.

**Pod** (`pod.js:145-325`, `makePod({}, M)`). Frame: the drawing has sx to the right and sy down; on the plan `i = ci + sy`, `j = cj - sx` (m), column's middle (18.9, 9.65), 1.0 x .7, so hx .35, hy .5.
- a .355, b .735, c .505, d .885, ch .25, topEnd -.85, tip .17, leftEnd -.6.
- Outline, edges 0..8 from each point to the next: [(a+b)/2, topEnd-tip], [b, topEnd], [b, d-ch], [b-ch, d], [leftEnd, d], [leftEnd-tip, (c+d)/2], [leftEnd, c], [a, c], [a, topEnd]. Height .1..1.9.
- Colours: FELT [80,80,84], RIM [56,56,60], BOARD [244,245,246], CLAMP [70,72,76]. Two pieces: a face belongs to `arm1` when `sy < c-.02 && sx > a-.02`, else `arm2`; 66 and 67 faces [run].
- Pleats of an edge of length len: `m = max(1, round(len/.12))` strips; the odd fold points lie .014 in, the ends 0. Light normal of strip q: `n + t*(q even ? .6 : -.6)`, brightness `add` -4 (even), +6 (odd), grain on.
- Lines at the folds 1..m-1, .003 out: valley (odd) half width .007, [26,26,29]; ridge half width .004, [104,104,108]. Within .45 of the middle of a side with a board only at z .1-.17 and 1.73-1.9.
- Seam at the middle of edge 2, .016 out, half width .012, full height, [38,38,41].
- Marker slots: edge 1 at .06 of its length, edge 2 at .5, edge 3 at .9: ±.025, z 1.0-1.2, .02 out, [12,12,14]. Four markers in the first two of them: ±.05, z = 1.02 + .045k, .03 high, .03 out, [20,20,22], [20,20,22], [30,120,80], [40,80,190].
- Boards in the middle of edges 1 and 3: half width .43, z .16-1.74, corner radius .09 (5 points a corner), .045 out, `add` 70, edge rgba(150,155,162,.95). Shine: quad (-w+.06, 1.42) (w-.12, 1.50) (w-.12, 1.53) (-w+.06, 1.45), .047 out, white, `add` 120. Clamps at u = ±(w+.02): ±.035, z .6-.67, .075 out.
- Top at 1.9, RIM with grain, two polygons: [(a+b)/2, topEnd-tip] [b, topEnd] [b, d-ch] [b-ch, d] [a, d] [a, topEnd], and [a, c] [a, d] [leftEnd, d] [leftEnd-tip, (c+d)/2] [leftEnd, c].
- Castors ±.04 at z .1 (top face only), [30,30,33], at [(a+b)/2, topEnd+.1], [(a+b)/2, d-.2], [leftEnd+.05, (c+d)/2].

**Bin** (`makeBin`, `pod.js:329`): middle (19.02, 10.305), .75 x .45 x .8, [236,235,231], edge rgba(170,170,165,.8). On the top, for u = -.19 and +.17 along x, .02 along y: a hole of half size .075 [16,16,18]; north of it, .045-.07 past its edge, a label from -.075 to +.045 in x, [120,190,90] and [90,150,220].

**Felt screen of floor 2** (`makeScreen`, `pod.js:381`, called at `pictures.js:468`): x 17.9..19.0, y 7.72..8.1, corners cut by .07, z .1..1.9, the pod's pleats on all 8 edges, a board on the north side with half width .42, a slot at .93 of that side (±.02, z 1.0-1.18, no markers), rim on top, castors at x0+.12 and x1-.12 in the middle of y.

**Flight** (`flightOf`: `makeStairs` with width 1.1, rise 2.4, 14 steps, run 4.1222, fit .7778, section 3.6). 09:184 counts 179 polygons: that is the call with default numbers (18 steps, cut at 2.6). **The one drawn has 181** [run]: tread 14, riser 14, stringer 56, rail 28, waist 13, glass 14, work 5, crt 10, screen 1, caseDark 5, marble 11, cap 5, steel 5; 13 pieces, the first 8 are the flight (4 lengths, each steps + open side).
- H(j) = the line of the nosings. Waist .32 under it, normal (0, -.45, -1).
- Open side: stringer at i1+.04 from H-.38 to H+.10, its top with normal (0, .45, 1), its underside. Wall side: one face at i0-.03 of the same height.
- Glass at i1+.02 from the stringer's top to H+.95, alpha .22, with an edge line. Rail ±.025 about it, normal (0, .45, 1), and a side face .05 high.

**Counter under it** (`stairs.js:333-404`), wall = i0 = 16.475 and top = 12.25 on floor 1. fit .7778; jA = top+.15, jB = jA+2fit, jC = jB+.9fit.
- Front at wall+.82, .045 thick, 1.05 high, its low end slanted: (jA,0) (jC,0) (jB,1.05) (jA,1.05), marble. End panel jA-.045..jA from the wall to the front, marble.
- Cap fx0-.03..fx1+.02, jA-.05..jB, z 1.05-1.085. Work top wall..fx0-.035, jA..jB-.1, z .72-.75.
- CRT wall+.3..+.68, from jA+.9fit, .4 long, z .75-1.14; its screen on the side of the wall (-x), inset .05, z .8-1.09.
- Cream case wall+.42..+.78, from jA+1.42fit, .2 long, z .75-1.17. Black case wall+.08..+.5, from jA+1.7fit, .22 long, z .75-1.03.
- Column at the head of the flight: i1-.02..i1+.12, top-.02..top+.12, z 0..2.4, steel.

The colours of all these materials are in 01:123.

### C. The hall's own models: blockers, rooms, places (10 §2.7 step 12, §2.9)

10 names the step and its rule; the numbers are only in the code (`floor.js:1246-1500`). All [run]. Rectangles are [x0, y0, x1, y1].

Order: claddings, WS2, WS2E, WS2W, windows, CEO, entrance, pod and bin, stairs, booths, sofa, screen and rack, tech support, then the rooms, lids, padlocks. The order counts: a place added by a later step is not thrown out by an earlier one (the booths' and the sofa's seats are added after the pod and the stairs cleared their ground).

The rule: a place goes when `|i - ci| < L/2 + .3 && |j - cj| < D/2 + .3`, in **tiles** (.3 t = .1875 m).

| model | room given to its blockers | blockers |
|---|---|---|
| pod | general-s | [17.88, 8.84, 19.785, 9.298], [19.402, 8.915, 19.86, 10.42] |
| bin | general-s | [18.645, 10.08, 19.395, 10.53] |
| the pod's column | - (a wall box) | [18.4, 9.3, 19.4, 10], 0-1.95 `#f3f0e9`, 1.95-2.4 `#5aa8ea` |
| stairs | general-s | [16.475, 12.2, 17.635, 16.422] |
| booths | general-ln | [9.65, 9.82, 14.75, 10.02], [9.64, 8.97, 9.76, 10.02], [11.29, 8.97, 11.41, 10.02], [12.99, 8.97, 13.11, 10.02], [14.64, 8.97, 14.76, 10.02], [14.75, 8.97, 15.39, 10.02] |
| sofa | general-s | [19.067, 13.471, 20.104, 14.507], [19.245, 13.769, 20.282, 14.806], [19.312, 14.111, 20.349, 15.148], [19.249, 14.453, 20.286, 15.49], [19.087, 14.762, 20.123, 15.799], [19.005, 15.101, 20.042, 16.138], [19.006, 15.451, 20.043, 16.488], [19.057, 15.797, 20.093, 16.834], [19.154, 16.133, 20.191, 17.17], [19.288, 16.455, 20.325, 17.492], [18.821, 13.141, 19.829, 14.149], [19.704, 17.122, 20.712, 18.13] |
| tech support | general | [23.12, .1, 24.92, .85], [24.32, .87, 24.92, 2.07], [24.54, 2.07, 24.92, 3.68], [24.4, 3.74, 24.92, 5.39], poles [23.97, 3.75, 24.07, 3.85], [23.97, 6.67, 24.07, 6.77] |
| felt screen, rack (floor 2) | hall2-e when the middle's y < 8.1, else hall2-s | [17.9, 7.72, 19, 8.1], [17.66, 8.1, 18.3, 9.15] |
| CEO | general | 08 |
| entrance | general-s | 08, and its column |
| WS2 | none | appendix |

**Trap: the stairs clear more ground than they block.** The blocker is the flight drawn (to y 16.422), but the places are cleared by the old longer flight, `makeStairs({})`: [16.475, 12.2, 17.635, **17.6**] (`floor.js:1359-1361`). Port that rectangle too, or floor 1 gets more places than the golden counts say.

Places added:
- Booths, six, `desk`, room general-ln, looking north (`flip` false, `back` true), y 9.39, x 10.215, 10.835, 11.88, 12.52, 13.565, 14.185.
- Tech support: a chair at (24.10, 1.24), room general, grey, and its `desk` place at (24.10, 1.20), looking north. The place is also put in the list the chairs are turned by (`sitPlaces`, `floor.js:1493-1495`): leave that out and the chair stands with its back to the desk.
- Sofa, 13, `desk` with `sofa: true`, room general-s, `flip = |fi| > |fj|`, `back = (flip ? fi : fj) < 0`:
  - looking east (i+): (20.209, 14.053), (20.328, 14.542), (20.252, 15.104), (20.076, 15.45), (20.064, 16.207), (20.258, 16.757);
  - looking west (i-): (19.282, 14.429), (19.152, 15.067), (19.027, 15.562), (19.026, 16.011), (19.099, 16.469), (19.211, 16.847), (19.389, 17.25).

### D. The glass at the landing of floor 2 (09:43 names it, nobody gives it)

`pictures.js:388-440`, `stairsDown()`. Where floor 2's landing meets the hole, a pane stands on its east side; without it people stand at an open edge. In 08's notation:

```ts
m.pane({ ax: 0, c: 17.85, lo: 10.3, hi: 10.74, t: 0.02, z1: 1.03, tint: "#b9bcc2", alpha: 0.3,
  bands: [{ z0: 0.05, z1: 0.98, c: [185, 188, 194], a: 0.55, grain: true }],
  bottom: 0.05, topRail: 0.05, topFrom: 0.5, topW: 0.015 });
m.block(17.8, 17.86, 10.3, 10.74); // 6 cm deep on the landing's side, like the bay's
```

It is the make of the bay's railing (08:424), so one helper serves both. The code has a second pane for the west side, made only when the landing reaches past y 11.15; it ends at 10.74, so it is never made: leave it out. Constants it stands on (`pictures.js:385-386, 453`): LANDING x 16.85..17.86, y 10.3..10.74; COLUMN2 x 18.3..19.0, y 8.1..9.15. The flight's blocker on floor 2: x 16.85..17.92, y 10.69..14.912.

### E. Plain stand-ins for the editor's pieces (09 §2.6, 10 §2.5)

The editor can put down any piece, on any floor; where no model of code takes its place the old map shows a picture, and until the picture is there (or if it has none) a plain shape. With the pictures gone, this table is the smallest thing that keeps an edited plan whole. `walls.js:73-95` (`PIECE`), `tables.js:145-188` (`shapesOf`); heights in m.

| piece | h | colour | shape |
|---|---|---|---|
| chair | .45 | #3d4350 | back .95 |
| armchair | .45 | #d9c6a5 | back .8 |
| sofa | .42 | #e8833a | back .8 |
| bookshelf | 1.9 | #b9773d | box |
| sideboard | .8 | #c58a4a | box |
| kitchen | .9 | #f4f4f4 | box |
| fridge | 1.8 | #f4f6f8 | box |
| water-cooler | 1.15 | #7cc4ef | round |
| whiteboard | 1.6 | #ffffff | panel |
| photo-backdrop | 2.0 | #f4a6c6 | panel |
| ring-light | 1.5 | #cfd3da | round, thin |
| coffee-table | .4 | #c99a5b | round |
| meeting-table | .74 | #d8b682 | round |
| work-desk, work-desk-front | .74 | #f1f2f5 | desk |
| ceo-desk | .76 | #8a5a34 | desk |
| platform-pod | .74 | #f1f2f5 | desk |
| plant-small / -medium / -tall | .5 / .8 / 1.3 | #3fa65a / #3fa65a / #2f9450 | plant |
| any other name | .8 | #b8bfcc | box |

A coloured armchair (`filter`) is #39b26b, a coloured chair stays #3d4350. Not drawn at all here, they hang on walls (`SKIP_ON_WALL`): window, pictures, noticeboard, photo-wall, wall-screen, qa-cards.

Shapes; L, D = the footprint, all plan sizes in **tiles**, m = min(L, D):
- box: the footprint, 0..h.
- plant: pot of half size .32m, 0...35, #e2d6c3; a ball at height h, radius .55m.
- round: a cylinder of radius .45m (thin: .125m), 0..h.
- panel: a slab ±.08 across the longer side, z .25..h.
- back: seat of half size .42m, z .18..h; a leg ±.03, 0...18, #2a2e37; not for a chair: a back along the north edge, .18 deep, z h..back, colour x .9.
- desk: the footprint 0..h; a monitor `min(.5, .4L)` wide, y0+.05..y0+.12, z h..h+.4, #2a2e37.

Old shading: cylinder's side x .82, top x 1.05; ball from x 1.3 at the upper left to x .8.

### F. The padlock (01 names it; `shapes.js:588-688`)

Drawn flat to the screen at the lid's height over the room's middle; `w = min(size * .26, 2.3)` t, size = the room's smaller side. For a texture, in units of w with (0,0) at the face's upper left: h .78, corner r .19, deep .11; the anchor is (.5, .6h). In this order:
1. Shadow: ellipse at (.6, h + deep + .04), radii .68 x .17, rgba(14,20,36,.34).
2. Shackle: sw .58, sh .52, th .13; two uprights at .5 ± (sw-th)/2 from y = r up to -sh + sw/2, an arc between them; butt ends. Three strokes: th #7c8696; .66th #c9d1dc; .24th #ffffff moved by (-.12th, -.1th).
3. The case's edge: the face's rounded rectangle moved down by deep, #9a5a12.
4. The face: vertical gradient #ffd866 at 0, #f6b93a at .55, #e09422 at 1; outline .02 (at least .3 of a map pixel), rgba(122,68,10,.55).
5. Cut to the face: a rounded rectangle at (.05, .045), .9 x h, corner .8r, line .035, rgba(255,255,255,.5); an ellipse at (.22, .12h), radii .5 x .3h, turned by -.5 rad, rgba(255,255,255,.2).
6. Keyhole, ky = .44h, kr = .085: a round plate at (.5, ky + .08h), radius .2, rgba(160,96,16,.4); a hole #4a2a08: a circle kr at (.5, ky) and a slot from ±.45kr at ky to ±.8kr at ky + .3h.

### G. The marble (01, 09 name it; `stairs.js:660-703`, the same at `gl/scene.js:628-672`)

A 160 x 160 tile, repeated at .3 of a map pixel. Base #cfd0ce; `r` = LCG 16807 from 4111, called in this order (it is data):
1. 70 clouds: x = 160r, y = 160r, radius = 6 + 22r, tone = r < .5 ? 150,152,150 : 232,232,230, alpha .18 + .2r in the middle to 0 at the edge.
2. 9 veins, round ends: x = 160r, y = 160r; six times x += (r - .5)*50, y += (r - .3)*30; then alpha .25 + .3r of 120,122,122; then width .6 + 1.4r.
3. 500 specks: alpha .35r of 110,112,112, then x = 160r, y = 160r, width 1 + 1.5r, height 1 + r.

### H. Two facts about laptops (08, 09)

1. The studio's laptop is drawn at y 8.75, but its record for "is somebody at it" says 8.76 (`studio.js:382-383`). Take 8.75.
2. Work Space east has three MacBooks that are **always open** (`open` in `workrow.js:125-128`): no record, they never light up and never shut. As ordinary laptops they would shut when nobody sits there. Hence `{always: true}`.

## 3. Open questions

| question | recommendation |
|---|---|
| The stairs clear places down to y 17.6 though the flight ends at 16.42. Clear only what is blocked? | No. Keep the longer rectangle: the ground there is the foot of the stairs, people walk on to it, and the old counts stay comparable. |
| Stand-ins (E) or real models for the editor's pieces? | Stand-ins first: they make every plan valid from the first day. Then the few pieces the two default plans still use as pictures (09 §2.6). |
| Appendix as code to paste, or build the rooms by hand? | Paste and type it. Then the first commit is comparable with the table in A, and any tidying after it is caught by the test. |
| Are the raw copies in `new/reference/src` kept? | Until A's test is green in `new/src`; it is the only place besides the old site with the painters. |

## 4. Appendix: the rooms of 09 in the notation of 08

Metres. `m.box(x0, x1, y0, y1, z0, z1, rgb, look?)`, `m.flat(x0, y0, x1, y1, css)`, `m.lining(x0, x1, y0, y1, css, side)`, `m.end({wall, seat})` closes a piece. The code is what was run for the table in A.

### common.js

```ts
function seeded(seed) { // Lehmer, one per call site: the order of the calls is data
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const inEll = (u, v, cu, cv, ru, rv) => ((u - cu) / ru) ** 2 + ((v - cv) / rv) ** 2 <= 1;
const inPoly = (u, v, pts) => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ui, vi] = pts[i], [uj, vj] = pts[j];
    if (vi > v !== vj > v && u < ((uj - ui) * (v - vi)) / (vj - vi) + ui) c = !c;
  }
  return c;
};
// a picture painted on a wall in cells of p metres: runs of one colour along a row are one box, null leaves the wall
const paint = (cols, rows, p, colour, put) => {
  for (let r = 0; r < rows; r++) {
    let start = 0, cur = null;
    for (let c = 0; c <= cols; c++) {
      const col = c < cols ? colour((c + 0.5) * p, (r + 0.5) * p) : null;
      const same = col && cur && col[0] === cur[0] && col[1] === cur[1] && col[2] === cur[2];
      if (!same) {
        if (cur) put(start * p, c * p, r * p, (r + 1) * p, cur);
        start = c;
        cur = col;
      }
    }
  }
};
```

### windows.js

WindowParts and the windows of the north walls; floor 1 WINDOWS1, floor 2 WINDOWS2.

```ts
const FACE = 0.11, SILL = 0, HEAD = 2.38, FRAME = [24, 24, 27], GLASS = [150, 176, 190], BLIND = [172, 174, 178], CASSETTE = [214, 216, 220];
const WINDOWS2 = [[7.65, 12.53], [13.13, 17.6]];
const WINDOWS1 = [[1.2, 4.6], [8.2, 9.15], [9.5, 11.6], [14.3, 17.5], [20.3, 23.6], [25.6, 29.6]];
function windowParts(at, a, b, d = 0) {
  const fr = 0.05, n = Math.max(1, Math.round((b - a) / 1.1)), w = (b - a) / n;
  const A = (x0, x1, z0, z1, d0, d1, rgb) => at(x0, x1, z0, z1, d + d0, d + d1, rgb);
  A(a, b, SILL, HEAD, 0, 0.002, GLASS); // the glass
  A(a + fr, b - fr, SILL + fr + 0.12, HEAD - fr - 0.1, 0.002, 0.006, BLIND); // the blinds, down to just over the sill
  for (let z = HEAD - fr - 0.2; z > SILL + fr + 0.2; z -= 0.12)
    A(a + fr, b - fr, z, z + 0.006, 0.006, 0.007, [188, 190, 194]);
  A(a + fr, b - fr, SILL + fr + 0.12, SILL + fr + 0.15, 0.006, 0.012, [128, 130, 134]);
  A(a + fr, b - fr, HEAD - fr - 0.1, HEAD - fr, 0.002, 0.05, CASSETTE); // the cassette the blinds roll into
  A(a, b, SILL, SILL + fr, 0.002, 0.04, FRAME);
  A(a, b, HEAD - fr, HEAD, 0.002, 0.04, FRAME);
  A(a, a + fr, SILL + fr, HEAD - fr, 0.002, 0.04, FRAME);
  A(b - fr, b, SILL + fr, HEAD - fr, 0.002, 0.04, FRAME);
  for (let k = 1; k < n; k++) {
    const x = a + k * w;
    A(x - 0.02, x + 0.02, SILL + fr, HEAD - fr - 0.1, 0.012, 0.03, FRAME);
  }
}// makeWindows(spans, face = FACE): one wall group of side n a window
function windows(m, spans, face = FACE) {
  for (const [a, b] of spans) {
    windowParts((x0, x1, z0, z1, d0, d1, c) => m.box(x0, x1, face + d0, face + d1, z0, z1, c), a, b);
    m.end({ wall: "n" });
  }
}
```

### shannon.js

Floor 2, c2.

```ts
const WHITE = [240, 240, 238], LEG = [232, 232, 230], CASTER = [40, 40, 44], KNOB = [92, 94, 100], PANEL = [234, 234, 232];
const FRAME = [26, 26, 29], SKIRT = [104, 98, 94], PLASTER = [238, 236, 230];
const X0 = 24.9, X1 = 30.7, Y1 = 8.93, YC = 6.13, GX = X0, FACE = 0.07, L = 0.015;
const WF = X0 + FACE, EF = X1 - FACE, NF = FACE, SF = Y1 - FACE, G0 = GX - 0.03, G1 = GX + 0.03;
const COL = [25.42, 26.3], COL_D = 0.45;
const BLINDS = [[26.5, 27.6], [27.64, 28.74], [28.78, 29.88]];
const POST = [7.68, 7.74], CLEAR = 7.25, PIL = [G1 + 0.07, 25.32], PIL_D = 0.15;
const ROWS = [1.0, 2.15, 3.3, 4.45, 5.6, 6.75], COLS = [25.9, 27.8, 29.7];
const TEACHER = [29.75, 7.85];
const PY = 2.2, PZ = 0.92, PW = 1.24, PH = 1.3, PCELL = 0.014;
const GLYPH = {
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"], L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"], A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"], U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"], D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"], E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"], S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"], H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"], N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"], O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"] };
const toSeg = (u, v, [au, av], [bu, bv]) => {
  const du = bu - au, dv = bv - av, t = Math.max(0, Math.min(1, ((u - au) * du + (v - av) * dv) / (du * du + dv * dv)));
  return Math.hypot(u - au - t * du, v - av - t * dv);
};
// the portrait, its outlines read off the photo of the wall: u to the right as seen from the room, v up
const SKIN = [204, 138, 60], SKIN_D = [172, 106, 44], SKIN_L = [226, 168, 90], SKIN_S = [140, 82, 34];
const HAIR = [128, 128, 132], HAIR_D = [70, 70, 76], HAIR_L = [190, 190, 194];
const NAVY = [[24, 30, 60], [34, 42, 80], [16, 20, 44], [20, 25, 52]];
const PAGE = [[244, 228, 228], [230, 206, 210], [212, 182, 188]], RED = [[204, 34, 28], [226, 58, 42], [160, 22, 20]];
const WASHC = [[218, 194, 198], [206, 178, 186]];
const HEAD = [[0.508, 1.1], [0.515, 1.19], [0.565, 1.255], [0.645, 1.295], [0.73, 1.285], [0.795, 1.24], [0.825, 1.17], [0.83, 1.09], [0.8, 1.02], [0.55, 0.96]];
const FACE_P = [[0.535, 1.15], [0.6, 1.178], [0.66, 1.192], [0.74, 1.18], [0.79, 1.15], [0.805, 1.09], [0.815, 1.02], [0.845, 0.975], [0.852, 0.925], [0.812, 0.865], [0.775, 0.82], [0.73, 0.8], [0.67, 0.83], [0.615, 0.885], [0.57, 0.945], [0.545, 1.0], [0.532, 1.08]];
const NECK = [[0.73, 0.8], [0.81, 0.86], [0.855, 0.92], [0.885, 0.87], [0.86, 0.83], [0.8, 0.78], [0.74, 0.77]];
const SHIRT = [[0.715, 0.79], [0.8, 0.84], [0.855, 0.92], [0.885, 0.85], [0.775, 0.67], [0.7, 0.51], [0.688, 0.6], [0.7, 0.74]];
const TIE = [[0.745, 0.757], [0.776, 0.752], [0.77, 0.69], [0.745, 0.59], [0.727, 0.578], [0.738, 0.69]];
const BODY = [[0.61, 0.7], [0.72, 0.79], [0.88, 0.88], [0.98, 0.87], [1.11, 0.835], [1.165, 0.78], [1.185, 0.68], [1.185, 0.35], [1.165, 0.07], [1.13, 0.04], [0.76, 0.005], [0.75, 0.12], [0.62, 0.2], [0.4, 0.255], [0.39, 0.325], [0.55, 0.36], [0.565, 0.45], [0.575, 0.6]];
const PAGES = [[0.006, 0.285], [0.2, 0.3], [0.4, 0.272], [0.6, 0.258], [0.93, 0.215], [0.77, 0.19], [0.55, 0.172], [0.3, 0.142], [0.2, 0.18], [0.05, 0.25]];
const COVER = [[-0.004, 0.29], [0.2, 0.3], [0.4, 0.272], [0.6, 0.258], [0.94, 0.215], [0.9, 0.185], [0.76, 0.155], [0.44, 0.08], [0.27, 0.055], [0.05, 0.205]];
const HAND_UP = [[0.233, 0.301], [0.273, 0.321], [0.341, 0.326], [0.38, 0.322], [0.387, 0.27], [0.319, 0.256], [0.25, 0.285]];
const HAND_LOW = [[0.284, 0.114], [0.398, 0.142], [0.546, 0.125], [0.694, 0.105], [0.7, 0.034], [0.637, 0.014], [0.489, 0.02], [0.375, 0.065], [0.296, 0.085]];
const WASH = [[0.54, 0.62], [0.55, 0.8], [0.6, 0.86], [0.68, 0.84], [0.76, 0.87], [0.81, 0.92], [0.84, 1.06], [0.9, 1.06], [0.93, 0.97], [1.0, 0.915], [1.12, 0.885], [1.205, 0.845], [1.228, 0.74], [1.232, 0.4], [1.218, 0.08], [1.17, 0.012], [1.05, -0.005], [0.95, 0.04], [0.8, 0.1], [0.6, 0.38]];
const LAPEL_R = [[0.92, 0.845], [0.72, 0.51]], LAPEL_L = [[0.655, 0.75], [0.69, 0.51]], ARM = [[0.62, 0.69], [0.6, 0.36]];
const FO = [0.6485, 1.0285], FE1 = [0.923, 0.385], FE2 = [-0.385, 0.923];
function portrait(u, v) {
  const n = Math.sin(u * 41 + v * 15) * Math.sin(u * 17 - v * 33) + Math.sin((u + v) * 59) * 0.5;
  if (u > 0.688 && u < 0.734 && v < 0.105) return Math.abs(v - 0.05) < 0.012 ? [168, 170, 176] : [84, 86, 92];
  if (u >= 0.734 && u < 0.752 && v < 0.115) return [244, 244, 240];
  if (inPoly(u, v, HAND_LOW))
    return toSeg(u, v, [0.3, 0.1], [0.5, 0.09]) < 0.008 || toSeg(u, v, [0.4, 0.13], [0.55, 0.11]) < 0.007
      ? SKIN_D
      : n > 0.35
        ? SKIN_L
        : SKIN;
  if (inPoly(u, v, HAND_UP)) return toSeg(u, v, [0.26, 0.3], [0.37, 0.3]) < 0.006 ? SKIN_D : n > 0.2 ? SKIN_L : SKIN;
  if (u > 0.38 && u < 0.41 && v > 0.258 && v < 0.33) return [244, 244, 240];
  if (inPoly(u, v, PAGES)) {
    const e = Math.abs(((v - 0.142 - (u - 0.3) * 0.11) * 160) % 2);
    return u > 0.3 && e < 0.25 ? PAGE[2] : n > 0.3 ? PAGE[0] : PAGE[1];
  }
  if (inPoly(u, v, COVER))
    return toSeg(u, v, [0.0, 0.285], [0.28, 0.068]) < 0.012 ? RED[2] : n > 0.35 ? RED[1] : RED[0];
  if (inEll(u, v, 0.838, 1.035, 0.022, 0.045)) return inEll(u, v, 0.84, 1.035, 0.01, 0.03) ? SKIN_S : SKIN_D;
  if (inPoly(u, v, FACE_P)) {
    const pu = u - FO[0], pv = v - FO[1], s = pu * FE1[0] + pv * FE1[1], t = pu * FE2[0] + pv * FE2[1];
    for (const es of [-0.056, 0.056]) {
      const ds = s - es;
      if (t > 0.028 && t < 0.046 - Math.abs(ds) * 0.25 && Math.abs(ds) < 0.036) return [72, 46, 30]; // the brows
      if (Math.abs(ds) < 0.026 && t > 0.008 && t < 0.016) return [70, 44, 30]; // the lids
      if (Math.abs(ds - 0.003) < 0.009 && Math.abs(t) < 0.009)
        return Math.abs(ds - 0.003) < 0.004 ? [30, 30, 36] : [82, 104, 134]; // the eyes
      if (Math.abs(ds) < 0.024 && Math.abs(t) < 0.008) return [236, 226, 214];
      if (Math.abs(ds) < 0.026 && t > -0.022 && t < -0.01) return SKIN_D; // under the eyes
    }
    if (t < -0.105 && t > -0.122 && Math.abs(s - 0.004) < 0.022) return SKIN_S; // the nostrils
    if (t < -0.01 && t > -0.105 && s > -0.016 && s < -0.002) return SKIN_D; // the nose's side
    if (Math.abs(t + 0.153) < 0.007 && Math.abs(s) < 0.036) return [126, 62, 46]; // the mouth
    if (Math.abs(t + 0.176) < 0.006 && Math.abs(s) < 0.02) return SKIN_D; // under the lip
    if (s > 0.1 || t < -0.205 || (s > 0.07 && t < -0.05)) return n > 0.4 ? SKIN : SKIN_D; // the shaded side, the jaw
    if (s < -0.1 && t > -0.12) return n > -0.3 ? SKIN_L : SKIN; // the lit cheek
    return n > 0.55 ? SKIN_L : n < -0.6 ? SKIN_D : SKIN;
  }
  if (inPoly(u, v, HEAD)) {
    const streak = Math.sin(u * 140 + v * 60 + Math.sin(v * 31) * 2);
    if (inPoly(u, v, FACE_P.map(([a, b]) => [a + (a - 0.67) * 0.08, b + (b - 1.0) * 0.08])) )
      return HAIR_D; // its shade round the face
    return streak > 0.7 ? HAIR_L : streak < -0.75 || u > 0.8 ? HAIR_D : HAIR;
  }
  if (inPoly(u, v, TIE)) return v > 0.72 ? [26, 58, 140] : n > 0.3 ? [56, 100, 196] : [36, 78, 170];
  if (inPoly(u, v, SHIRT)) return toSeg(u, v, [0.72, 0.79], [0.775, 0.72]) < 0.006 ? [196, 196, 196] : [246, 246, 242];
  if (inPoly(u, v, NECK)) return SKIN_S;
  if (inPoly(u, v, BODY)) {
    if (toSeg(u, v, ...LAPEL_R) < 0.006 || toSeg(u, v, ...LAPEL_L) < 0.005 || toSeg(u, v, ...ARM) < 0.005)
      return NAVY[2];
    if (u > 0.79 && u < 0.93 && Math.abs(v - 0.478 + (u - 0.79) * 0.05) < 0.008) return NAVY[1];
    if (u > 1.15 || toSeg(u, v, [0.62, 0.36], [0.75, 0.12]) < 0.02) return NAVY[2]; // the shaded edges
    const fold = Math.sin(u * 26 - v * 17 + Math.sin(v * 9) * 1.5);
    return fold > 0.9 ? NAVY[1] : fold < -0.92 ? NAVY[3] : NAVY[0];
  }
  if (u > 1.07 && u < 1.12 && Math.abs(v - 0.085 - (u - 1.07) * 0.3) < 0.006) return [120, 110, 120];
  if (inPoly(u + 0.012 * Math.sin(v * 53 + u * 7), v + 0.012 * Math.sin(u * 47), WASH))
    return n > 0 ? WASHC[0] : WASHC[1];
  return null;
}
const NAME = [["C", 0.876, 1.052], ["L", 0.91, 0.961], ["A", 0.946, 0.916], ["U", 1.0, 0.887], ["D", 1.062, 0.876], ["E", 1.135, 0.842], ..."SHANNON".split("").map((c, k) => ([c, 1.186, 0.751 - k * 0.074]))];
const NQ = [0.007, 0.0075];
  // the floor: big dark tiles, mottled a little, their seams darker (the room and the hallway's end alike)
  const fr = seeded(212);
  for (const [x0, y0, x1, y1] of [[G1, NF, EF, SF]]) {
    m.flat(x0, y0, x1, y1, "#57514d");
    for (let x = x0; x < x1 - 0.05; x += 0.6)
      for (let y = y0; y < y1 - 0.05; y += 0.6) {
        if (fr() < 0.45)
          m.flat(x + 0.1 + fr() * 0.2, y + 0.08 + fr() * 0.2, Math.min(x1, x + 0.35 + fr() * 0.2), Math.min(y1, y + 0.3 + fr() * 0.2), fr() < 0.5 ? "#5d5752" : "#514b47");
      }
  }
  for (let x = WF + 0.6; x < EF; x += 0.6) m.flat(x, NF, x + 0.012, SF, "#48433f");
  for (let y = NF + 0.6; y < SF; y += 0.6)
    m.flat(y < YC ? WF : G1, y, EF, y + 0.012, "#48433f");
  m.flat(WF, NF, COL[0], COL_D, "#45403c");
  m.flat(WF, NF, COL[0], NF + 0.22, "#3c3734");
  // the walls' linings, the column (the glass partition is a pane, below)
  m.lining(WF + L, COL[0], NF, NF + L, "#d6d4ce", "n");
  m.lining(COL[0], COL[1], NF, COL_D, "#eeece6", "n");
  m.lining(COL[1], EF - L, NF, NF + L, "#ecebe6", "n");
  m.lining(WF, WF + L, NF, YC, "#ebe9e3", "w");
  m.lining(EF - L, EF, NF, SF, "#ecebe6", "e");
  m.lining(PIL[0], EF - L, SF - L, SF, "#ecebe6", "s"); // the recess's back the column the north wall the west wall the east wall the south wall
  m.block(WF, COL[1], NF, COL_D);
  // the north wall: the recess (its skirting, a socket), the column; the blinds from the column on
  {
    const f = NF + L, at = (u0, u1, z0, z1, d0, d1, c, y = f) => m.box(u0, u1, y + d0, y + d1, z0, z1, c);
    at(WF + L, COL[0], 0, 2.38, 0, 0.001, [214, 212, 206]);
    at(WF + L, COL[0], 0, 0.07, 0.001, 0.008, SKIRT);
    at(COL[0] - 0.2, COL[0] - 0.06, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]); // a socket by the column
    m.end({ wall: "n" });
    at(COL[0], COL[1], 0, 2.38, 0, 0.001, [238, 236, 230], COL_D);
    at(COL[0], COL[1], 0, 0.07, 0.001, 0.008, SKIRT, COL_D);
    m.end({ wall: "n" });
    at(COL[1], EF - L, 0, 2.38, 0, 0.001, PLASTER);
    at(COL[1], EF - L, 0, 0.07, 0.001, 0.008, SKIRT);
    windowParts(at, BLINDS[0][0], BLINDS[BLINDS.length - 1][1], 0.001); // the windows, floor to ceiling, the grey blinds down (windows.js)
    at(30.1, 30.22, 2.24, 2.34, 0.001, 0.1, [244, 244, 242]);
    at(30.13, 30.19, 2.2, 2.24, 0.03, 0.08, [40, 40, 44]);
    m.end({ wall: "n" });
  }
  // the west wall: plaster, the skirting, the black duct along its top into the recess
  {
    const f = WF + L, at = (u0, u1, z0, z1, d0, d1, c) => m.box(f + d0, f + d1, u0, u1, z0, z1, c);
    at(NF, COL_D, 0, 2.38, 0, 0.001, [214, 212, 206]); // (in the pit, shaded)
    at(COL_D, YC, 0, 2.38, 0, 0.001, PLASTER);
    at(NF, YC, 0, 0.07, 0.001, 0.008, SKIRT);
    at(NF + L, YC - 0.05, 2.12, 2.36, 0.001, 0.25, [30, 30, 33]); // the duct
    at(2.4, 2.56, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]);
    m.end({ wall: "w" });
  }
  // the east wall: the portrait, the name beside it, sockets
  {
    const f = EF - L, at = (u0, u1, z0, z1, d0, d1, c) => m.box(f - d1, f - d0, u0, u1, z0, z1, c);
    at(NF, SF - L, 0, 2.38, 0, 0.001, PLASTER);
    at(NF, SF - L, 0, 0.07, 0.001, 0.008, SKIRT);
    paint(Math.round(PW / PCELL), Math.round(PH / PCELL), PCELL, portrait, (u0, u1, z0, z1, c) => at(PY + u0, PY + u1, PZ + z0, PZ + z1, 0.001, 0.0025, c));
    for (const [ch, u0, top] of NAME)
      GLYPH[ch].forEach((row, r) => [...row].forEach((v, c) => {
          if (v === "1")
            at(PY + u0 + c * NQ[0], PY + u0 + (c + 1) * NQ[0], PZ + top - (r + 1) * NQ[1], PZ + top - r * NQ[1], 0.0025, 0.004, [58, 54, 54]);
        }));
    for (const y of [5.3, 7.6]) {
      at(y, y + 0.16, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]);
      at(y + 0.03, y + 0.06, 0.32, 0.36, 0.015, 0.016, [150, 150, 154]);
    }
    m.end({ wall: "e" });
  }
  // the south wall: the whiteboard of four panels (aluminium edges, a shine, grey smudges)
  {
    const f = SF - L, at = (x0, x1, z0, z1, d0, d1, c) => m.box(x0, x1, f - d1, f - d0, z0, z1, c);
    at(PIL[0], EF - L, 0, 2.38, 0, 0.001, PLASTER);
    at(PIL[1], EF - L, 0, 0.07, 0.001, 0.008, SKIRT);
    const panels = [[26.0, 26.8], [26.81, 27.8], [27.81, 28.8], [28.81, 29.5]], sr = seeded(404);
    for (const [x0, x1] of panels) {
      at(x0, x1, 1.0, 2.12, 0.001, 0.012, [196, 198, 202]);
      at(x0 + 0.015, x1 - 0.015, 1.015, 2.105, 0.012, 0.014, [248, 248, 247]);
      at(x0 + 0.12, x0 + 0.4, 1.86, 1.875, 0.014, 0.015, [232, 235, 239]); // a shine
      for (let k = 0; k < 3; k++) {
        const sx = x0 + 0.05 + sr() * (x1 - x0 - 0.25), sz = 1.08 + sr() * 0.65;
        at(sx, sx + 0.06 + sr() * 0.14, sz, sz + 0.03 + sr() * 0.06, 0.014, 0.015, [222, 222, 220]);
      }
    }
    at(25.95, 26.0, 1.2, 1.9, 0.001, 0.002, [214, 212, 206]); // grey along its end
    at(PIL[0], PIL[1], 0, 2.38, 0.001, PIL_D, [240, 238, 232]); // the pilaster
    at(PIL[0], PIL[1], 0, 0.07, PIL_D, PIL_D + 0.007, SKIRT);
    at(PIL[0] + 0.06, PIL[0] + 0.24, 1.42, 1.68, PIL_D, PIL_D + 0.002, [250, 250, 248]); // the notice
    at(PIL[0] + 0.08, PIL[0] + 0.22, 1.63, 1.66, PIL_D + 0.002, PIL_D + 0.003, [40, 60, 120]);
    for (let z = 1.46; z < 1.6; z += 0.028)
      at(PIL[0] + 0.08, PIL[0] + 0.21, z, z + 0.008, PIL_D + 0.002, PIL_D + 0.003, [110, 110, 114]);
    at(PIL[0] + 0.1, PIL[0] + 0.22, 1.02, 1.05, PIL_D, PIL_D + 0.1, [40, 40, 44]); // the sanitiser's bracket
    at(PIL[0] + 0.115, PIL[0] + 0.205, 1.05, 1.24, PIL_D + 0.01, PIL_D + 0.09, [88, 170, 92]);
    at(PIL[0] + 0.14, PIL[0] + 0.18, 1.24, 1.29, PIL_D + 0.03, PIL_D + 0.07, [236, 236, 234]);
    at(30.0, 30.16, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]);
    m.end({ wall: "s" });
  }
  // the glass partition (glass.js, the same from both sides): the black rails, the post by the door
  m.pane({ ax: 0, c: GX, lo: YC, hi: SF, t: G1 - G0, n: [-1, 0], bands: [{ u0: YC, u1: CLEAR, z0: 0.3, z1: 1.28, c: FROST }, { u0: YC, u1: CLEAR, z0: 1.28, z1: 1.42, c: [214, 222, 222] }, { u0: YC, u1: CLEAR, z0: 1.42, z1: 1.72, c: FROST }, { u0: POST[1], u1: SF, z0: 0.05, z1: 2.32, c: FROST }], bottom: 0.05, topRail: 0.06, posts: [POST], handles: [{ u: 8.6325, z0: 0.42, z1: 1.22 }], texts: [{ text: "SHANNON", u0: 7.8, u1: 8.62, align: "left", top: 1.548, q: 0.02, qz: 0.024, c: [196, 206, 206] }, { text: "CLAUDE", u0: 7.8, u1: 8.62, align: "left", top: 1.64, q: 0.008, qz: 0.0075, c: [196, 206, 206] }]});
  // the desks: a folding training table (white legs on castors, the panel on the south side) or, in the middle column
  const folding = (tx, ty, w, d, h = 0.73) => {
    const x0 = tx - w / 2, x1 = tx + w / 2, y0 = ty - d / 2, y1 = ty + d / 2;
    m.box(x0, x1, y0, y1, h - 0.03, h, WHITE, { edge: "rgba(170,170,166,.9)" });
    for (const x of [x0 + 0.06, x1 - 0.1]) {
      m.box(x, x + 0.04, y0 + 0.02, y1 - 0.02, 0.05, 0.085, LEG);
      for (const y of [y0 + 0.03, y1 - 0.07]) m.box(x + 0.005, x + 0.035, y, y + 0.04, 0, 0.05, CASTER);
      m.box(x + 0.005, x + 0.035, ty - 0.02, ty + 0.02, 0.085, h - 0.06, LEG);
      m.box(x - 0.005, x + 0.045, y0 + 0.04, y1 - 0.04, h - 0.06, h - 0.03, LEG);
      const out = x < tx ? x - 0.017 : x + 0.045;
      m.box(out, out + 0.012, ty - 0.04, ty + 0.04, h - 0.13, h - 0.05, KNOB);
    }
    m.box(x0 + 0.13, x1 - 0.13, y1 - 0.04, y1 - 0.025, 0.26, h - 0.06, PANEL);
  };
  const framed = (tx, ty, w, d, h = 0.74) => {
    const x0 = tx - w / 2, x1 = tx + w / 2, y0 = ty - d / 2, y1 = ty + d / 2, n = 8;
    m.box(x0, x1, y0, y1, h - 0.03, h, WHITE, { edge: "rgba(60,60,64,.9)" });
    for (const x of [x0 + 0.05, x1 - 0.08]) {
      m.box(x, x + 0.03, y0 + 0.02, y1 - 0.02, 0, 0.03, FRAME); // the foot
      m.box(x, x + 0.03, y0 + 0.02, y1 - 0.02, h - 0.06, h - 0.03, FRAME); // the arm under the top
      m.box(x, x + 0.03, y1 - 0.05, y1 - 0.02, 0.03, h - 0.06, FRAME); // the upright at the back
      for (let k = 0; k < n; k++) {
        const yy = ty - (ty - y0 - 0.02) * ((k + 0.5) / n);
        m.box(x, x + 0.03, yy - 0.015, yy + 0.015, 0.03 + ((h - 0.09) * k) / n, 0.03 + ((h - 0.09) * (k + 1)) / n, FRAME);
      }
    }
    m.box(x0 + 0.08, x1 - 0.08, y1 - 0.05, y1 - 0.02, 0.1, 0.13, FRAME); // the bar along the back
  };
  const laptop = (lx, ly, face, h) => {
    const s = -face;
    m.laptop(lx, ly, h, s > 0 ? "s" : "n");
  };
  const rnd = seeded(1948);
  for (const ty of ROWS)
    for (const tx of COLS) {
      const mid = tx === COLS[1], h = mid ? 0.74 : 0.73;
      (mid ? framed : folding)(tx, ty, 1.4, 0.4);
      laptop(tx - 0.35, ty - 0.05, -1, h); laptop(tx + 0.35, ty - 0.05, -1, h); m.end();
      m.block(tx - 0.7, tx + 0.7, ty - 0.2, ty + 0.2);
      for (const dx of [-0.35, 0.35])
        m.chair(tx + dx, ty - 0.34, { style: "nest", black: rnd() < 0.2 });
    }
  {
    const [tx, ty] = TEACHER, h = 0.73;
    folding(tx, ty, 1.0, 0.5);
    m.box(tx + 0.18, tx + 0.42, ty - 0.2, ty - 0.06, h, h + 0.1, [110, 170, 120]);
    m.box(tx + 0.26, tx + 0.34, ty - 0.16, ty - 0.1, h + 0.1, h + 0.13, [250, 250, 250]);
    m.box(tx - 0.42, tx - 0.28, ty - 0.18, ty - 0.165, h, h + 0.015, [40, 70, 170]);
    laptop(tx - 0.05, ty + 0.08, 1, h); m.end();
    m.block(tx - 0.5, tx + 0.5, ty - 0.25, ty + 0.25);
    m.chair(tx - 0.05, ty + 0.5, { tint: [40, 40, 44] });
  }  // returned: teacherSeat { x: 29.7, y: 8.31, flip: false, back: true, teacher: true }; rects [[24.9, 0, 30.7, 6.13], [24.9, 6.13, 30.7, 8.93]]; glassLine x 24.9, y 6.13..8.93
```

### turing.js

Floor 2, c4.

```ts
const WHITE = [240, 240, 238], LEG = [232, 232, 230], CASTER = [40, 40, 44], KNOB = [92, 94, 100], PANEL = [234, 234, 232];
const SKIRT = [96, 94, 92], PLASTER = [238, 237, 232];
const TINTS = [null, null, null, [226, 112, 36], [112, 30, 40], [126, 128, 134]]; // black (most), orange, burgundy, grey
const X0 = 0, X1 = 5.52, Y0 = 0, Y1 = 6.13, FACE = 0.07, L = 0.015;
const WF = X0 + FACE, EF = X1 - FACE, NF = Y0 + FACE, SF = Y1 - FACE;
const DOOR = [4.58, 5.39];
const BLINDS = [[0.3, 1.42], [1.46, 2.58], [2.62, 3.74]];
const TABLES = [[0.86, 1.27], [0.86, 3.07], [0.86, 4.87], [1.92, 1.27], [1.92, 3.07], [1.92, 4.87], [2.97, 1.31], [2.97, 3.11], [2.97, 4.9]];
const PY = 3.75, PZ = 1.06, MY = 4.75, MZ = 1.5;
// the portrait: u to the right as seen (north), v up, metres; null where the wall shows
const SKIN = [222, 160, 100], SKIN_D = [190, 124, 74], SKIN_L = [236, 186, 128], HAIR = [66, 38, 26], HAIR_L = [96, 58, 38];
const SUIT = [[96, 48, 32], [124, 66, 42], [70, 34, 24], [108, 56, 36]], OCHRE = [[226, 176, 108], [214, 156, 88], [234, 196, 136]];
const BODY = [[0.0, 0.0], [1.02, 0.0], [1.0, 0.18], [0.9, 0.34], [0.72, 0.43], [0.62, 0.5], [0.4, 0.5], [0.26, 0.42], [0.1, 0.3], [0.02, 0.16]];
const HEAD = [0.5, 0.8, 0.16, 0.23];
function portrait(u, v) {
  const n = Math.sin(u * 43 + v * 17) * Math.sin(u * 19 - v * 37) + Math.sin((u + v) * 53) * 0.5;
  const [cu, cv, ru, rv] = HEAD, du = (u - cu) / ru, dv = (v - cv) / rv;
  if (inEll(u, v, cu - 0.005, cv + 0.06, ru * 1.04, rv * 0.98) && (dv > 0.5 - Math.max(0, du) * 0.25 || (Math.abs(du) > 0.86 && dv > 0.1)) ) {
    if (Math.abs(du + 0.42) < 0.05 && dv > 0.55) return HAIR_L; // the parting
    return n > 0.4 ? HAIR_L : HAIR;
  }
  if (inEll(u, v, cu, cv, ru, rv)) {
    for (const s of [-1, 1]) {
      const eu = s * 0.36, ev = 0.12;
      if (Math.abs(du - eu) < 0.16 && Math.abs(dv - ev) < 0.05)
        return Math.abs(du - eu) < 0.07 ? [70, 116, 170] : [246, 240, 232]; // the eyes
      if (Math.abs(du - eu) < 0.2 && Math.abs(dv - 0.3) < 0.05) return [74, 44, 30]; // the brows
    }
    if (Math.abs(du - 0.04) < 0.07 && dv < 0.05 && dv > -0.32) return SKIN_D; // the nose's side
    if (dv < -0.5 && dv > -0.58 && Math.abs(du - 0.03) < 0.26) return [170, 92, 70]; // the mouth
    if (du < -0.68 || dv < -0.84) return SKIN_D; // the shade
    return n > 0.5 ? SKIN_L : SKIN;
  }
  if (inEll(u, v, cu - ru * 0.98, cv, 0.03, 0.05)) return SKIN_D; // the ear
  if (Math.abs(u - cu) < 0.08 && v > 0.44 && v < 0.6) return SKIN_D;
  if (inPoly(u, v, BODY)) {
    const dx = u - cu, vw = (v - 0.05) * 0.3;
    if (v > 0.05 && v < 0.5 && Math.abs(dx) < vw + 0.02) {
      if (Math.abs(dx) > vw) return SUIT[2]; // the lapels' edge
      if (Math.abs(dx) < 0.03 + (v > 0.44 ? 0.01 : 0)) return n > 0.3 ? [246, 150, 50] : [232, 124, 30]; // the tie
      return [244, 242, 236]; // the shirt
    }
    if (v < 0.03 && Math.sin(u * 37) + Math.sin(u * 13) > 1.1) return null;
    const k = Math.floor((n + 1.5) * 1.4 + Math.sin(u * 23 - v * 29)) % SUIT.length;
    return SUIT[(k + SUIT.length) % SUIT.length];
  }
  if (u > 0.6 && u < 1.06 - v * 0.3 + Math.sin(v * 31) * 0.025 && v > 0.08 && v < 0.88 + Math.sin(u * 23) * 0.04)
    return OCHRE[(Math.floor((n + 2) * 2) + 3) % 3];
  return null;
}
// the machine: the tape across, curling up at both ends to two reels, the head's works over its middle; u, v as above
const BIT = { 0: ["111", "101", "101", "101", "111"], 1: ["010", "110", "010", "010", "111"] };
function machine(u, v) {
  const ink = [86, 62, 40], tape = [236, 204, 140], tapeD = [214, 172, 104];
  for (const ru of [0.08, 0.58]) {
    if (Math.abs(u - ru) < 0.008 && v > 0.33 && v < 0.43) return [70, 70, 76];
    if (inEll(u, v, ru, 0.3, 0.07, 0.035)) return inEll(u, v, ru, 0.3, 0.055, 0.025) ? tapeD : ink;
  }
  if (v > 0.06 && v < 0.15 && u > 0.04 && u < 0.62) {
    if (v < 0.068 || v > 0.142) return ink;
    const cell = Math.floor((u - 0.06) / 0.05), cu = u - 0.06 - cell * 0.05;
    const digit = "0101101010"[cell];
    if (digit && cu > 0.012 && cu < 0.038) {
      const c = Math.floor((cu - 0.012) / 0.0087), r = 4 - Math.floor((v - 0.08) / 0.011);
      if (r >= 0 && r < 5 && BIT[digit][r][c] === "1") return ink;
    }
    return tape;
  }
  for (const [x, s] of [[0.04, 1], [0.62, -1]])
    if (v >= 0.06 && v < 0.3 && Math.abs(u - (x + s * 0.0 - s * Math.sin((v - 0.06) * 6) * 0.02)) < 0.022)
      return v > 0.27 ? ink : tape;
  if (u > 0.24 && u < 0.42 && v > 0.15 && v < 0.42) {
    if (inEll(u, v, 0.29, 0.25, 0.03, 0.03) || inEll(u, v, 0.37, 0.32, 0.028, 0.028)) return [96, 98, 108];
    if (Math.abs(u - 0.33) < 0.012 && v > 0.38) return [240, 140, 40];
    if (u < 0.25 || u > 0.41 || v > 0.41) return [70, 72, 80];
    return (Math.floor(u * 60) + Math.floor(v * 60)) % 3 ? [168, 170, 180] : [140, 142, 152];
  }
  if (inEll(u, v, 0.33, 0.12, 0.34, 0.1)) return [234, 200, 146];
  return null;
}
  // the floor: big dark tiles (60 cm), mottled a little, their seams darker
  m.flat(WF, NF, EF, SF, "#57514d");
  const fr = seeded(41);
  for (let x = WF; x < EF - 0.05; x += 0.6)
    for (let y = NF; y < SF - 0.05; y += 0.6) {
      if (fr() < 0.45)
        m.flat(x + 0.1 + fr() * 0.2, y + 0.08 + fr() * 0.2, Math.min(EF, x + 0.35 + fr() * 0.2), Math.min(SF, y + 0.3 + fr() * 0.2), fr() < 0.5 ? "#5d5752" : "#514b47");
    }
  for (let x = WF + 0.6; x < EF; x += 0.6) m.flat(x, NF, x + 0.012, SF, "#48433f");
  for (let y = NF + 0.6; y < SF; y += 0.6) m.flat(WF, y, EF, y + 0.012, "#48433f");
  // the walls' linings
  m.lining(WF, WF + L, NF, SF, "#eeece6", "w");
  m.lining(EF - L, EF, NF, SF, "#f2f2ef", "e");
  m.lining(WF + L, EF - L, NF, NF + L, "#eeece6", "n");
  m.lining(WF + L, DOOR[0], SF - L, SF, "#eeece6", "s");
  m.lining(DOOR[1], EF - L, SF - L, SF, "#eeece6", "s");
  // the west wall: the portrait, the machine's drawing, the projector hung in front of them
  {
    const f = WF + L, at = (u0, u1, z0, z1, d0, d1, c) => m.box(f + d0, f + d1, u0, u1, z0, z1, c);
    at(NF, SF, 0, 2.38, 0, 0.001, PLASTER);
    at(NF, SF, 0, 0.08, 0.001, 0.008, SKIRT);
    paint(Math.round(1.12 / 0.02), Math.round(1.12 / 0.02), 0.02, portrait, (u0, u1, z0, z1, c) => at(PY - u1, PY - u0, PZ + z0, PZ + z1, 0.001, 0.0025, c));
    paint(Math.round(0.66 / 0.012), Math.round(0.46 / 0.012), 0.012, machine, (u0, u1, z0, z1, c) => at(MY - u1, MY - u0, MZ + z0, MZ + z1, 0.001, 0.0025, c));
    const py = 2.12; // (north of his face, as in the photo)
    at(py - 0.03, py + 0.03, 2.27, 2.38, 0.36, 0.4, [60, 60, 64]); // the projector's rod
    at(py - 0.17, py + 0.17, 2.14, 2.27, 0.24, 0.54, [238, 238, 236]); // its body
    at(py - 0.12, py - 0.04, 2.17, 2.24, 0.54, 0.56, [60, 66, 76]); // the lens
    m.end({ wall: "w" });
  }
  // the north wall: the blinds; at the east end the notices, the remote, the sanitiser, the shelf
  {
    const f = NF + L, at = (u0, u1, z0, z1, d0, d1, c) => m.box(u0, u1, f + d0, f + d1, z0, z1, c);
    at(WF + L, EF - L, 0, 2.38, 0, 0.001, PLASTER);
    at(WF + L, EF - L, 0, 0.08, 0.001, 0.008, SKIRT);
    windowParts(at, BLINDS[0][0], BLINDS[BLINDS.length - 1][1], 0.001); // the windows, floor to ceiling, the grey blinds down (windows.js)
    at(3.86, 4.06, 1.48, 1.76, 0.001, 0.003, [250, 250, 248]); // a notice
    for (let z = 1.54; z < 1.72; z += 0.03) at(3.89, 4.03, z, z + 0.008, 0.003, 0.004, [110, 110, 114]);
    at(4.12, 4.2, 1.36, 1.49, 0.001, 0.02, [246, 246, 244]); // the remote's holder
    at(3.88, 3.98, 1.02, 1.24, 0.001, 0.09, [246, 246, 246]); // the sanitiser
    at(3.91, 3.95, 0.98, 1.02, 0.03, 0.06, [200, 200, 204]);
    at(3.8, 4.1, 0.86, 0.88, 0.001, 0.13, [28, 28, 31]); // the shelf
    at(3.85, 3.91, 0.88, 1.0, 0.03, 0.09, [80, 150, 110]);
    at(0.12, 0.24, 2.24, 2.34, 0.001, 0.1, [244, 244, 242]); // the dome camera
    at(0.15, 0.21, 2.2, 2.24, 0.03, 0.08, [40, 40, 44]);
    m.end({ wall: "n" });
  }
  // the whiteboard wall: white, smudged grey by the markers (wiped patches), the sockets
  {
    const f = EF - L, at = (u0, u1, z0, z1, d0, d1, c) => m.box(f - d1, f - d0, u0, u1, z0, z1, c);
    at(NF, SF, 0, 2.38, 0, 0.001, [246, 246, 243]);
    at(NF, SF, 0, 0.08, 0.001, 0.008, SKIRT);
    const r = seeded(13);
    for (let k = 0; k < 140; k++) {
      const u = 0.5 + r() * 4.8, z = 0.8 + r() * 1.4, w = 0.03 + r() * 0.12, h = 0.01 + r() * 0.03;
      at(u, u + w, z, z + h, 0.001, 0.0018, r() < 0.5 ? [236, 236, 233] : [229, 229, 226]);
    }
    for (const y of [2.2, 4.35]) {
      at(y, y + 0.16, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]);
      at(y + 0.03, y + 0.06, 0.32, 0.36, 0.015, 0.016, [150, 150, 154]);
      at(y + 0.1, y + 0.13, 0.32, 0.36, 0.015, 0.016, [150, 150, 154]);
    }
    m.end({ wall: "e" });
  }
  // the south wall: plaster, the skirting, the door's white frame, a socket by it
  {
    const f = SF - L, at = (x0, x1, z0, z1, d0, d1, c) => m.box(x0, x1, f - d1, f - d0, z0, z1, c);
    at(WF + L, DOOR[0], 0, 2.38, 0, 0.001, PLASTER);
    at(WF + L, DOOR[0] - 0.07, 0, 0.08, 0.001, 0.008, SKIRT);
    at(DOOR[0] - 0.07, DOOR[0], 0, 2.12, 0.001, 0.025, [248, 248, 246]);
    at(4.3, 4.38, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]);
    m.end({ wall: "s" });
    at(DOOR[1], EF - L, 0, 2.38, 0, 0.001, PLASTER);
    at(DOOR[1], DOOR[1] + 0.06, 0, 2.12, 0.001, 0.025, [248, 248, 246]);
    m.end({ wall: "s" });
  }
  // the training tables, as in Donald Knuth (knuth.js): a white top on two white legs on castors
  const table = (tx, ty, w, d, panel, h = 0.73) => {
    const x0 = tx - w / 2, x1 = tx + w / 2, y0 = ty - d / 2, y1 = ty + d / 2;
    m.box(x0, x1, y0, y1, h - 0.03, h, WHITE, { edge: "rgba(170,170,166,.9)" });
    for (const y of [y0 + 0.06, y1 - 0.1]) {
      m.box(x0 + 0.02, x1 - 0.02, y, y + 0.04, 0.05, 0.085, LEG);
      for (const x of [x0 + 0.03, x1 - 0.07]) m.box(x, x + 0.04, y + 0.005, y + 0.035, 0, 0.05, CASTER);
      m.box(tx - 0.02, tx + 0.02, y + 0.005, y + 0.035, 0.085, h - 0.06, LEG);
      m.box(x0 + 0.04, x1 - 0.04, y - 0.005, y + 0.045, h - 0.06, h - 0.03, LEG);
      const out = y < ty ? y - 0.017 : y + 0.045;
      m.box(tx - 0.04, tx + 0.04, out, out + 0.012, h - 0.13, h - 0.05, KNOB);
    }
    const px = panel > 0 ? x1 - 0.04 : x0 + 0.025;
    m.box(px, px + 0.015, y0 + 0.13, y1 - 0.13, 0.26, h - 0.06, PANEL);
  };
  const laptop = (lx, ly, face, h = 0.73) => {
    const s = -face;
    m.laptop(lx, ly, h, s > 0 ? "e" : "w");
  };
  const rnd = seeded(1912);
  for (const [tx, ty] of TABLES) {
    table(tx, ty, 0.4, 1.4, 1);
    laptop(tx - 0.05, ty - 0.35, -1); laptop(tx - 0.05, ty + 0.35, -1); m.end();
    m.block(tx - 0.2, tx + 0.2, ty - 0.7, ty + 0.7);
    for (const dy of [-0.35, 0.35])
      m.chair(tx - 0.41, ty + dy, { tint: TINTS[Math.floor(rnd() * TINTS.length)] });
  }
  {
    const tx = 4.27, ty = 1.11, h = 0.73;
    table(tx, ty, 0.5, 1.0, -1);
    m.box(tx - 0.2, tx - 0.06, ty - 0.45, ty - 0.2, h, h + 0.1, [110, 170, 120]);
    m.box(tx - 0.16, tx - 0.1, ty - 0.37, ty - 0.28, h + 0.1, h + 0.13, [250, 250, 250]);
    m.box(tx - 0.18, tx + 0.04, ty + 0.2, ty + 0.44, h, h + 0.012, [112, 86, 62]); // the cloth
    m.box(tx - 0.12, tx - 0.02, ty + 0.3, ty + 0.32, h + 0.012, h + 0.03, [30, 30, 34]); // the marker on it
    laptop(tx + 0.05, ty - 0.02, 1); m.end();
    m.block(tx - 0.25, tx + 0.25, ty - 0.5, ty + 0.5);
    m.chair(4.94, ty, { tint: [126, 128, 134] });
    const bx = 5.27, by = 2.45;
    m.box(bx - 0.12, bx + 0.12, by - 0.12, by + 0.12, 0, 0.36, [24, 24, 27]);
    m.box(bx - 0.1, bx + 0.1, by - 0.1, by + 0.1, 0.36, 0.365, [56, 56, 60]);
    m.end();
    m.block(bx - 0.12, bx + 0.12, by - 0.12, by + 0.12);
  }  // returned: area [0, 0, 5.52, 6.13]; no places (the seats are the plan's)
```

### shockley.js

Floor 2, c5.

```ts
const TOP = [242, 242, 240], EDGE = [118, 70, 42], FRAME = [26, 26, 29], SKIRT = [96, 94, 92], PLASTER = [238, 236, 230];
const X0 = 0, X1 = 4.45, Y0 = 9.24, Y1 = 18.09, FACE = 0.07, L = 0.015;
const WF = X0 + FACE, EF = X1 - FACE, NF = Y0 + FACE, SF = Y1 - FACE;
const DOOR = [3.53, 4.34];
const COLS = [0.98, 3.25], ROWS = [10.55, 11.8, 13.05, 14.3, 15.55, 16.8], TEACHER = [3.25, 17.2];
const MX = 0.62, MZ = 1.0;
// the painting, as colours over its box: u to the right as seen (east), v up, metres
const pick = (n, list) => list[Math.max(0, Math.min(list.length - 1, Math.floor(((n + 1.2) / 2.4) * list.length)))];
function face(u, v, h, n) {
  const [cu, cv, ru, rv] = h.head;
  const inHead = inEll(u, v, cu, cv, ru, rv);
  const hairBox = inEll(u, v, cu, cv + rv * 0.12, ru * 1.1, rv * 1.02);
  if (!inHead && !hairBox) {
    if (inEll(u, v, cu - ru * 0.98, cv - rv * 0.05, ru * 0.16, rv * 0.2) || inEll(u, v, cu + ru * 0.98, cv - rv * 0.05, ru * 0.16, rv * 0.2) )
      return h.skinD; // ears
    return undefined;
  }
  const du = (u - cu) / ru, dv = (v - cv) / rv;
  if (h.hair === "back" && (dv > 0.42 || (dv > 0.05 && Math.abs(du) > 0.86)))
    return n > 0.5 ? [72, 60, 52] : [38, 32, 30];
  if (h.hair === "sides" && ((dv > 0.0 && dv < 0.6 && Math.abs(du) > 0.82) || !inHead))
    return inHead || dv < 0.65 ? (n > 0 ? [226, 224, 216] : [196, 194, 188]) : undefined;
  if (h.hair === "full" && (dv > 0.5 || (dv > 0.0 && Math.abs(du) > 0.84) || !inHead))
    return n > 0.1 ? [244, 244, 240] : [212, 212, 208];
  if (!inHead) return undefined;
  for (const s of [-1, 1]) {
    const eu = s * 0.38, ev = 0.12, r = Math.hypot(du - eu, (dv - ev) * 1.3);
    if (h.glasses && r > 0.24 && r < 0.33) return [46, 40, 38];
    if (r < 0.09) return [56, 46, 40];
  }
  if (h.glasses && Math.abs(dv - 0.12) < 0.05 && Math.abs(du) < 0.1) return [46, 40, 38]; // the bridge
  if (Math.abs(dv - 0.38) < 0.05 && Math.abs(Math.abs(du) - 0.38) < 0.2) return h.brow;
  if (Math.abs(du + 0.08) < 0.06 && dv < 0.05 && dv > -0.3) return h.skinD;
  if (h.moustache && dv < -0.34 && dv > -0.5 && Math.abs(du) < 0.42) return [246, 246, 242];
  if (dv < -0.5 && dv > -0.6 && Math.abs(du) < (h.smile ? 0.34 : 0.24)) return [150, 82, 74];
  if (Math.abs(du) > 0.72) return h.skinD;
  if (dv > 0.5 && n > 0) return h.skinL;
  return n > 0.6 ? h.skinL : h.skin;
}
const SHOCKLEY = {
  head: [0.55, 0.92, 0.17, 0.24], hair: "back", glasses: true, brow: [52, 42, 36], skin: [214, 172, 144], skinD: [184, 140, 114], skinL: [230, 192, 166] };
const BARDEEN = {
  head: [1.3, 1.0, 0.15, 0.21], hair: "sides", glasses: true, brow: [150, 140, 130], skin: [218, 170, 136], skinD: [186, 136, 104], skinL: [234, 192, 160] };
const BRATTAIN = {
  head: [1.98, 0.86, 0.175, 0.23], hair: "full", glasses: false, moustache: true, smile: true, brow: [220, 220, 214], skin: [226, 168, 128], skinD: [192, 130, 96], skinL: [240, 190, 152] };
const BODY_A = [[0.02, 0.0], [1.06, 0.0], [1.02, 0.3], [0.86, 0.5], [0.66, 0.62], [0.44, 0.62], [0.24, 0.5], [0.08, 0.3]];
const BODY_B = [[0.96, 0.18], [1.68, 0.18], [1.66, 0.42], [1.52, 0.66], [1.38, 0.74], [1.22, 0.74], [1.08, 0.66], [0.98, 0.42]];
const BODY_C = [[1.42, 0.0], [2.56, 0.0], [2.5, 0.28], [2.32, 0.46], [2.1, 0.56], [1.86, 0.56], [1.64, 0.46], [1.48, 0.28]];
function painting(u, v) {
  const n = Math.sin(u * 41 + v * 13) * Math.sin(u * 17 - v * 31) + Math.sin((u - v) * 57) * 0.5;
  for (const [h, body, suit, shirt, tie] of ([[SHOCKLEY, BODY_A, [[30, 46, 96], [46, 72, 142], [64, 98, 170], [38, 58, 118]], [236, 236, 232], [28, 30, 40]], [BRATTAIN, BODY_C, [[34, 34, 42], [50, 50, 60], [70, 70, 80], [28, 28, 34]], [172, 202, 222], null]])) {
    const f = face(u, v, h, n);
    if (f) return f;
    if (inPoly(u, v, body)) {
      const cu = h.head[0], du = u - cu;
      const vw = (v - 0.34) * 0.36; // the shirt's V
      if (v > 0.34 && v < 0.64 && Math.abs(du) < vw + 0.012) {
        if (Math.abs(du) > vw - 0.012) return suit[0]; // the lapels' edge
        if (tie && Math.abs(du) < 0.03 && v < 0.6) return tie;
        return shirt.map(c => c - (n > 0.4 ? 14 : 0));
      }
      if (v < 0.03 && Math.sin(u * 37) + Math.sin(u * 11) > 1.2) return null; // its painted bottom
      return pick(n + Math.sin(u * 29 - v * 23) * 0.6, suit);
    }
    if (u > cu0(h) - 0.07 && u < cu0(h) + 0.07 && v > 0.56 && v < h.head[1] - h.head[3] * 0.7) return h.skinD; // the neck
  }
  const f = face(u, v, BARDEEN, n);
  if (f) return f;
  if (u > 1.25 && u < 1.36 && v > 0.7 && v < 0.82) return BARDEEN.skinD;
  if (inPoly(u, v, BODY_B)) {
    if (v > 0.44 && Math.abs(u - 1.3) < (v - 0.44) * 0.42 + 0.02) return n > 0.3 ? [244, 182, 64] : [226, 150, 44]; // the orange shirt
    if (v < 0.21 && Math.sin(u * 37) + Math.sin(u * 11) > 1.2) return null;
    return pick(n, [[78, 42, 30], [104, 58, 38], [128, 74, 46], [92, 50, 34]]);
  }
  return null;
}
const cu0 = h => h.head[0];
  // the floor: big dark tiles (60 cm), mottled a little, their seams darker
  m.flat(WF, NF, EF, SF, "#57514d");
  const fr = seeded(5);
  for (let x = WF; x < EF - 0.05; x += 0.6)
    for (let y = NF; y < SF - 0.05; y += 0.6) {
      if (fr() < 0.45)
        m.flat(x + 0.1 + fr() * 0.2, y + 0.08 + fr() * 0.2, Math.min(EF, x + 0.35 + fr() * 0.2), Math.min(SF, y + 0.3 + fr() * 0.2), fr() < 0.5 ? "#5d5752" : "#514b47");
    }
  for (let x = WF + 0.6; x < EF; x += 0.6) m.flat(x, NF, x + 0.012, SF, "#48433f");
  for (let y = NF + 0.6; y < SF; y += 0.6) m.flat(WF, y, EF, y + 0.012, "#48433f");
  // the walls' linings (as high as their wall: 1 m, rising to 2.4 m with it, see wallTop in app.js)
  m.lining(WF, WF + L, NF, SF, "#eeece6", "w");
  m.lining(EF - L, EF, NF, SF, "#eeece6", "e");
  m.lining(WF + L, DOOR[0], NF, NF + L, "#eeece6", "n");
  m.lining(DOOR[1], EF - L, NF, NF + L, "#eeece6", "n");
  m.lining(WF + L, EF - L, SF - L, SF, "#f2f1ec", "s");
  // the north wall: the painting; its names; the door's white frame; the skirting
  {
    const f = NF + L, at = (u0, u1, z0, z1, d0, d1, c) => m.box(u0, u1, f + d0, f + d1, z0, z1, c);
    at(WF + L, DOOR[0], 0, 2.38, 0, 0.001, PLASTER);
    at(WF + L, DOOR[0] - 0.07, 0, 0.08, 0.001, 0.008, SKIRT);
    paint(Math.round(2.6 / 0.02), Math.round(1.3 / 0.02), 0.02, painting, (u0, u1, z0, z1, c) => at(MX + u0, MX + u1, MZ + z0, MZ + z1, 0.001, 0.0025, c));
    const r = seeded(17);
    for (const [u, v] of [[0.2, 0.8], [1.02, 0.9], [2.22, 0.68]]) {
      for (let k = 0, uu = u; k < 11; k++) {
        const h = 0.012 + r() * 0.02;
        at(MX + uu, MX + uu + 0.008, MZ + v + k * 0.006, MZ + v + k * 0.006 + h, 0.001, 0.0025, [60, 56, 54]);
        uu += 0.011 + (k === 4 ? 0.02 : 0);
      }
    }
    at(DOOR[0] - 0.07, DOOR[0], 0, 2.12, 0.001, 0.025, [246, 246, 244]); // the door's frame
    m.end({ wall: "n" });
    at(DOOR[1], DOOR[1] + 0.07, 0, 2.12, 0.001, 0.025, [246, 246, 244]);
    at(DOOR[1] + 0.07, EF - L, 0, 0.08, 0.001, 0.008, SKIRT);
    m.end({ wall: "n" });
  }
  // the long walls: plaster, the skirting, the sockets, the black grilles of the air high up by the front
  {
    const w = WF + L, at = (u0, u1, z0, z1, d0, d1, c) => m.box(w + d0, w + d1, u0, u1, z0, z1, c);
    at(NF, SF, 0, 2.38, 0, 0.001, PLASTER);
    at(NF, SF, 0, 0.08, 0.001, 0.008, SKIRT);
    for (const y of [12.6, 16.2]) {
      at(y, y + 0.08, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]);
      at(y + 0.025, y + 0.055, 0.32, 0.36, 0.015, 0.016, [150, 150, 154]);
    }
    at(17.0, 17.3, 2.05, 2.3, 0.001, 0.02, [30, 30, 33]); // the grille
    for (let z = 2.08; z < 2.28; z += 0.04) at(17.02, 17.28, z, z + 0.012, 0.02, 0.022, [60, 60, 64]);
    m.end({ wall: "w" });
    const e = EF - L, at2 = (u0, u1, z0, z1, d0, d1, c) => m.box(e - d1, e - d0, u0, u1, z0, z1, c);
    at2(NF, SF, 0, 2.38, 0, 0.001, PLASTER);
    at2(NF, SF, 0, 0.08, 0.001, 0.008, SKIRT);
    at2(16.55, 16.85, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]); // three sockets
    for (const y of [16.58, 16.68, 16.78]) at2(y, y + 0.04, 0.32, 0.36, 0.015, 0.016, [150, 150, 154]);
    at2(12.1, 12.18, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]);
    at2(16.3, 16.6, 2.05, 2.3, 0.001, 0.02, [30, 30, 33]); // the grille
    for (let z = 2.08; z < 2.28; z += 0.04) at2(16.32, 16.58, z, z + 0.012, 0.02, 0.022, [60, 60, 64]);
    m.end({ wall: "e" });
  }
  // the front wall: white, the projector's picture falls on it; the small black holder by the east corner
  {
    const f = SF - L, at = (x0, x1, z0, z1, d0, d1, c) => m.box(x0, x1, f - d1, f - d0, z0, z1, c);
    at(WF + L, EF - L, 0, 2.38, 0, 0.001, [242, 241, 236]);
    at(WF + L, EF - L, 0, 0.08, 0.001, 0.008, SKIRT);
    at(3.6, 3.7, 1.0, 1.16, 0.001, 0.05, [28, 28, 31]);
    for (const x of [1.4, 3.0]) {
      at(x, x + 0.08, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]);
      at(x + 0.025, x + 0.055, 0.32, 0.36, 0.015, 0.016, [150, 150, 154]);
    }
    at(0.25, 0.37, 2.24, 2.34, 0.001, 0.1, [244, 244, 242]);
    at(0.28, 0.34, 2.2, 2.24, 0.03, 0.08, [40, 40, 44]);
    m.end({ wall: "s" });
  }
  // the tables: a white top with a brown edge on two black square loops (the foot along the depth on the floor
  const table = (x0, x1, y0, y1, h = 0.74) => {
    m.box(x0, x1, y0, y1, h - 0.026, h - 0.005, EDGE);
    m.box(x0, x1, y0, y1, h - 0.005, h, TOP, { edge: "rgba(110,66,40,.8)" });
    for (const x of [x0 + 0.05, x1 - 0.075]) {
      m.box(x, x + 0.025, y0 + 0.03, y1 - 0.03, 0, 0.025, FRAME);
      m.box(x, x + 0.025, y0 + 0.03, y1 - 0.03, h - 0.052, h - 0.026, FRAME);
      for (const y of [y0 + 0.03, y1 - 0.055]) m.box(x, x + 0.025, y, y + 0.025, 0.025, h - 0.052, FRAME);
    }
  };
  const laptop = (lx, ly, face, h = 0.74) => {
    const s = -face;
    m.laptop(lx, ly, h, s > 0 ? "s" : "n");
  };
  for (const tx of COLS)
    for (const ty of ROWS) {
      if (tx === TEACHER[0] && ty === ROWS[ROWS.length - 1]) continue; // (the teacher's table there)
      const y0 = ty - 0.12, y1 = ty + 0.38;
      table(tx - 0.7, tx + 0.7, y0, y1);
      for (const dx of [-0.35, 0.35]) {
        laptop(tx + dx, y0 + 0.14, -1);
        m.chair(tx + dx, ty - 0.33);
        m.place("desk", tx + dx, ty - 0.2, { flip: false, back: false });
      }
      m.end();
      m.block(tx - 0.7, tx + 0.7, y0, y1);
    }
  const teacherSeat = { i: TEACHER[0] + 0.2, j: TEACHER[1] + 0.51, flip: false, back: true, teacher: true };
  {
    const [tx, ty] = TEACHER, y0 = ty - 0.25, y1 = ty + 0.25, h = 0.74;
    table(tx - 0.7, tx + 0.7, y0, y1);
    m.box(tx + 0.36, tx + 0.6, y0 + 0.04, y0 + 0.18, h, h + 0.1, [232, 222, 200]); // the tissues
    m.box(tx + 0.4, tx + 0.56, y0 + 0.07, y0 + 0.15, h + 0.1, h + 0.112, [196, 176, 140]);
    m.box(tx + 0.44, tx + 0.52, y0 + 0.09, y0 + 0.13, h + 0.112, h + 0.17, [252, 252, 252]);
    m.box(tx + 0.12, tx + 0.22, y0 + 0.04, y0 + 0.1, h, h + 0.18, [70, 140, 220]); // the glass cleaner
    m.box(tx + 0.15, tx + 0.19, y0 + 0.05, y0 + 0.09, h + 0.18, h + 0.24, [246, 246, 246]);
    m.box(tx + 0.19, tx + 0.25, y0 + 0.055, y0 + 0.085, h + 0.21, h + 0.235, [246, 246, 246]);
    m.box(tx + 0.62, tx + 0.68, y0 + 0.06, y0 + 0.12, h, h + 0.05, [240, 100, 30]); // the plug
    m.box(tx - 0.3, tx - 0.18, y0 + 0.28, y0 + 0.36, h, h + 0.02, [90, 92, 98]); // the power bank
    m.box(tx + 0.46, tx + 0.58, y0 + 0.4, y0 + 0.41, h, h + 0.01, [30, 30, 34]); // the pen
    const lx = tx + 0.2, ly = y1 - 0.14, lap = laptop(lx, ly, 1);
    m.end();
    m.block(tx - 0.7, tx + 0.7, y0, y1);
    m.chair(lx, ty + 0.55); // (its back reaches 0.225 m behind: clear of the wall)
    const bx = EF - 0.17, by = SF - 0.17;
    m.box(bx - 0.13, bx + 0.13, by - 0.13, by + 0.13, 0, 0.38, [24, 24, 27]);
    m.box(bx - 0.11, bx + 0.11, by - 0.11, by + 0.11, 0.38, 0.385, [56, 56, 60]);
    m.end();
    m.block(bx - 0.13, bx + 0.13, by - 0.13, by + 0.13);
  }  // returned: teacherSeat; area [0, 9.24, 4.45, 18.09]
```

### proxima.js

Floor 2, m1.

```ts
const GREEN_L = [38, 94, 68], SKIRT = [150, 148, 144], SKIRT_G = [36, 58, 47], FRAME = [26, 26, 29];
const X0 = 4.45, X1 = 7.4, Y0 = 7.7, Y1 = 11.1, FACE = 0.07, L = 0.015;
const WF = X0 + FACE, EF = X1 - FACE, NF = Y0 + 0.05, SF = Y1 - FACE;
const EAST_COL = [6.8, 9.3, 10.25], COLUMN = [5.0, 5.57, 9.3, 10.25], TABLE = [5.68, 6.7, 9.53, 10.03], BAG = [6.95, 10.64];
const GLASS = [X0 + FACE, X1 - FACE], G0 = 11.06, G1 = 11.12;
// the bean bag's print: the colour at a point of its surface (a: round it 0..1, h: up it 0..1)
const CREAM = [234, 214, 168], NAVY = [38, 52, 84], RED = [196, 50, 42], TEAL = [104, 176, 182], SKY = [158, 204, 216], MUSTARD = [218, 172, 70], ORANGE = [224, 128, 50], INK = [30, 28, 28];
function label(a, h) {
  const U = a * 2.7, V = h; // metres round it, metres up
  const row = Math.floor(V / 0.17), sh = (row % 2) * 0.12, col = Math.floor((U + sh) / 0.24);
  const lu = (U + sh) / 0.24 - col, lv = V / 0.17 - row, kind = (((col * 7 + row * 11) % 10) + 10) % 10;
  const round = Math.hypot((lu - 0.5) * 1.4, lv - 0.5);
  switch (kind) {
    case 0:
      return lv > 0.38 && lv < 0.58 && lu > 0.12 && lu < 0.88 && Math.floor(lu * 9) % 3 ? NAVY : CREAM; // "Vintage" in navy
    case 1:
      return lv > 0.42 && lv < 0.56 && lu > 0.1 && lu < 0.9 ? INK : CREAM; // a line of print
    case 2:
    case 7:
      return lv < 0.3 || lv > 0.7 ? RED : lu > 0.12 && lu < 0.88 && Math.floor(lu * 8) % 2 ? INK : CREAM; // "EXCLUSIVE": red, a cream band, lettered
    case 3:
      return lv > 0.15 && lv < 0.85 ? (Math.abs(lv - 0.5) < 0.1 && lu > 0.2 && lu < 0.8 ? NAVY : TEAL) : CREAM; // a teal tag
    case 4:
      return lv > 0.1 && lv < 0.9 && lu > 0.08 && lu < 0.92
        ? Math.abs(lv - 0.5) < 0.1 && lu > 0.2 && lu < 0.8
          ? RED
          : SKY
        : CREAM; // a pale blue tag
    case 5:
      return round < 0.42 ? (round < 0.22 ? CREAM : MUSTARD) : CREAM; // a round stamp
    case 6:
      return lv > 0.2 && lv < 0.8 ? (lu < 0.3 ? RED : NAVY) : CREAM; // a navy banner, a red end
    case 8:
      return round < 0.4 ? ORANGE : CREAM; // an orange stamp
    default:
      return lv > 0.3 && lv < 0.7 ? (lu > 0.15 && lu < 0.85 && Math.floor(lu * 7) % 2 ? CREAM : INK) : CREAM; // "TRADING": a black bar
  }
}
  // the floor: big dark tiles, mottled a little
  m.flat(WF, NF, EF, SF, "#57514d");
  const fr = seeded(77);
  for (let x = WF; x < EF - 0.05; x += 0.6)
    for (let y = NF; y < SF - 0.05; y += 0.6) {
      if (fr() < 0.45)
        m.flat(x + 0.1 + fr() * 0.2, y + 0.08 + fr() * 0.2, Math.min(EF, x + 0.35 + fr() * 0.2), Math.min(SF, y + 0.3 + fr() * 0.2), fr() < 0.5 ? "#5d5752" : "#514b47");
    }
  for (let x = WF + 0.6; x < EF; x += 0.6) m.flat(x, NF, x + 0.012, SF, "#48433f");
  for (let y = NF + 0.6; y < SF; y += 0.6) m.flat(WF, y, EF, y + 0.012, "#48433f");
  // the walls' linings: green (the glass on the south line is a pane, below)
  m.lining(WF, WF + L, NF, SF, "#1e4e38", "w");
  m.lining(EF - L, EF, NF, SF, "#1e4e38", "e");
  {
    const [x0, y0, y1] = EAST_COL;
    m.lining(x0, EF - L, y0, y1, "#1e4e38", "e");
    m.block(x0, EF, y0, y1);
  }
  {
    const [a, b, c, d] = COLUMN, h = 2.38;
    m.box(a + 0.012, b - 0.012, c + 0.012, d - 0.012, 0, h, [236, 233, 224]);
    m.box(a, b, c, c + 0.012, 0, 0.08, SKIRT);
    m.box(a, b, d - 0.012, d, 0, 0.08, SKIRT);
    m.box(a, a + 0.012, c + 0.012, d - 0.012, 0, 0.08, SKIRT);
    m.box(b - 0.012, b, c + 0.012, d - 0.012, 0, 0.08, SKIRT);
    m.end();
    m.block(a, b, c, d);
  }
  // the long walls: green, the box along the top, the skirting; on the east wall the key holder over the bean bag
  for (const side of [-1, 1]) {
    const f = side < 0 ? WF + L : EF - L, at = (u0, u1, z0, z1, d0, d1, c) => m.box(side < 0 ? f + d0 : f - d1, side < 0 ? f + d1 : f - d0, u0, u1, z0, z1, c);
    if (side < 0) at(NF, SF - L, 0, 0.06, 0.001, 0.005, SKIRT_G);
    else {
      at(NF, EAST_COL[1], 0, 0.06, 0.001, 0.005, SKIRT_G);
      at(EAST_COL[2], SF - L, 0, 0.06, 0.001, 0.005, SKIRT_G);
    }
    if (side < 0) at(NF, SF - L, 2.12, 2.38, 0.001, 0.26, GREEN_L);
    if (side < 0) at(NF + 1.2, NF + 1.5, 1.9, 2.12, 0.001, 0.14, GREEN_L); // a step down of it
    if (side > 0) {
      at(10.42, 10.52, 1.28, 1.42, 0.001, 0.06, [22, 22, 24]); // the key holder
      at(10.44, 10.5, 1.2, 1.28, 0.02, 0.05, [120, 80, 52]);
      at(9.15, 9.3, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]); // a socket
    }
    m.end({ wall: side < 0 ? "w" : "e" });
  }
  // the south glass (glass.js, the same from both sides): clear all over, the void over Ada Lovelace beyond it
  {
    const [a, b] = GLASS, mid = (a + b) / 2;
    m.pane({ ax: 1, c: (G0 + G1) / 2, lo: a, hi: b, t: G1 - G0, n: [0, 1], bottom: 0.05, posts: [[mid - 0.025, mid + 0.025]]});
  }
  const q = 0.03, top = 1.16, ring = [];
  for (let k = 0; k < 24; k++) {
    const t = (k / 24) * Math.PI * 2;
    ring.push([14.5 + (Math.cos(t) * 0.12) / q, top - 3.5 * q + Math.sin(t) * 0.05, 0.016]);
  }
  m.mark({
      ax: 1, c: Y0, u: 5.3, texts: [{ text: "PROXIMA", u0: 4.75, u1: 4.75 + 41 * q, top, q, c: [246, 248, 248], dots: ring }] });
  // the table between the two columns: a white top on two black square loops (one at each end); the tissues and a pen
  {
    const [x0, x1, y0, y1] = TABLE, h = 0.74;
    m.box(x0, x1, y0, y1, h - 0.025, h, [244, 244, 242], { edge: "rgba(170,170,166,.9)" });
    for (const x of [x0 + 0.05, x1 - 0.075]) {
      m.box(x, x + 0.025, y0 + 0.03, y1 - 0.03, 0, 0.025, FRAME);
      m.box(x, x + 0.025, y0 + 0.03, y1 - 0.03, h - 0.05, h - 0.025, FRAME);
      for (const y of [y0 + 0.03, y1 - 0.055]) m.box(x, x + 0.025, y, y + 0.025, 0.025, h - 0.05, FRAME);
    }
    m.box(x1 - 0.3, x1 - 0.12, y1 - 0.2, y1 - 0.06, h, h + 0.1, [238, 232, 216]); // the tissues (by the window)
    m.box(x1 - 0.24, x1 - 0.18, y1 - 0.17, y1 - 0.09, h + 0.1, h + 0.16, [252, 252, 252]);
    m.box(x0 + 0.12, x0 + 0.26, y1 - 0.12, y1 - 0.11, h, h + 0.01, [30, 30, 34]); // the pen
    for (const [lx, face] of [[5.94, -1], [6.44, -1]]) {
      const ly = face < 0 ? y0 + 0.14 : y1 - 0.14, s = -face;
      m.laptop(lx, ly, h, s > 0 ? "s" : "n");
    }
    m.end();
    m.block(x0, x1, y0, y1);
    m.chair(5.94, y0 - 0.21, { style: "cantilever" });
    m.chair(6.44, y0 - 0.21, { tint: [126, 128, 134] });
    for (const x of [5.94, 6.44]) m.place("desk", x, y0 - 0.06, { flip: false, back: false });
  }
  // the bean bag (beanBag below), the sitter on it looking west
  {
    const [cx, cy] = BAG, R = 0.38;
    m.beanBag(cx, cy, label, 0);
    m.block(cx - R, cx + R, cy - R, cy + R);
    m.place("desk", cx - 0.12, cy - 0.1, { flip: true, back: true, bag: true });
  }  // returned: area [4.45, 7.7, 7.4, 11.1]; glassLine x 4.52..7.33, y 11.1 (that stretch of the south line is glass, not wall)
```

### sirius.js

Floor 2, m3.

```ts
const X0 = 12.7, X1 = 16.85, Y0 = 7.7, Y1 = 11.1, FACE = 0.07, L = 0.015;
const WF = X0 + FACE, EF = X1 - 0.05, NF = Y0 + 0.05, G0 = 11.06, G1 = 11.12;
const GLASS = [WF, X1 - 0.069]; // the south glass (up to the wall by the stairs)
const TABLE = [13.65, 16.05, 8.95, 9.85], CHAIR_X = [14.15, 14.85, 15.55], CHAIR_Y = [8.61, 10.19];
const DOOR_HANDLE = 13.05, FRAME = [26, 26, 29], SKIRT = [108, 102, 96], BOARD = [244, 244, 241];
  // the floor: big dark tiles, mottled a little
  m.flat(WF, NF, EF, G0, "#55504c");
  const fr = seeded(404);
  for (let x = WF; x < EF - 0.05; x += 0.6)
    for (let y = NF; y < G0 - 0.05; y += 0.6) {
      if (fr() < 0.45)
        m.flat(x + 0.1 + fr() * 0.2, y + 0.08 + fr() * 0.2, Math.min(EF, x + 0.35 + fr() * 0.2), Math.min(G0, y + 0.3 + fr() * 0.2), fr() < 0.5 ? "#5b5550" : "#4f4a46");
    }
  for (let x = WF + 0.6; x < EF; x += 0.6) m.flat(x, NF, x + 0.012, G0, "#46413e");
  for (let y = NF + 0.6; y < G0; y += 0.6) m.flat(WF, y, EF, y + 0.012, "#46413e");
  // the lining: the board wall on the west (the glass on the south line is a pane, below)
  m.lining(WF, WF + L, NF, G0, "#f3f3f0", "w");
  // the board wall: the white skin, the skirting, the wiped smudges, the vent, the notice, the marker shelf
  {
    const f = WF + L, at = (u0, u1, z0, z1, d0, d1, c) => m.box(f + d0, f + d1, u0, u1, z0, z1, c);
    at(NF, G0, 0, 2.38, 0, 0.001, BOARD);
    at(NF, G0, 0, 0.07, 0.001, 0.008, SKIRT);
    const r = seeded(77), marks = [];
    for (let k = 0; k < 26; k++) {
      const y0 = NF + 0.2 + r() * (G0 - NF - 0.6), z0 = 0.7 + r() * 1.25, w = 0.08 + r() * 0.35, h = 0.03 + r() * 0.09;
      const p = [y0, y0 + w, z0, z0 + h];
      if (marks.some(q => q[0] < p[1] && p[0] < q[1] && q[2] < p[3] && p[2] < q[3])) continue;
      marks.push(p);
      at(p[0], p[1], p[2], p[3], 0.001, 0.0015, r() < 0.6 ? [237, 237, 234] : [230, 230, 226]);
    }
    at(10.5, 10.74, 1.96, 2.16, 0.001, 0.012, [24, 24, 27]);
    for (let z = 1.985; z < 2.14; z += 0.03) at(10.52, 10.72, z, z + 0.008, 0.012, 0.014, [52, 52, 56]);
    at(10.74, 10.92, 1.42, 1.66, 0.001, 0.003, [250, 250, 248]);
    for (let z = 1.46; z < 1.62; z += 0.025) at(10.76, 10.9, z, z + 0.007, 0.003, 0.004, [110, 110, 116]);
    at(10.72, 10.94, 1.18, 1.21, 0.001, 0.08, [26, 26, 29]); // the shelf
    for (const [y, c] of ([[10.75, [30, 60, 160]], [10.79, [30, 30, 34]], [10.83, [190, 40, 40]], [10.87, [40, 130, 70]]]))
      at(y, y + 0.022, 1.21, 1.33, 0.02, 0.042, c);
    at(9.38, 9.5, 0.32, 0.4, 0.001, 0.012, [246, 246, 244]); // the socket
    m.end({ wall: "w" });
  }
  // the south glass (glass.js, the same from both sides): the black rail at the floor, frosted to 1.5 m
  {
    const [a, b] = GLASS, joints = [];
    for (let x = a + 1.35; x < b - 0.2; x += 1.35) joints.push([x - 0.005, x + 0.005, [120, 132, 130]]);
    m.pane({ ax: 1, c: (G0 + G1) / 2, lo: a, hi: b, t: G1 - G0, n: [0, 1], tint: "#cdd9d6", bands: [{ z0: 0.05, z1: 1.5, c: [192, 208, 204] }, { z0: 1.5, z1: 1.62, c: [148, 160, 158], a: 0.7 }], bottom: 0.05, posts: joints});
  }
  m.mark({
      ax: 1, c: Y0, u: DOOR_HANDLE, handles: [{ u: DOOR_HANDLE, z0: 0.7, z1: 1.2 }], texts: [{ text: "SIRIUS", u0: 13.25, u1: 14.05, top: 1.2, q: 0.022, c: [236, 240, 240] }] });
  // the table: a white top on two black frames of square tube (the uprights, a bar on the floor and one under the
  {
    const [x0, x1, y0, y1] = TABLE, h = 0.74, t = 0.04;
    m.box(x0, x1, y0, y1, h - 0.03, h, [245, 244, 240], { edge: "rgba(172,170,164,.9)" });
    for (const fx of [x0 + 0.25, x1 - 0.25 - t]) {
      m.box(fx, fx + t, y0 + 0.06, y1 - 0.06, 0, t, FRAME); // on the floor
      m.box(fx, fx + t, y0 + 0.06, y1 - 0.06, h - 0.03 - t, h - 0.03, FRAME); // under the top
      for (const fy of [y0 + 0.06, y1 - 0.06 - t]) m.box(fx, fx + t, fy, fy + t, t, h - 0.03 - t, FRAME); // the uprights
    }
    const ym = (y0 + y1) / 2;
    m.box(x0 + 0.25 + t, x1 - 0.25 - t, ym - 0.02, ym + 0.02, h - 0.03 - t, h - 0.03, FRAME);
    m.end();
    m.block(x0, x1, y0, y1);
    for (const x of CHAIR_X)
      for (const [cy, north] of ([[CHAIR_Y[0], true], [CHAIR_Y[1], false]])) {
        m.chair(x, cy, { size: 0.42, style: "cantilever", black: true });
        m.place("desk", x, cy + (north ? 0.15 : -0.04), { flip: false, back: !north });
      }
  }  // returned: area [12.7, 7.7, 16.85, 11.1]; glassLine x 12.77..16.781, y 11.1; wallFace x 12.631 (the wall's face on Darth Vader's side)
```

### studio.js

Floor 1, studio.

```ts
const BLACK = [28, 28, 31], WHITE = [242, 242, 238], PAD = [34, 33, 35], PAD_SEAM = [58, 56, 58], FOAM = [22, 22, 25], BUMP = [44, 44, 48];
const ORANGE = [247, 160, 36], ORANGE_LIT = [255, 196, 92], ORANGE_DARK = [222, 118, 18], INK = [22, 20, 20];
const X0 = 0, X1 = 3.37, Y0 = 6.65, Y1 = 10.1, FACE = 0.07, DOOR = [6.65, 7.58];
const WF = X0 + FACE, EF = X1 - FACE, NF = Y0 + FACE, SF = Y1 - FACE;
const TOP = 2.38;
const FAT = {
  A: ["010", "101", "111", "101", "101"], N: ["1001", "1101", "1011", "1001", "1001"], Y: ["101", "101", "010", "010", "010"], T: ["111", "010", "010", "010", "010"], H: ["101", "101", "111", "101", "101"], I: ["1", "1", "1", "1", "1"], G: ["0111", "1000", "1011", "1001", "0111"], E: ["111", "100", "111", "100", "111"], C: ["011", "100", "100", "100", "011"], V: ["101", "101", "101", "101", "010"], R: ["110", "101", "110", "101", "101"], U: ["101", "101", "101", "101", "111"], O: ["010", "101", "101", "101", "010"], P: ["110", "101", "110", "100", "100"], S: ["011", "100", "010", "001", "110"], D: ["110", "101", "101", "101", "110"], M: ["10001", "11011", "10101", "10001", "10001"], " ": ["0", "0", "0", "0", "0"] };
  const eggs = (put, u0, u1, z0, z1) => {
    for (let z = z0 + 0.04, r = 0; z + 0.08 < z1; z += 0.16, r++) {
      for (let u = u0 + 0.04 + (r % 2) * 0.1; u + 0.1 < u1; u += 0.2) put(u, u + 0.1, z, z + 0.08, 0, 0.018, BUMP);
    }
  };
  // the floor: light grey tiles (60 cm), their seams a shade darker
  m.flat(WF, NF, EF, SF, "#c9c6c0");
  for (let x = WF + 0.6; x < EF; x += 0.6) m.flat(x, NF, x + 0.012, SF, "#b4b1ab");
  for (let y = NF + 0.6; y < SF; y += 0.6) m.flat(WF, y, EF, y + 0.012, "#b4b1ab");
  // the walls' linings (as high as their wall: 1 m, rising to 2.4 m with it, see wallTop in app.js)
  m.lining(WF, EF, NF, NF + 0.02, "#18181b", "n");
  m.lining(WF + 0.02, EF - 0.02, SF - 0.02, SF, "#ece9e2", "s");
  m.lining(WF, WF + 0.02, NF + 0.02, SF, "#222124", "w");
  m.lining(EF - 0.02, EF, DOOR[1] + 0.03, SF, "#222124", "e");
  // the north wall: the foam's bumps all over it
  {
    const f = NF + 0.02;
    eggs((u0, u1, z0, z1, d0, d1, c) => m.box(u0, u1, f + d0, f + d1, z0, z1, c), WF + 0.02, EF - 0.02, 0, TOP);
    m.end({ wall: "n" });
  }
  // a padded wall: the leather in panels (seams across and up, the buttons where they meet) round a square of foam
  const padded = (along, u0, u1, hole, n) => {
    const [h0, h1, hz0, hz1] = hole;
    along(h0, h1, hz0, hz1, 0, 0.004, FOAM);
    eggs((a, b, z0, z1, d0, d1, c) => along(a, b, z0, z1, 0.004 + d0, 0.004 + d1, c), h0, h1, hz0, hz1);
    along(h0 - 0.06, h1 + 0.06, hz1, hz1 + 0.06, 0, 0.03, PAD);
    along(h0 - 0.06, h1 + 0.06, hz0 - 0.06, hz0, 0, 0.03, PAD);
    along(h0 - 0.06, h0, hz0, hz1, 0, 0.03, PAD);
    along(h1, h1 + 0.06, hz0, hz1, 0, 0.03, PAD);
    const outside = (a, b, z0, z1) => !(b > h0 - 0.06 && a < h1 + 0.06 && z1 > hz0 - 0.06 && z0 < hz1 + 0.06);
    for (let u = u0 + 0.4; u < u1 - 0.1; u += 0.4)
      for (let z = 0.1; z < TOP; z += 0.42) {
        const z1 = Math.min(TOP, z + 0.42);
        if (outside(u, u + 0.012, z, z1)) along(u, u + 0.012, z, z1, 0, 0.004, PAD_SEAM);
      }
    for (let z = 0.52; z < TOP - 0.05; z += 0.42)
      for (let u = u0; u < u1; u += 0.4) {
        const a = u + 0.012, b = Math.min(u1, u + 0.4);
        if (b > a && outside(a, b, z, z + 0.012)) along(a, b, z, z + 0.012, 0.004, 0.008, PAD_SEAM);
      }
    m.end({ wall: n });
  };
  padded((u0, u1, z0, z1, d0, d1, c) => m.box(WF + 0.02 + d0, WF + 0.02 + d1, u0, u1, z0, z1, c), NF + 0.02, SF, [7.55, 9.25, 0.95, 2.05], "w");
  padded((u0, u1, z0, z1, d0, d1, c) => m.box(EF - 0.02 - d1, EF - 0.02 - d0, u0, u1, z0, z1, c), DOOR[1] + 0.03, SF, [8.25, 9.65, 0.7, 2.05], "e");
  m.box(EF - 0.03, EF - 0.02, 7.7, 7.84, 0.22, 0.3, [240, 240, 238]);
  m.box(EF - 0.03, EF - 0.02, 7.86, 7.98, 0.22, 0.3, [240, 240, 238]);
  m.end({ wall: "e" });
  // the south wall: the grey tile skirting; the graffiti (the play button, the band with the Academy's name
  {
    const f = SF - 0.02, at = (x0, x1, z0, z1, d0, d1, c) => m.box(x0, x1, f - d1, f - d0, z0, z1, c);
    at(WF + 0.02, EF - 0.02, 0, 0.08, 0, 0.008, [196, 194, 190]);
    const p = 0.031, start = 2.98; // a letter's square, where the lines start (x)
    const lines = [["ANYTHING TECH", 0, 1.94], ["EVERYTHING", 3, 1.72], ["EDUCATION", 1, 1.5]]; // [text, indent, top z]
    const bump = [0, 0.012, -0.006, 0.01, -0.01, 0.006, 0.014, -0.004, 0.008, -0.012, 0.004, 0.01, -0.008];
    const dots = [], grounds = [];
    lines.forEach(([text, indent, top], li) => {
      let g = indent, lo = Infinity, hi = -Infinity, west = start;
      [...text].forEach((ch, n) => {
        const rows = FAT[ch], w = rows[0].length, dz = bump[n % bump.length];
        rows.forEach((row, r) => {
          let c = 0;
          while (c < w) {
            if (row[c] !== "1") {
              c++;
              continue;
            }
            let e = c;
            while (e < w && row[e] === "1") e++; // a run of squares: one box
            const xa = start - (g + e) * p, xb = start - (g + c) * p, zt = top + dz - r * p;
            at(xa, xb, zt - p, zt, 0.004, 0.012, r === 0 ? ORANGE_LIT : r === 4 ? ORANGE_DARK : ORANGE);
            lo = Math.min(lo, zt - p);
            hi = Math.max(hi, zt);
            west = Math.min(west, xa);
            c = e;
          }
        });
        if (ch === " ") dots.push([start - (g + 0.5) * p, top - 2.5 * p]);
        g += w + 1;
      });
      const z1 = li === 0 ? hi + p : grounds[li - 1], z0 = lo - p * 0.6;
      grounds.push(z0);
      at(west - p, start + p - indent * p, z0, z1, 0, 0.004, INK);
      dots.push([west - 0.6 * p, (z0 + z1) / 2], [start + 0.4 * p - indent * p, z0 + 0.3 * p]);
    });
    for (const [x, z] of dots) at(x - 0.008, x + 0.008, z - 0.008, z + 0.008, 0.004, 0.007, [250, 250, 250]);
    const bandZ = lines[0][2] + 0.06, q = 0.011, word = "PICSART ACADEMY";
    const offs = [], bw = [...word].reduce((g, ch) => {
          offs.push(g);
          return g + FAT[ch][0].length + 1;
        }, 0) *
          q -
        q;
    const bx1 = start - 0.24, bx0 = bx1 - bw - 0.04;
    at(bx0, bx1, bandZ, bandZ + 5 * q + 0.03, 0, 0.004, INK);
    [...word].forEach((ch, n) => FAT[ch].forEach((row, r) => [...row].forEach((on, c) => {
          if (on === "1") {
            const xb = bx1 - 0.02 - (offs[n] + c) * q, zt = bandZ + 0.015 + 5 * q - r * q;
            at(xb - q, xb, zt - q, zt, 0.004, 0.007, [248, 248, 248]);
          }
        })));
    const lx1 = start + 0.02, lx0 = lx1 - 0.24, lz0 = bandZ - 0.01, lz1 = lz0 + 0.17;
    at(lx0, lx1, lz0, lz1, 0, 0.006, [214, 32, 36]);
    at(lx0 + 0.015, lx1 - 0.015, lz1 - 0.02, lz1 - 0.012, 0.006, 0.008, [236, 70, 70]); // its shine
    for (let k = 0; k < 5; k++) {
      const h = 0.07 * (1 - k / 5), xb = lx1 - 0.09 - k * 0.012;
      at(xb - 0.012, xb, (lz0 + lz1) / 2 - h / 2, (lz0 + lz1) / 2 + h / 2, 0.006, 0.009, [250, 250, 250]);
    }
    m.end({ wall: "s" });
  }
  // the long desk along the north wall: a white top on a black frame (four square legs
  {
    const x0 = 0.32, x1 = 2.32, y0 = NF + 0.06, y1 = y0 + 0.7, h = 0.74;
    m.box(x0, x1, y0, y1, h - 0.025, h, WHITE, { edge: "rgba(170,170,166,.9)" });
    for (const x of [x0 + 0.02, x1 - 0.06])
      for (const y of [y0 + 0.02, y1 - 0.06]) m.box(x, x + 0.04, y, y + 0.04, 0, h - 0.06, BLACK);
    m.box(x0 + 0.02, x1 - 0.02, y0 + 0.02, y1 - 0.02, h - 0.06, h - 0.025, BLACK);
    for (const [a, b, c, d, z0, z1, k] of [[0.42, 0.86, 0.12, 0.52, 0, 0.03, 22], [0.48, 0.8, 0.16, 0.46, 0.03, 0.06, 30], [0.52, 0.64, 0.2, 0.3, 0.06, 0.1, 18], [0.66, 0.76, 0.3, 0.42, 0.06, 0.085, 40]])
      m.box(a, b, y0 + c, y0 + d, h + z0, h + z1, [k, k, k + 3]);
    for (const [a, b, c, d] of [[0.36, 0.42, 0.3, 0.312], [0.86, 0.96, 0.22, 0.232], [0.6, 0.612, 0.52, 0.66], [0.7, 0.712, 0.04, 0.12]])
      m.box(a, b, y0 + c, y0 + d, h, h + 0.01, [26, 26, 29]);
    m.box(0.5, 0.56, y0 + 0.04, y0 + 0.1, h, h + 0.035, [36, 36, 40]); // a charger
    m.box(0.98, 1.3, y0 + 0.16, y0 + 0.4, h, h + 0.02, [40, 41, 45]); // the laptop
    m.box(1.0, 1.3, y0 + 0.44, y0 + 0.68, h, h + 0.012, [238, 206, 88]); // the folder
    m.box(1.03, 1.27, y0 + 0.46, y0 + 0.66, h + 0.012, h + 0.016, [250, 250, 246]); // papers on it
    m.box(1.36, 1.44, y0 + 0.5, y0 + 0.62, h, h + 0.022, [246, 200, 40]); // the console
    m.box(1.375, 1.425, y0 + 0.52, y0 + 0.56, h + 0.022, h + 0.024, [40, 40, 44]); // its screen
    m.box(1.36, 1.42, y0 + 0.06, y0 + 0.12, h, h + 0.2, [118, 196, 92]); // the spray bottle
    m.box(1.375, 1.405, y0 + 0.075, y0 + 0.105, h + 0.2, h + 0.26, [236, 236, 236]); // its trigger
    m.box(1.6, 1.86, y0 + 0.34, y0 + 0.6, h, h + 0.012, [36, 44, 74]); // the notebook
    m.box(1.95, 2.0, y0 + 0.42, y0 + 0.47, h, h + 0.03, [232, 72, 36]); // a plug
    m.box(2.1, 2.15, y0 + 0.4, y0 + 0.58, h, h + 0.02, [244, 244, 240]); // the remote
    m.end();
    m.block(x0, x1, y0, y1);
  }
  // the standing desk: the white top on two black T legs (a foot across, a column in two parts
  const dx0 = 0.78, dx1 = 2.38, dy0 = 8.15, dy1 = 8.9, dh = 0.74;
  {
    m.box(dx0, dx1, dy0, dy1, dh - 0.025, dh, WHITE, { edge: "rgba(170,170,166,.9)" });
    for (const x of [dx0 + 0.2, dx1 - 0.26]) {
      m.box(x - 0.01, x + 0.07, dy0 + 0.02, dy1 - 0.02, 0, 0.04, BLACK); // the foot
      m.box(x, x + 0.06, (dy0 + dy1) / 2 - 0.045, (dy0 + dy1) / 2 + 0.045, 0.04, 0.4, [40, 40, 44]); // the column
      m.box(x + 0.008, x + 0.052, (dy0 + dy1) / 2 - 0.035, (dy0 + dy1) / 2 + 0.035, 0.4, dh - 0.06, [30, 30, 33]);
      m.box(x - 0.005, x + 0.065, dy0 + 0.06, dy1 - 0.06, dh - 0.06, dh - 0.025, BLACK); // the arm
    }
    m.box(dx0 + 0.27, dx1 - 0.26, (dy0 + dy1) / 2 - 0.02, (dy0 + dy1) / 2 + 0.02, dh - 0.09, dh - 0.06, BLACK); // the beam
    const mx = 1.28;
    m.box(mx - 0.03, mx + 0.03, dy0 + 0.02, dy0 + 0.08, dh, dh + 0.03, [36, 36, 40]);
    m.box(mx - 0.015, mx + 0.015, dy0 + 0.035, dy0 + 0.065, dh + 0.03, dh + 0.32, [44, 44, 48]);
    m.box(mx - 0.015, mx + 0.015, dy0 + 0.065, dy0 + 0.2, dh + 0.29, dh + 0.32, [44, 44, 48]);
    m.box(mx - 0.3, mx + 0.3, dy0 + 0.2, dy0 + 0.23, dh + 0.17, dh + 0.53, [26, 26, 29]); // the screen's back
    m.box(mx - 0.285, mx + 0.285, dy0 + 0.23, dy0 + 0.234, dh + 0.185, dh + 0.515, [34, 46, 66]); // its glass
    m.box(2.02, 2.27, dy1 - 0.26, dy1 - 0.08, dh, dh + 0.11, [236, 226, 204]); // tissues
    m.box(2.1, 2.19, dy1 - 0.2, dy1 - 0.14, dh + 0.11, dh + 0.15, [252, 252, 252]);
    m.box(1.94, 2.0, dy0 + 0.18, dy0 + 0.24, dh, dh + 0.22, [206, 222, 226]); // the glass bottle
    m.box(1.95, 1.99, dy0 + 0.19, dy0 + 0.23, dh + 0.22, dh + 0.25, [170, 180, 184]);
    m.box(1.58, 1.84, dy0 + 0.24, dy0 + 0.42, dh, dh + 0.012, [22, 22, 24]); // the tablet
    m.box(2.05, 2.3, dy0 + 0.06, dy0 + 0.3, dh, dh + 0.004, [248, 248, 244]); // papers
    m.box(1.86, 1.92, dy1 - 0.12, dy1 - 0.06, dh, dh + 0.015, [190, 192, 196]); // a little dish
    m.box(0.84, 1.04, dy0 + 0.04, dy0 + 0.16, dh, dh + 0.3, [214, 198, 168]);
    const lx = 1.0;
    m.laptop(lx, dy1 - 0.15, dh, "n");
    m.end();
    m.block(dx0, dx1, dy0, dy1);
  }
  // the little shelf by the west wall: a white top on a black frame, two shelves with boxes and folders on them
  {
    const x0 = WF + 0.1, x1 = x0 + 0.46, y0 = 7.72, y1 = 8.16, h = 0.74;
    m.box(x0, x1, y0, y1, h - 0.03, h, [238, 232, 214], { edge: "rgba(170,166,150,.9)" });
    for (const x of [x0, x1 - 0.03]) for (const y of [y0, y1 - 0.03]) m.box(x, x + 0.03, y, y + 0.03, 0, h - 0.03, BLACK);
    for (const z of [0.06, 0.36]) m.box(x0 + 0.03, x1 - 0.03, y0 + 0.01, y1 - 0.01, z, z + 0.02, [236, 236, 232]);
    m.box(x0 + 0.06, x0 + 0.22, y0 + 0.06, y0 + 0.36, 0.08, 0.24, [222, 214, 196]); // boxes and folders
    m.box(x0 + 0.26, x0 + 0.4, y0 + 0.08, y0 + 0.3, 0.08, 0.3, [70, 96, 150]);
    m.box(x0 + 0.06, x0 + 0.36, y0 + 0.05, y0 + 0.35, 0.38, 0.46, [214, 204, 176]);
    m.box(x0 + 0.05, x0 + 0.17, y0 + 0.05, y0 + 0.17, h, h + 0.07, [30, 30, 33]); // the clock
    m.box(x0 + 0.17, x0 + 0.171, y0 + 0.07, y0 + 0.15, h + 0.02, h + 0.05, [220, 40, 40]);
    m.box(x0 + 0.3, x0 + 0.36, y0 + 0.28, y0 + 0.34, h, h + 0.1, [60, 60, 64]); // the pen pot
    m.box(x0 + 0.2, x0 + 0.42, y0 + 0.06, y0 + 0.22, h, h + 0.015, [176, 106, 58]); // a leather folder
    m.box(x0 + 0.12, x0 + 0.3, y1 - 0.12, y1 - 0.02, h, h + 0.006, [180, 222, 90]); // sticky notes
    m.end();
    m.block(x0, x1, y0, y1);
    m.box(x1 + 0.02, x1 + 0.14, y1 + 0.02, y1 + 0.13, 0, 0.36, [196, 30, 40]); // the red bag
    m.box(x1 + 0.04, x1 + 0.12, y1 + 0.06, y1 + 0.09, 0.36, 0.42, [140, 20, 28]); // its handles
    m.end();
  }
  // the chairs: the gaming chair behind the desk's middle, the black mesh one at its west end 
  const gx = 1.82, gy = 9.42, mx = 1.0, my = 9.38;
  m.chair(gx, gy, { style: "gaming", dir: [0, -1] });
  m.box(1.28, 1.47, 9.55, 9.8, 0, 0.42, [24, 24, 27]); // the backpack
  m.box(1.3, 1.45, 9.8, 9.86, 0.06, 0.3, [34, 34, 38]); // its pocket
  m.box(1.34, 1.41, 9.6, 9.75, 0.42, 0.46, [40, 40, 44]); // its handle
  m.end();
  m.block(1.28, 1.47, 9.55, 9.86);
  // the black bin in the corner by the door
  m.cupBin(EF - 0.16, SF - 0.16, { scale: 0.78 });
  m.block(EF - 0.3, EF - 0.02, SF - 0.3, SF - 0.02);  m.chair(mx, my, { size: 0.46 }); // the mesh chair
  m.place("desk", gx, gy - 0.15, { flip: false, back: true });
  m.place("desk", mx, my - 0.15, { flip: false, back: true });
  for (const [x, y] of [[2.85, 7.9], [1.6, 7.85], [2.8, 9.35], [0.5, 9.0]]) m.place("stand", x, y);
  // returned: area [0, 6.65, 3.37, 10.1]; the gaming chair's own spot (1.82, 9.42) size 0.6
```

### techsupport.js

Floor 1, general, by the Kitchen's west wall.

```ts
const BLACK = [26, 26, 29], CREAM = [238, 229, 205], WOOD = [196, 150, 98], SHELF = [122, 76, 46], SLAT = [140, 90, 54];
const SILVER = [206, 209, 214], PINE = [184, 128, 76], PINE_DARK = [140, 92, 52], WHITE = [238, 238, 234];
const BOOKS = [[40, 60, 140], [180, 40, 40], [232, 230, 222], [40, 110, 70], [210, 160, 40], [30, 30, 35], [120, 60, 120], [200, 90, 50], [70, 140, 190], [26, 52, 110]];
function rng(seed) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}
  const E = 24.92, N = 0.07; // the corner: the Kitchen wall's face (x), the window wall's (y)
  const frame = (along, at, a, b, h) => {
    const t = 0.04, R = (u0, u1, v0, v1, z0, z1) =>
        along === "x" ? m.box(u0, u1, v0, v1, z0, z1, BLACK) : m.box(v0, v1, u0, u1, z0, z1, BLACK);
    R(a + 0.03, b - 0.03, at, at + t, 0, 0.04);
    R(a + 0.03, b - 0.03, at, at + t, h - 0.03, h);
    R(a + 0.03, a + 0.03 + t, at, at + t, 0.04, h - 0.03);
    R(b - 0.03 - t, b - 0.03, at, at + t, 0.04, h - 0.03);
  };
  const H = 0.75;
  {
    const x0 = E - 1.8, x1 = E, y0 = N + 0.03, y1 = N + 0.78;
    m.box(x0, x1, y0, y1, H - 0.03, H, CREAM, { edge: "rgba(160,150,128,.9)" });
    frame("y", x0 + 0.04, y0, y1, H - 0.03);
    frame("y", x1 - 0.08, y0, y1, H - 0.03);
    m.box(x0 + 0.06, x0 + 0.48, y0 + 0.3, y1 - 0.02, H, H + 0.003, [104, 140, 150]);
    m.box(x0 + 0.1, x0 + 0.45, y0 + 0.38, y1 - 0.08, H + 0.003, H + 0.02, SILVER);
    m.box(x0 + 0.13, x0 + 0.42, y0 + 0.41, y1 - 0.1, H + 0.02, H + 0.04, [38, 39, 43]);
    m.box(x0 + 0.1, x0 + 0.45, y0 + 0.08, y0 + 0.22, H, H + 0.015, [240, 240, 240]);
    m.box(x0 + 0.1, x0 + 0.28, y0 + 0.23, y0 + 0.29, H, H + 0.035, WHITE);
    m.box(x0 + 0.52, x0 + 0.72, y0 + 0.04, y0 + 0.5, H, H + 0.46, [22, 22, 25]);
    m.box(x0 + 0.55, x0 + 0.69, y0 + 0.14, y0 + 0.34, H + 0.46, H + 0.53, [46, 47, 52]);
    m.box(x0 + 0.54, x0 + 0.6, y0 + 0.5, y0 + 0.502, H + 0.34, H + 0.38, [90, 200, 120]); // its power light
    m.box(x0 + 0.52, x0 + 0.8, y0 + 0.52, y1 - 0.04, H, H + 0.017, SILVER);
    m.box(x0 + 0.54, x0 + 0.78, y0 + 0.54, y1 - 0.06, H + 0.017, H + 0.033, [214, 216, 220]);
    m.box(x0 + 0.58, x0 + 0.64, y0 + 0.57, y0 + 0.63, H + 0.033, H + 0.035, [244, 222, 80]);
    m.box(x0 + 0.68, x0 + 0.74, y0 + 0.6, y0 + 0.66, H + 0.033, H + 0.035, [242, 120, 170]);
    const mx = x1 - 0.8;
    m.box(mx - 0.09, mx + 0.09, y0 + 0.06, y0 + 0.2, H, H + 0.012, [30, 30, 33]);
    m.box(mx - 0.03, mx + 0.03, y0 + 0.08, y0 + 0.12, H + 0.012, H + 0.12, [30, 30, 33]);
    m.box(mx - 0.27, mx + 0.27, y0 + 0.12, y0 + 0.15, H + 0.12, H + 0.46, [16, 16, 19]);
    m.box(mx - 0.25, mx + 0.25, y0 + 0.15, y0 + 0.154, H + 0.14, H + 0.44, [40, 62, 98]);
    m.box(mx - 0.2, mx + 0.04, y0 + 0.154, y0 + 0.157, H + 0.23, H + 0.39, [120, 160, 210]); // a window open on it
    m.box(mx - 0.23, mx + 0.23, y0 + 0.154, y0 + 0.157, H + 0.145, H + 0.17, [24, 26, 32]); // the task bar
    m.box(mx - 0.23, mx + 0.23, y0 + 0.3, y0 + 0.46, H, H + 0.02, [34, 34, 38]);
    for (const v of [0.32, 0.36, 0.4])
      m.box(mx - 0.21, mx + 0.21, y0 + v, y0 + v + 0.025, H + 0.02, H + 0.023, [96, 96, 104]);
    m.box(mx + 0.3, mx + 0.36, y0 + 0.34, y0 + 0.44, H, H + 0.03, [36, 36, 40]);
    m.box(x1 - 0.22, x1 - 0.14, y0 + 0.22, y0 + 0.3, H, H + 0.1, [196, 40, 40]);
    m.end(); // desk
  }
  // the desk with a wooden top along the Kitchen wall, round the corner from the cream one
  const yA = N + 0.8, yB = yA + 1.2;
  {
    const x0 = E - 0.6, x1 = E;
    m.box(x0, x1, yA, yB, H - 0.03, H, WOOD, { edge: "rgba(150,110,66,.9)" });
    frame("x", yA + 0.03, x0, x1, H - 0.03);
    frame("x", yB - 0.07, x0, x1, H - 0.03);
    m.box(x0 + 0.06, x0 + 0.42, yA + 0.06, yA + 0.4, H, H + 0.02, [118, 120, 126]); // a closed laptop
    [[0.08, 0.46, 0.12, 0.04], [0.22, 0.5, 0.16, 0.05], [0.12, 0.62, 0.14, 0.045], [0.3, 0.7, 0.12, 0.04], [0.18, 0.76, 0.1, 0.05]].forEach(([u, v, w, h], k) => m.box(x0 + u, x0 + u + w, yA + v, yA + v + 0.08, H, H + h, k % 2 ? [226, 226, 222] : [200, 204, 206])); // chargers and cables
    m.box(x0 + 0.1, x0 + 0.44, yB - 0.34, yB - 0.1, H, H + 0.08, [58, 140, 142]); // a teal box of cables
    m.box(x0 + 0.13, x0 + 0.4, yB - 0.31, yB - 0.13, H + 0.08, H + 0.11, [226, 226, 222]);
    m.box(x0 + 0.14, x0 + 0.4, yA + 0.12, yA + 0.38, 0, 0.34, [24, 24, 27]);
    const c0 = yB - 0.62, c1 = yB - 0.13, cx0 = x0 + 0.06, cx1 = x1 - 0.08;
    for (const [a, b] of [[c0 + 0.02, c0 + 0.06], [c1 - 0.06, c1 - 0.02]])
      for (const [u, v] of [[cx0 + 0.02, cx0 + 0.06], [cx1 - 0.06, cx1 - 0.02]])
        m.box(u, v, a, b, 0, 0.04, [40, 40, 44]);
    m.box(cx0, cx1, c0, c1, 0.04, 0.24, WHITE, { edge: "rgba(175,175,170,.9)" });
    m.box(cx1 - 0.02, cx1, c0, c1, 0.24, 0.42, WHITE);
    m.box(cx1 - 0.026, cx1 - 0.02, c0 + 0.02, c1 - 0.02, 0.24, 0.42, [62, 62, 66]);
    for (const [a, b] of [[c0, c0 + 0.02], [c1 - 0.02, c1]])
      m.box(cx0, cx1 - 0.02, a, b, 0.24, 0.42, WHITE);
    m.box(cx0 + 0.06, cx0 + 0.2, c0 + 0.08, c0 + 0.22, 0.24, 0.29, [250, 250, 250]);
    m.box(cx0 + 0.06, cx0 + 0.3, c1 - 0.24, c1 - 0.06, 0.24, 0.27, [226, 150, 40]);
    m.box(cx0, cx0 + 0.02, c0 + 0.02, c1 - 0.02, 0.24, 0.255, [214, 170, 40]);
    m.box(cx0, cx1, c0, c1, 0.42, 0.6, WHITE, { edge: "rgba(175,175,170,.9)" });
    for (const z of [0.15, 0.52]) m.box(cx0 - 0.006, cx0, c0 + 0.16, c1 - 0.16, z, z + 0.015, [150, 150, 154]); // drawer handles
    m.end(); // desk2
  }
  // the laptop rack: black posts and rails, four tiers of slotted boards with a laptop in every slot
  const yR0 = yB + 0.16, yR1 = yR0 + 1.45;
  {
    const x0 = E - 0.38, x1 = E, p = 0.03, top = 1.92;
    for (const x of [x0, x1 - p]) for (const y of [yR0, yR1 - p]) m.box(x, x + p, y, y + p, 0, top, BLACK);
    for (const y of [yR0, yR1 - p]) for (const z of [0.05, top - p]) m.box(x0 + p, x1 - p, y, y + p, z, z + p, BLACK); // the side bars
    m.box(x0, x0 + p, yR0 + p, yR1 - p, top - p, top, BLACK);
    m.box(x1 - p, x1, yR0 + p, yR1 - p, top - p, top, BLACK);
    for (const s of [0.3, 0.73, 1.16, 1.59]) {
      m.box(x0, x0 + p, yR0 + p, yR1 - p, s - 0.03, s, BLACK); // the front rail
      m.box(x1 - p, x1, yR0 + p, yR1 - p, s - 0.03, s, BLACK); // the back rail
      m.box(x0 + p, x1 - p, yR0 + p, yR1 - p, s - 0.022, s, SHELF); // the board
      for (let y = yR0 + p + 0.01; y + 0.04 < yR1 - p; y += 0.046) {
        m.box(x0 + 0.1, x1 - 0.06, y, y + 0.006, s, s + 0.06, SLAT); // a slot's wall
        m.box(x0 + 0.04, x1 - 0.04, y + 0.012, y + 0.034, s, s + 0.225, SILVER); // the laptop in it
      }
    }
    for (const z of [0.9, 1.22, 1.54]) {
      m.box(x1 - 0.3, x1, yR0 - 0.16, yR0, z, z + 0.022, SHELF);
      m.box(x1 - 0.22, x1 - 0.1, yR0 - 0.13, yR0 - 0.05, z + 0.022, z + 0.08, WHITE); // a charger on each
    }
    m.box(x1 - 0.12, x1 - 0.06, yR0 + 0.35, yR0 + 0.85, 0, 0.035, WHITE); // a power strip on the floor
    m.end(); // rack
  }
  // the bookcase: a planked cabinet with a counter; above it two open sections of four shelves
  const yB0 = yR1 + 0.06, yB1 = yB0 + 1.65;
  {
    const top = 2.2, xb = E - 0.5, xu = E - 0.4, bk = E - 0.02, w = 0.035, mid = (yB0 + yB1) / 2, r = rng(20261126);
    m.box(xb, E, yB0, yB1, 0, 0.78, PINE);
    for (let y = yB0 + 0.2; y < yB1 - 0.1; y += 0.2) m.box(xb - 0.004, xb, y, y + 0.012, 0.03, 0.76, PINE_DARK); // the planks' seams
    for (const y of [yB0 + 0.55, yB1 - 0.55]) m.box(xb - 0.006, xb - 0.004, y - 0.01, y + 0.01, 0.6, 0.66, [60, 40, 24]); // door pulls
    m.box(xb - 0.02, E, yB0, yB1, 0.78, 0.82, PINE); // the counter
    m.box(bk, E, yB0, yB1, 0.82, top, PINE_DARK); // the back
    for (const y of [yB0, mid - w / 2, yB1 - w]) m.box(xu, bk, y, y + w, 0.82, top - 0.04, PINE); // the sides and the middle
    m.box(xu, bk, yB0, yB1, top - 0.04, top, PINE); // the top
    const shelves = [0.82, 1.17, 1.52, 1.86], ceil = [1.17, 1.52, 1.86, top - 0.04];
    const sections = [[yB0 + w, mid - w / 2], [mid + w / 2, yB1 - w]];
    for (const [a, b] of sections) for (const z of shelves.slice(1)) m.box(xu, bk, a, b, z, z + 0.025, PINE);
    const boxAt = [sections[1][1] - 0.36, sections[1][1] - 0.06];
    m.box(xu + 0.04, xu + 0.3, boxAt[0], boxAt[1], shelves[3] + 0.025, shelves[3] + 0.2, [24, 24, 27]);
    sections.forEach(([a, b], si) => shelves.forEach((z0, k) => {
        const z = z0 + (k ? 0.025 : 0), room = ceil[k] - z - 0.03, end = si === 1 && k === 3 ? boxAt[0] - 0.02 : b - 0.015;
        let y = a + 0.015;
        while (y < end - 0.03) {
          if (r() < 0.16) {
            y += 0.04 + r() * 0.09;
            continue;
          } // a gap
          if (r() < 0.12 && end - y > 0.2) {
            const n = 2 + Math.floor(r() * 4), wd = 0.15 + r() * 0.05;
            for (let q = 0; q < n && (q + 1) * 0.03 < room; q++)
              m.box(xu + 0.012, xu + 0.012 + 0.18 + r() * 0.05, y, y + wd, z + q * 0.03, z + (q + 1) * 0.03, BOOKS[Math.floor(r() * BOOKS.length)]);
            y += wd + 0.01;
            continue;
          }
          const t = Math.min(0.02 + r() * 0.03, end - y), h = Math.min(0.17 + r() * 0.11, room), dep = 0.16 + r() * 0.07;
          m.box(xu + 0.012, xu + 0.012 + dep, y, y + t, z, z + h, BOOKS[Math.floor(r() * BOOKS.length)]);
          y += t + 0.002;
        }
      }));
    m.end(); // bookcase
  }
  {
    const x0 = E - 1.06, x1 = E - 0.68;
    m.box(x0, x1, N, N + 0.018, 1.72, 1.86, [214, 32, 62]);
    m.box(x0 + 0.03, x0 + 0.08, N + 0.018, N + 0.022, 1.75, 1.83, [255, 255, 255]);
    m.box(x0 + 0.11, x1 - 0.05, N + 0.018, N + 0.022, 1.8, 1.82, [255, 255, 255]);
    m.box(x0 + 0.11, x1 - 0.09, N + 0.018, N + 0.022, 1.76, 1.78, [255, 255, 255]);
    m.end({ wall: "n" }); // the plaque
  }  // the poles on the dark carpet's east edge, by the rack's end and by the doors; the blue stripe on the window wall
  for (const [x, y] of [[E - 0.9, yR1 + 0.12], [E - 0.9, 6.72]]) {
    m.box(x - 0.03, x + 0.03, y - 0.03, y + 0.03, 0, 2.4, "#1c1c1f");
    m.end();
    m.block(x - 0.05, x + 0.05, y - 0.05, y + 0.05);
  }
  m.lining(E - 0.55, E, N, N + 0.012, "#4aa3e0", "n"); // (0..2.4 m)
  m.chair(E - 0.82, N + 1.17); // facing the window desk
  // the footprints nobody walks through: the desk, desk2, the rack with its charger shelf
  m.block(E - 1.8, E, N + 0.03, N + 0.78);
  m.block(E - 0.6, E, yA, yB);
  m.block(E - 0.38, E, yR0 - 0.16, yR1);
  m.block(E - 0.52, E, yB0, yB1);
  // returned: area [E - 1.95, 0, E + 0.05, N + 5.5] (the old furniture there goes)
```

### workspace2.js

Floor 2, staff: the west side.

```ts
const WF = 5.63, NF = 0.11, COL = 7.15, PIER = 6.03, GREEN = [30, 64, 48], WHITE = [242, 242, 240], INK = [70, 74, 86];
  {
    const f = WF, at = (y0, y1, z0, z1, c, d = 0.001) => m.box(f, f + d, y0, y1, z0, z1, c);
    at(1.9, 5.4, 0.35, 2.3, [250, 250, 249]);
    const r = seeded(31);
    for (const [y0, w] of [[2.35, 0.42], [3.05, 0.38], [3.7, 0.3]]) {
      at(y0, y0 + w, 1.62, 1.64, INK, 0.0015); // the heading
      at(y0, y0 + w, 1.585, 1.59, INK, 0.0015); // underlined
      for (let k = 0; k < 4; k++) {
        const ln = 0.18 + r() * 0.3;
        at(y0 + 0.03, y0 + 0.03 + ln, 1.5 - k * 0.08, 1.512 - k * 0.08, INK, 0.0015);
      }
    }
    at(2.3, 4.2, 1.14, 1.146, INK, 0.0015); // the line across
    for (let k = 0; k < 3; k++) {
      const ln = 0.3 + r() * 0.35;
      at(2.35, 2.35 + ln, 1.04 - k * 0.09, 1.052 - k * 0.09, INK, 0.0015);
    }
    for (const [y, z, s] of [[2.6, 1.85, 0.08], [3.15, 1.9, 0.07], [3.3, 1.78, 0.06], [3.55, 1.88, 0.09], [3.6, 1.76, 0.07]]) {
      at(y, y + s, z, z + 0.006, INK, 0.0015);
      at(y, y + s, z + s - 0.006, z + s, INK, 0.0015);
      at(y, y + 0.006, z, z + s, INK, 0.0015);
      at(y + s - 0.006, y + s, z, z + s, INK, 0.0015);
    }
    at(2.2, 2.212, 1.7, 1.86, INK, 0.0015);
    at(2.15, 2.26, 1.74, 1.75, INK, 0.0015);
    at(2.15, 2.26, 1.81, 1.82, INK, 0.0015);
    at(4.75, 4.87, 0.3, 0.38, [236, 236, 234], 0.012); // the socket
    m.end({ wall: "w" });
  }
  {
    const f = NF, at = (x0, x1, z0, z1, c, d0, d1) => m.box(x0, x1, f + d0, f + d1, z0, z1, c);
    at(PIER, COL, 0, 2.38, GREEN, 0, 0.002);
    at(6.55, 6.77, 1.35, 1.62, [34, 36, 40], 0.002, 0.1);
    m.end({ wall: "n" });
  }
  {
    const x0 = PIER, x1 = COL, y0 = NF, y1 = NF + 0.56, h = 0.9;
    m.box(x0, x1, y0, y1 - 0.02, 0.08, h - 0.03, [62, 64, 68]);
    m.box(x0 + 0.02, x1 - 0.02, y0, y1 - 0.05, 0, 0.08, [30, 30, 33]); // the plinth, set back
    m.box(x0, x1, y1 - 0.02, y1, 0.1, h - 0.05, [70, 72, 77]); // the doors' faces
    m.box(x0, x1, y0, y1 + 0.02, h - 0.03, h, [20, 20, 22]); // the black top
    m.box(6.45, 6.85, y0 + 0.12, y0 + 0.42, h, h + 0.004, [120, 124, 130]); // the sink
    m.box(6.63, 6.67, y0 + 0.04, y0 + 0.08, h, h + 0.3, [150, 154, 160]); // the tap
    m.box(6.63, 6.67, y0 + 0.08, y0 + 0.19, h + 0.27, h + 0.3, [150, 154, 160]);
    m.end();
    m.block(x0, x1, y0, y1 + 0.02);
  }
  {
    const x0 = WF, x1 = WF + 0.4, y0 = NF + 0.6, n = 3, cw = 0.38, y1 = y0 + n * cw, H = 2.05, t = 0.02;
    m.box(x0, x1, y0, y0 + t, 0, H, WHITE);
    m.box(x0, x1, y1 - t, y1, 0, H, WHITE); // the sides
    m.box(x0, x1, y0 + t, y1 - t, H - t, H, WHITE); // the top
    m.box(x0, x0 + 0.02, y0 + t, y1 - t, 0, H - t, [232, 232, 230]); // the back
    m.box(x0 + 0.02, x1, y0 + t, y1 - t, 0, 0.06, [220, 220, 218]); // the plinth
    m.box(x0 + 0.02, x1, y0 + t, y1 - t, 0.82, 0.84, WHITE); // the shelf over the doors
    for (const z of [1.25, 1.65]) m.box(x0 + 0.02, x1, y0 + t, y1 - t, z, z + t, WHITE); // the shelves
    for (let k = 0; k < n; k++) {
      const a = y0 + k * cw + (k ? 0.01 : t), b = y0 + (k + 1) * cw - (k < n - 1 ? 0.01 : t);
      m.box(x1 - 0.02, x1, a + 0.002, b - 0.002, 0.06, 0.82, WHITE); // its door
      m.box(x1, x1 + 0.012, b - 0.06, b - 0.04, 0.62, 0.72, [150, 152, 156]); // the knob
      if (k < n - 1)
        for (const [za, zb] of [[0.06, 0.82], [0.84, 1.25], [1.27, 1.65], [1.67, H - t]])
          m.box(x0 + 0.02, x1 - (za < 0.1 ? 0.02 : 0), b, b + 0.02, za, zb, WHITE); // the upright after it
    }
    for (const [y, z] of [[y0 + 0.08, 0.84], [y0 + 0.16, 0.84], [y0 + 0.24, 0.84], [y1 - 0.3, 1.27], [y1 - 0.2, 1.27]])
      m.box(x0 + 0.12, x0 + 0.2, y, y + 0.06, z, z + 0.22, [250, 250, 250]);
    m.end();
    m.block(x0, x1 + 0.02, y0, y1);
  }
  {
    const cx = 5.88, cy = 2.12; // (south of the cabinet's end, y 1.85)
    m.box(cx - 0.16, cx + 0.16, cy - 0.02, cy + 0.02, 0, 0.03, WHITE);
    m.box(cx - 0.02, cx + 0.02, cy - 0.16, cy - 0.02, 0, 0.03, WHITE);
    m.box(cx - 0.02, cx + 0.02, cy + 0.02, cy + 0.16, 0, 0.03, WHITE);
    m.box(cx - 0.015, cx + 0.015, cy - 0.015, cy + 0.015, 0.03, 1.78, WHITE);
    m.box(cx + 0.015, cx + 0.11, cy - 0.01, cy + 0.01, 1.6, 1.63, WHITE);
    m.box(cx - 0.11, cx - 0.015, cy - 0.01, cy + 0.01, 1.6, 1.63, WHITE);
    m.box(cx - 0.01, cx + 0.01, cy + 0.015, cy + 0.11, 1.5, 1.53, WHITE);
    m.box(cx - 0.01, cx + 0.01, cy - 0.11, cy - 0.015, 1.5, 1.53, WHITE);
    m.end();
    m.block(cx - 0.17, cx + 0.17, cy - 0.17, cy + 0.17);
  }
  m.cooler(7.6, NF + 0.02, { white: true, bottle: false });
  m.block(7.6, 7.91, NF, NF + 0.37);
  m.plant({ x: 5.85, y: 5.72, h: 0, p: 0.34, ph: 0.62, kind: "snake", seed: 41, size: 1.1 });
  m.block(5.68, 6.02, 5.55, 5.89);  // returned: pier [5.95, 0.11, 6.03, 0.71] colour #1e4030 (a wall piece); cooler [7.8, 0.32] (where the plan's one is drawn no more);
  //   table { from: 8.04, at: [10.105, 0.3] } (the long table along the wall starts at x 8.04); area [5.55, 0.15, 6.3, 6.1]; corner [6.1, 0.15, 7.15
```

### workrow.js

`rowKit(m)`: the monitors, keyboards, towers of the Work Space's rows.

```ts
const TOP = 0.75, ROW_Y = [2.1, 6.0], MID = 4.05, SEAT_Y = [2.5875, 3.5625, 4.5375, 5.5125];
const WHITE = [244, 244, 241], STEEL = [26, 26, 29], BLACK = [24, 24, 27], PANEL = [30, 31, 35], OFF = [14, 15, 19], LOGO = [150, 152, 158];
const ALU = [196, 200, 207], FELT = [122, 126, 131], FELT_D = [40, 41, 45], CAB = [240, 240, 237];
function rowKit(m) {
  const X = (cx, s, d0, d1) => (s > 0 ? [cx + d0, cx + d1] : [cx - d1, cx - d0]);
  const put = (cx, s, d0, d1, y0, y1, z0, z1, rgb, extra) => {
    const [a, b] = X(cx, s, d0, d1);
    m.box(a, b, y0, y1, z0, z1, rgb, extra);
  };
  const monitor = (cx, s, y, o = {}) => {
    const v = !!o.v, w = o.w || (v ? 0.31 : 0.54), h = o.h || (v ? 0.54 : w * 0.6), z0 = TOP + (o.lift || 0), zb = z0 + (v ? 0.07 : 0.1) + (o.rise || 0), st = o.stand || BLACK;
    if (o.lift) put(cx, s, 0.04, 0.26, y - 0.16, y + 0.16, TOP, z0, [238, 238, 235]); // the riser
    put(cx, s, 0.05, 0.23, y - 0.11, y + 0.11, z0, z0 + 0.012, st); // the foot
    put(cx, s, 0.085, 0.115, y - 0.025, y + 0.025, z0 + 0.012, zb + h * 0.6, st); // the neck
    const a = y - w / 2 + 0.012, b = y + w / 2 - 0.012, c = zb + 0.022, d = zb + h - 0.012;
    if (o.curve) {
      const q = o.curve, t = w / 6;
      put(cx, s, 0.115, 0.137, y - t, y + t, zb, zb + h, PANEL); // the panel: its middle,
      put(cx, s, 0.115 + q, 0.137 + q, y - w / 2, y - t, zb, zb + h, PANEL);
      put(cx, s, 0.115 + q, 0.137 + q, y + t, y + w / 2, zb, zb + h, PANEL); // its wings
      put(cx, s, 0.137, 0.139, y - t, y + t, c, d, o.screen || OFF); // the screen on each
      put(cx, s, 0.137 + q, 0.139 + q, a, y - t, c, d, o.screen || OFF);
      put(cx, s, 0.137 + q, 0.139 + q, y + t, b, c, d, o.screen || OFF);
    } else {
      put(cx, s, 0.115, 0.137, y - w / 2, y + w / 2, zb, zb + h, PANEL); // the panel
      put(cx, s, 0.137, 0.139, a, b, c, d, o.screen || OFF); // the screen
      for (const [u0, u1, v0, v1, rgb] of o.art || [])
        put(cx, s, 0.139, 0.1396, a + (b - a) * u0, a + (b - a) * u1, c + (d - c) * v0, c + (d - c) * v1, rgb);
    }
    put(cx, s, 0.113, 0.115, y - 0.022, y + 0.022, zb + h * 0.72, zb + h * 0.72 + 0.03, LOGO); // the maker's badge on its back
  };
  const mat = (cx, s, y, half, rgb = [28, 28, 31]) => put(cx, s, 0.27, 0.53, y - half, y + half, TOP, TOP + 0.003, rgb);
  const keys = (cx, s, y, o = {}) => {
    const z = TOP + (o.on ? 0.003 : 0), base = o.white ? [228, 230, 232] : [30, 30, 33], cap = o.white ? [248, 248, 248] : [56, 58, 62];
    put(cx, s, 0.36, 0.49, y - 0.2, y + 0.2, z, z + 0.012, base);
    put(cx, s, 0.368, 0.482, y - 0.192, y + 0.192, z + 0.012, z + 0.014, cap);
    if (o.mouse !== false)
      put(cx, s, 0.39, 0.45, y + (o.mouse || 0.26), y + (o.mouse || 0.26) + 0.04, z, z + 0.02, o.white ? [236, 236, 236] : [34, 34, 38]);
  };
  const shut = (cx, s, y, on) => {
    const z = TOP + (on ? 0.003 : 0);
    put(cx, s, 0.28, 0.28 + MACBOOK.D, y - MACBOOK.W / 2, y + MACBOOK.W / 2, z, z + 0.016, ALU);
    put(cx, s, 0.375, 0.401, y - 0.013, y + 0.013, z + 0.016, z + 0.0165, [238, 239, 242]);
  };
  const open = (cx, s, y, lift = 0) => {
    if (lift) put(cx, s, 0.3, 0.46, y - 0.11, y + 0.11, TOP, TOP + lift, [172, 176, 182]);
    m.laptop(cx + s * 0.38, y, TOP + lift, s > 0 ? "w" : "e", { always: true }); // open with nobody at it, its screen never glows
  };
  const lap = (cx, s, y, z = 0) => m.laptop(cx + s * 0.38, y, TOP + z, s > 0 ? "w" : "e");
  const phones = (cx, s, y, d, rgb = [34, 34, 38], z = TOP) => {
    put(cx, s, d, d + 0.07, y - 0.075, y - 0.03, z, z + 0.035, rgb);
    put(cx, s, d, d + 0.07, y + 0.03, y + 0.075, z, z + 0.035, rgb);
    put(cx, s, d + 0.025, d + 0.045, y - 0.03, y + 0.03, z + 0.02, z + 0.035, rgb);
  };
  const thing = (cx, s, d0, d1, y0, y1, h, rgb, z = TOP) => put(cx, s, d0, d1, y0, y1, z, z + h, rgb);
  const pot = (cx, s, d0, d1, y0, y1, h, rgb, plant, o = {}) => {
    const z = TOP + (o.z || 0), ym = (y0 + y1) / 2;
    put(cx, s, d0, d1, y0, y1, z, z + h, rgb);
    put(cx, s, d0 + 0.012, d1 - 0.012, y0 + 0.012, y1 - 0.012, z + h, z + h + 0.003, [52, 40, 30]); // the soil
    if (o.tag) put(cx, s, d1, d1 + 0.002, ym - 0.022, ym + 0.022, z + h * 0.3, z + h * 0.8, [244, 244, 240]);
    if (plant) {
      const [a, b] = X(cx, s, d0, d1);
      m.foliage({ x: (a + b) / 2, y: ym, z: z + h + 0.003, r: (d1 - d0) / 2 - 0.012, ...plant }); // part of the table's own object
    }
  };
  const tower = (cx, s, y, o = {}) => {
    put(cx, s, 0.08, 0.3, y - 0.22, y + 0.22, 0, 0.44, [22, 22, 25]);
    if (o.glow) put(cx, s, 0.3, 0.302, y - 0.16, y + 0.16, 0.08, 0.1, [214, 40, 48]);
    if (o.trooper) {
      put(cx, s, 0.3, 0.302, y - 0.08, y + 0.08, 0.12, 0.3, [240, 240, 238]);
      put(cx, s, 0.302, 0.3035, y - 0.06, y - 0.015, 0.2, 0.24, [20, 20, 22]);
      put(cx, s, 0.302, 0.3035, y + 0.015, y + 0.06, 0.2, 0.24, [20, 20, 22]);
      put(cx, s, 0.302, 0.3035, y - 0.03, y + 0.03, 0.13, 0.16, [20, 20, 22]);
    }
  };
  const bin = (cx, s, y) => put(cx, s, 0.1, 0.34, y - 0.12, y + 0.12, 0, 0.3, [44, 45, 49]);
  const table = (cx, a, b, screen, north) => {
    for (const ly of [a + 0.02, b - 0.06]) {
      m.box(cx - 0.5, cx + 0.5, ly, ly + 0.04, 0, 0.04, STEEL);
      m.box(cx - 0.5, cx + 0.5, ly, ly + 0.04, 0.68, 0.72, STEEL);
      m.box(cx - 0.5, cx - 0.46, ly, ly + 0.04, 0.04, 0.68, STEEL);
      m.box(cx + 0.46, cx + 0.5, ly, ly + 0.04, 0.04, 0.68, STEEL);
    }
    m.box(cx - 0.5, cx - 0.46, a + 0.06, b - 0.06, 0.68, 0.72, STEEL);
    m.box(cx + 0.46, cx + 0.5, a + 0.06, b - 0.06, 0.68, 0.72, STEEL);
    const edge = { edge: "rgba(168,170,174,.9)" };
    m.box(cx - 0.55, cx - 0.015, a, b, 0.72, TOP, WHITE, edge);
    m.box(cx + 0.015, cx + 0.55, a, b, 0.72, TOP, WHITE, edge);
    const zt = TOP + screen.h;
    if (screen.panels) {
      for (const [p0, p1] of screen.panels) {
        const c0 = Math.max(p0, a), c1 = Math.min(p1, b);
        if (c1 - c0 < 0.05) continue;
        const f0 = p0 >= a ? c0 + 0.02 : c0, f1 = p1 <= b ? c1 - 0.02 : c1; // the felt between its posts
        if (p0 >= a) m.box(cx - 0.015, cx + 0.015, c0, f0, 0.72, zt, STEEL);
        if (p1 <= b) m.box(cx - 0.015, cx + 0.015, f1, c1, 0.72, zt, STEEL);
        m.box(cx - 0.012, cx + 0.012, f0, f1, 0.72, zt - 0.015, screen.rgb);
        m.box(cx - 0.015, cx + 0.015, f0, f1, zt - 0.015, zt, STEEL);
      }
      return;
    }
    const s0 = north ? a + 0.05 : a, s1 = north ? b : b - 0.05;
    if (screen.cap) {
      m.box(cx - 0.015, cx + 0.015, north ? s0 : s1 - 0.02, north ? s0 + 0.02 : s1, 0.72, zt, STEEL); // the post at the row's end
      m.box(cx - 0.012, cx + 0.012, north ? s0 + 0.02 : s0, north ? s1 : s1 - 0.02, 0.72, zt - 0.015, screen.rgb);
      m.box(cx - 0.015, cx + 0.015, north ? s0 + 0.02 : s0, north ? s1 : s1 - 0.02, zt - 0.015, zt, STEEL); // the rail along its top
    } else m.box(cx - 0.015, cx + 0.015, s0, s1, 0.72, zt, screen.rgb);
  };
  const rowOf = (cx, screen, places, extras) => {
    for (const north of [true, false]) {
      const [a, b] = north ? [ROW_Y[0], MID] : [MID, ROW_Y[1]];
      table(cx, a, b, screen, north);
      for (const p of places) if (p.k < 2 === north) p.put(cx, p.s, p.y ?? SEAT_Y[p.k]);
      if (extras) extras(cx, north);
      m.end();
    }
    m.block(cx - 0.55, cx + 0.55, ROW_Y[0], ROW_Y[1]);
  };
  const pedestal = (x0, x1, y0, y1, s) => {
    m.box(x0 + 0.02, x1 - 0.02, y0 + 0.02, y1 - 0.02, 0, 0.03, [60, 60, 64]);
    m.box(x0, x1, y0, y1, 0.03, 0.6, CAB, { edge: "rgba(170,170,166,.9)" });
    const f = s > 0 ? x1 : x0;
    for (const z of [0.22, 0.41]) m.box(f, f + s * 0.003, y0 + 0.01, y1 - 0.01, z - 0.004, z + 0.004, [198, 198, 194]);
    for (const z of [0.13, 0.32, 0.51])
      m.box(f + s * 0.003, f + s * 0.02, (y0 + y1) / 2 - 0.02, (y0 + y1) / 2 + 0.02, z - 0.02, z + 0.02, [36, 36, 40]);
  };
  return { put, monitor, mat, keys, shut, open, lap, phones, thing, pot, tower, bin, table, rowOf, pedestal };
}
```

### workspace2w.js

Floor 2, staff: the western rows (needs `workrow`).

```ts
const ROW_1 = 7.05, ROW_2 = 10.05;
  const { put, monitor, keys, lap, thing, pot, bin, rowOf, pedestal } = rowKit(m);
  const SILVER = [178, 180, 186], DARK = [28, 28, 31], PAPER = [248, 248, 246];
  // the row by the whiteboard wall
  rowOf(ROW_1, {
      h: 0.36, rgb: FELT, panels: [[2.4, 3.57], [3.59, 4.76], [4.78, 5.95]] }, [{
        k: 0, s: -1, put(cx, s) {
          monitor(cx, s, 2.66, { w: 0.5 });
          keys(cx, s, 2.66);
        } }, {
        k: 1, s: -1, put(cx, s) {
          monitor(cx, s, 3.5, { w: 0.5 });
          put(cx, s, 0.24, 0.42, 3.3, 3.31, TOP, TOP + 0.006, [240, 240, 238]);
          put(cx, s, 0.41, 0.42, 3.31, 3.5, TOP, TOP + 0.006, [240, 240, 238]); // a white cable
        } }, {
        k: 2, s: -1, put(cx, s) {
          monitor(cx, s, 4.54, { w: 0.8, h: 0.36, curve: 0.03 });
          keys(cx, s, 4.5, { white: true });
          thing(cx, s, 0.2, 0.27, 4.84, 4.93, 0.035, DARK);
          thing(cx, s, 0.2, 0.3, 4.98, 5.08, 0.01, [204, 206, 210]);
          put(cx, s, 0.24, 0.26, 5.02, 5.04, TOP + 0.01, TOP + 0.24, [204, 206, 210]);
          put(cx, s, 0.215, 0.285, 5.01, 5.05, TOP + 0.24, TOP + 0.26, [214, 216, 220]);
          put(cx, s, 0.2, 0.215, 4.995, 5.065, TOP + 0.12, TOP + 0.24, [190, 192, 198]);
          put(cx, s, 0.285, 0.3, 4.995, 5.065, TOP + 0.12, TOP + 0.24, [190, 192, 198]);
        } }, {
        k: 3, s: -1, put(cx, s) {
          thing(cx, s, 0.31, 0.53, 5.3, 5.62, 0.006, [236, 236, 232]);
          put(cx, s, 0.33, 0.41, 5.34, 5.5, TOP + 0.006, TOP + 0.0066, [34, 34, 38]);
          put(cx, s, 0.43, 0.51, 5.38, 5.58, TOP + 0.006, TOP + 0.0066, [60, 110, 170]);
          put(cx, s, 0.34, 0.39, 5.53, 5.6, TOP + 0.006, TOP + 0.0066, [210, 60, 50]);
          thing(cx, s, 0.05, 0.3, 5.6, 5.9, 0.15, [150, 148, 143]);
          put(cx, s, 0.05, 0.3, 5.6, 5.9, TOP + 0.15, TOP + 0.156, [170, 168, 162]);
          thing(cx, s, 0.32, 0.44, 5.66, 5.84, 0.012, [226, 140, 60]);
          thing(cx, s, 0.1, 0.16, 5.4, 5.46, 0.03, [240, 240, 238]);
          lap(cx, s, 5.44, 0.007); // (on the magazines)
        } }, {
        k: 0, s: 1, put(cx, s) {
          thing(cx, s, 0.04, 0.3, 2.14, 2.36, 0.02, [34, 84, 56]);
          pot(cx, s, 0.08, 0.26, 2.16, 2.34, 0.14, [46, 48, 52], { kind: "pothos", seed: 12, size: 0.22 }, { z: 0.02 });
          thing(cx, s, 0.08, 0.26, 2.5, 2.63, 0.018, [36, 92, 60]);
          thing(cx, s, 0.3, 0.5, 2.72, 2.98, 0.003, [30, 30, 34]);
          put(cx, s, 0.37, 0.43, 2.82, 2.86, TOP + 0.003, TOP + 0.023, [34, 34, 38]);
          lap(cx, s, 2.55);
        } }, {
        k: 1, s: 1, put(cx, s) {
          monitor(cx, s, 3.74, { w: 0.54, rise: 0.22, stand: SILVER });
          keys(cx, s, 3.4, { white: true, mouse: false });
          thing(cx, s, 0.37, 0.48, 3.04, 3.16, 0.008, [40, 40, 44]);
          thing(cx, s, 0.2, 0.26, 3.12, 3.3, 0.1, [246, 246, 242]);
          put(cx, s, 0.26, 0.262, 3.14, 3.28, TOP + 0.05, TOP + 0.09, [196, 60, 54]);
          thing(cx, s, 0.38, 0.44, 3.9, 3.98, 0.06, [150, 152, 158]);
        } }, {
        k: 2, s: 1, put(cx, s) {
          monitor(cx, s, 4.98, { w: 0.54 });
          put(cx, s, 0.23, 0.5, 4.99, 5.0, TOP, TOP + 0.006, [20, 20, 22]);
          put(cx, s, 0.3, 0.31, 5.0, 5.3, TOP, TOP + 0.006, [20, 20, 22]);
          put(cx, s, 0.31, 0.46, 5.29, 5.3, TOP, TOP + 0.006, [20, 20, 22]);
          put(cx, s, 0.1, 0.44, 5.3, 5.7, 0, 0.07, [30, 30, 33]);
          put(cx, s, 0.12, 0.42, 5.32, 5.68, 0.07, 0.09, [46, 46, 50]);
          lap(cx, s, 4.5);
        } }, {
        k: 3, s: 1, put(cx, s, y) {
          lap(cx, s, y);
        } }]);
  {
    const x0 = ROW_1 + 0.11, x1 = ROW_1 + 0.53, y0 = 1.5, y1 = 2.05;
    pedestal(x0, x1, y0, y1, 1);
    m.end();
    m.block(x0, x1, y0, y1);
  }
  // the next row
  rowOf(ROW_2, {
      h: 0.3, rgb: FELT, panels: [[2.15, 3.08], [3.1, 4.03], [4.07, 5.0], [5.02, 5.95]] }, [{
        k: 0, s: -1, put(cx, s) {
          thing(cx, s, 0.17, 0.41, 2.15, 2.39, 0.012, [36, 36, 40]);
          pot(cx, s, 0.2, 0.38, 2.18, 2.36, 0.13, [40, 42, 46], { kind: "snake", seed: 7, size: 0.3 }, { z: 0.012, tag: true });
          thing(cx, s, 0.36, 0.52, 2.44, 2.66, 0.02, DARK);
          put(cx, s, 0.37, 0.51, 2.46, 2.64, TOP + 0.02, TOP + 0.035, [42, 42, 46]);
          monitor(cx, s, 2.9, { w: 0.62 });
        } }, {
        k: 1, s: -1, put(cx, s) {
          monitor(cx, s, 3.62, { w: 0.62 });
          thing(cx, s, 0.27, 0.5, 3.42, 3.84, 0.003, [44, 50, 62]);
          put(cx, s, 0.3, 0.42, 3.6, 3.8, TOP + 0.003, TOP + 0.008, [70, 110, 170]);
          thing(cx, s, 0.3, 0.36, 3.2, 3.26, 0.09, [232, 236, 238]);
          thing(cx, s, 0.36, 0.43, 3.9, 3.97, 0.01, [240, 214, 80]);
        } }, {
        k: 2, s: -1, put(cx, s, y) {
          thing(cx, s, 0.26, 0.47, 4.12, 4.36, 0.002, PAPER);
          lap(cx, s, y);
        } }, { // a sheet of paper
        k: 3, s: -1, put(cx, s, y) {
          thing(cx, s, 0.06, 0.14, 4.9, 4.98, 0.07, [244, 244, 240]);
          put(cx, s, 0.07, 0.13, 4.91, 4.97, TOP + 0.07, TOP + 0.1, [112, 152, 110]);
          put(cx, s, 0.095, 0.105, 4.9, 4.905, TOP + 0.07, TOP + 0.17, [206, 206, 204]);
          put(cx, s, 0.095, 0.105, 4.975, 4.98, TOP + 0.07, TOP + 0.17, [206, 206, 204]);
          put(cx, s, 0.095, 0.105, 4.905, 4.975, TOP + 0.165, TOP + 0.17, [206, 206, 204]);
          bin(cx, s, 5.7);
          lap(cx, s, y);
        } }, {
        k: 0, s: 1, put(cx, s) {
          pot(cx, s, 0.05, 0.25, 2.16, 2.36, 0.15, [34, 34, 38], { kind: "syngonium", seed: 23, size: 1.2 });
          monitor(cx, s, 2.84, { w: 0.54 });
          keys(cx, s, 2.84);
        } }, {
        k: 1, s: 1, put(cx, s, y) {
          pot(cx, s, 0.05, 0.21, 3.22, 3.38, 0.15, [26, 26, 29], { kind: "pothos", seed: 3, size: 0.24 }, { tag: true });
          pot(cx, s, 0.04, 0.26, 3.4, 3.62, 0.11, [48, 50, 54], { kind: "pothos", seed: 8, size: 0.18 }, { tag: true });
          thing(cx, s, 0.07, 0.19, 3.7, 3.82, 0.07, [96, 186, 120]);
          put(cx, s, 0.1, 0.16, 3.74, 3.78, TOP + 0.07, TOP + 0.074, PAPER);
          thing(cx, s, 0.3, 0.44, 3.78, 3.88, 0.004, [30, 34, 44]);
          put(cx, s, 0.32, 0.36, 3.8, 3.86, TOP + 0.004, TOP + 0.0046, [236, 236, 232]);
          thing(cx, s, 0.05, 0.13, 3.9, 3.99, 0.09, [24, 24, 27]);
          put(cx, s, 0.055, 0.125, 3.905, 3.985, TOP + 0.09, TOP + 0.12, [70, 170, 96]);
          lap(cx, s, y);
        } }, {
        k: 2, s: 1, put(cx, s, y) {
          pot(cx, s, 0.07, 0.25, 4.16, 4.34, 0.16, [152, 130, 130], { kind: "zz", seed: 5, size: 0.6 });
          for (const y of [4.19, 4.25, 4.31])
            put(cx, s, 0.25, 0.252, y - 0.012, y + 0.012, TOP + 0.02, TOP + 0.15, [132, 110, 110]); // its ribs
          thing(cx, s, 0.06, 0.2, 4.44, 4.62, 0.11, [92, 42, 28]);
          put(cx, s, 0.09, 0.11, 4.47, 4.49, TOP + 0.11, TOP + 0.19, [214, 50, 60]);
          put(cx, s, 0.14, 0.16, 4.55, 4.57, TOP + 0.11, TOP + 0.17, [40, 40, 44]);
          thing(cx, s, 0.22, 0.34, 4.71, 4.99, 0.018, [124, 68, 42]);
          put(cx, s, 0.22, 0.34, 4.845, 4.855, TOP + 0.018, TOP + 0.019, [90, 48, 30]);
          lap(cx, s, y);
        } }, {
        k: 3, s: 1, put(cx, s, y) {
          thing(cx, s, 0.1, 0.34, 5.04, 5.28, 0.004, [150, 152, 158]);
          put(cx, s, 0.065, 0.08, 5.06, 5.26, TOP, TOP + 0.2, [128, 130, 136]);
          lap(cx, s, y);
        } }]);  // returned: area [6.32, 1.45, 11.2, 6.1]
```

### workspace2e.js

Floor 2, staff: the eastern rows, the lounge, the east wall (needs `workrow`, `label`).

```ts
const EF = 17.65, NF = 0.11;
const ROW_A = 15.87, ROW_B = 13.13, PLAN_A = 16.17, TRIPLE = 2.87;
const OAK = [190, 150, 100], OAK_D = [164, 126, 82];
// the pop-art bean bag's print: rounded patches of pink, yellow, teal and orange on charcoal
const CHAR = [78, 70, 64], POP = [[238, 150, 190], [240, 222, 62], [112, 208, 198], [240, 160, 52], [236, 232, 220]], INK = [26, 24, 24];
function popArt(a, h) {
  const U = a * 2.7, V = h, row = Math.floor(V / 0.2), sh = (row % 2) * 0.13, col = Math.floor((U + sh) / 0.26);
  const lu = (U + sh) / 0.26 - col - 0.5, lv = V / 0.2 - row - 0.5, kind = (((col * 5 + row * 3) % 5) + 5) % 5;
  const r = Math.pow(Math.abs(lu) / 0.4, 4) + Math.pow(Math.abs(lv) / 0.4, 4);
  if (r > 1) return CHAR;
  if (r > 0.72) return INK; // its dark outline
  const d = Math.hypot(lu, lv);
  if (kind === 4) return (Math.floor((lu + 1) * 9) + Math.floor((lv + 1) * 9)) % 2 ? POP[4] : INK; // a chequered one
  if (kind === 0) return d < 0.2 && d > 0.11 ? INK : POP[0]; // a ring
  if (kind === 1) return Math.abs(lu) + Math.abs(lv) < 0.2 ? INK : POP[1]; // a burst
  if (kind === 2)
    return (Math.abs(lu) < 0.04 && Math.abs(lv) < 0.24) || (lv > 0.1 && Math.abs(lu - 0.07) < 0.09 && lv < 0.24)
      ? INK
      : POP[2]; // a note
  return d < 0.15 ? INK : POP[3]; // a dot
}
  const { put, monitor, mat, keys, shut, open, phones, thing, tower, bin, rowOf, pedestal } = rowKit(m);
  // the rows
  const RED = [[0.3, 0.42, 0.1, 0.8, [62, 10, 14]], [0.58, 0.7, 0.1, 0.8, [62, 10, 14]], [0.42, 0.58, 0.1, 0.8, [212, 44, 40]], [0.4, 0.6, 0.86, 0.94, [240, 240, 236]]];
  const SKULL = [[0.4, 0.6, 0.3, 0.62, [206, 196, 128]], [0.44, 0.56, 0.2, 0.3, [176, 166, 104]], [0.42, 0.58, 0.82, 0.9, [236, 236, 232]], [0.44, 0.56, 0.08, 0.14, [60, 96, 150]]];
  rowOf(ROW_A, { h: 0.28, rgb: FELT_D }, [{
        k: 0, s: -1, y: TRIPLE, put(cx, s, y) {
          monitor(cx, s, y - 0.48, { w: 0.47 });
          monitor(cx, s, y, { w: 0.47, screen: [120, 18, 24], art: RED });
          monitor(cx, s, y + 0.48, { w: 0.47, screen: [22, 44, 108], art: [[0.02, 0.04, 0.5, 0.52, [220, 226, 240]]] });
          mat(cx, s, y, 0.4, [34, 24, 27]);
          put(cx, s, 0.3, 0.36, y + 0.08, y + 0.34, TOP + 0.003, TOP + 0.0036, [176, 36, 44]);
          put(cx, s, 0.495, 0.525, y - 0.34, y + 0.34, TOP + 0.003, TOP + 0.0036, [176, 36, 44]);
          keys(cx, s, y, { on: true });
          phones(cx, s, y - 0.3, 0.28, [34, 34, 38], TOP + 0.003);
          monitor(cx, s, 3.82, { v: true });
          shut(cx, s, 3.75);
          thing(cx, s, 0.3, 0.34, 3.36, 3.48, 0.006, [240, 220, 70]); // sticky notes
          tower(cx, s, 2.6, { trooper: true });
          bin(cx, s, 3.15);
          tower(cx, s, 3.6, { glow: true });
        } }, {
        k: 2, s: -1, put(cx, s, y) {
          monitor(cx, s, y - 0.1, { w: 0.54, screen: [12, 13, 17], art: SKULL });
          mat(cx, s, y, 0.3);
          keys(cx, s, y, { on: true, white: true });
          thing(cx, s, 0.3, 0.38, y + 0.33, y + 0.43, 0.13, [240, 240, 238]); // the phone's white stand
          thing(cx, s, 0.08, 0.15, y + 0.3, y + 0.37, 0.14, [40, 60, 124]); // a box of pens
          tower(cx, s, y - 0.1);
        } }, {
        k: 3, s: -1, put(cx, s, y) {
          monitor(cx, s, y - 0.05, { w: 0.6 });
          shut(cx, s, y - 0.24);
          keys(cx, s, y + 0.16, { mouse: false });
          phones(cx, s, y + 0.4, 0.28);
          thing(cx, s, 0.06, 0.12, y + 0.36, y + 0.42, 0.2, [150, 202, 232]);
          thing(cx, s, 0.075, 0.105, y + 0.375, y + 0.405, 0.04, [244, 244, 244], TOP + 0.2); // the spray
          thing(cx, s, 0.14, 0.21, y + 0.3, y + 0.37, 0.09, [246, 246, 244]); // a cup
          tower(cx, s, y + 0.12);
          bin(cx, s, y - 0.3);
        } }, {
        k: 0, s: 1, put(cx, s, y) {
          monitor(cx, s, y, { w: 0.54 });
          mat(cx, s, y, 0.3);
          keys(cx, s, y, { on: true });
          bin(cx, s, y + 0.2);
        } }, {
        k: 1, s: 1, put(cx, s, y) {
          monitor(cx, s, y - 0.2, { w: 0.5 });
          open(cx, s, y + 0.26, 0.09);
          thing(cx, s, 0.3, 0.37, y - 0.3, y - 0.23, 0.09, [30, 30, 33]);
          tower(cx, s, y);
        } }, {
        k: 2, s: 1, put(cx, s, y) {
          monitor(cx, s, y - 0.05, { w: 0.6, lift: 0.08 });
          mat(cx, s, y - 0.03, 0.3);
          keys(cx, s, y - 0.03, { on: true, mouse: false });
          phones(cx, s, y + 0.38, 0.3);
          thing(cx, s, 0.07, 0.2, y + 0.3, y + 0.43, 0.11, [198, 162, 130]);
          thing(cx, s, 0.09, 0.18, y + 0.32, y + 0.41, 0.004, [120, 92, 70], TOP + 0.11); // the clay pot
        } }, {
        k: 3, s: 1, put(cx, s, y) {
          put(cx, s, 0.12, 0.5, y - 0.1, y + 0.32, TOP, TOP + 0.24, [236, 236, 233]);
          put(cx, s, 0.14, 0.48, y - 0.08, y + 0.3, TOP + 0.24, TOP + 0.25, [74, 76, 82]);
          put(cx, s, 0.5, 0.502, y - 0.04, y + 0.26, TOP + 0.05, TOP + 0.09, [52, 54, 60]);
          thing(cx, s, 0.3, 0.37, y - 0.3, y - 0.23, 0.09, [246, 246, 244]);
          thing(cx, s, 0.2, 0.25, y - 0.42, y - 0.37, 0.18, [170, 214, 236]);
          tower(cx, s, y + 0.1);
          bin(cx, s, y - 0.3);
        } }], (cx, north) => {
      if (!north) return;
      const r = seeded(77), cols = [[236, 236, 232], [70, 130, 200], [214, 60, 56], [240, 200, 70], [120, 190, 140], [200, 204, 212]];
      for (let k = 0; k < 14; k++) {
        const y = 2.25 + k * 0.125 + r() * 0.03, z = TOP + 0.05 + (k % 3) * 0.065 + r() * 0.02, q = 0.04 + r() * 0.025;
        m.box(cx + 0.015, cx + 0.017, y, y + q, z, z + q, cols[Math.floor(r() * cols.length)]);
      }
    });
  rowOf(ROW_B, { h: 0.36, rgb: FELT, cap: true }, [{
      k: 0, s: -1, put(cx, s, y) {
        monitor(cx, s, y - 0.16, { w: 0.52 });
        open(cx, s, y + 0.3);
        tower(cx, s, y - 0.1);
      } }, {
      k: 1, s: -1, put(cx, s, y) {
        monitor(cx, s, y, { w: 0.54 });
        keys(cx, s, y);
        bin(cx, s, y + 0.25);
      } }, {
      k: 2, s: -1, put(cx, s, y) {
        monitor(cx, s, y - 0.18, { w: 0.5 });
        shut(cx, s, y + 0.25);
        phones(cx, s, y - 0.3, 0.32);
      } }, {
      k: 3, s: -1, put(cx, s, y) {
        monitor(cx, s, y, { w: 0.54 });
        keys(cx, s, y);
        tower(cx, s, y + 0.05);
      } }, {
      k: 0, s: 1, put(cx, s, y) {
        monitor(cx, s, y - 0.24, { w: 0.46 });
        monitor(cx, s, y + 0.24, { w: 0.46 });
        keys(cx, s, y);
        phones(cx, s, y + 0.36, 0.28);
        tower(cx, s, y, { glow: true });
      } }, {
      k: 1, s: 1, put(cx, s, y) {
        monitor(cx, s, y, { w: 0.54 });
        keys(cx, s, y);
        thing(cx, s, 0.26, 0.33, y - 0.42, y - 0.3, 0.03, [30, 30, 33]);
        bin(cx, s, y - 0.3);
      } }, {
      k: 2, s: 1, put(cx, s, y) {
        open(cx, s, y, 0.09);
        thing(cx, s, 0.3, 0.37, y + 0.3, y + 0.37, 0.1, [30, 30, 33]);
        thing(cx, s, 0.08, 0.15, y + 0.25, y + 0.32, 0.1, [40, 44, 58]);
        phones(cx, s, y - 0.36, 0.4, [226, 226, 224]);
      } }, {
      k: 3, s: 1, put(cx, s, y) {
        shut(cx, s, y - 0.12);
        thing(cx, s, 0.26, 0.52, y + 0.1, y + 0.45, 0.012, [156, 164, 170]);
        thing(cx, s, 0.3, 0.5, y - 0.45, y - 0.32, 0.004, [248, 248, 246]);
        thing(cx, s, 0.08, 0.14, y - 0.3, y - 0.24, 0.006, [240, 220, 90]);
        tower(cx, s, y + 0.1);
        bin(cx, s, y - 0.28);
      } }]);
  // at the east row's north end: the two pedestals
  {
    const x0 = ROW_A - 0.53, x1 = ROW_A - 0.11, y0 = 1.5, y1 = 2.05, px = (x0 + x1) / 2, py = 1.8, q = 0.1;
    pedestal(x0, x1, y0, y1, -1);
    m.box(px - q, px + q, py - q, py + q, 0.6, 0.76, [30, 30, 33]);
    m.box(x0 + 0.05, x0 + 0.12, y0 + 0.05, y0 + 0.12, 0.6, 0.71, [28, 28, 32]);
    m.end();
    m.plant({ x: px, y: py, h: 0.6, w: 0, p: 2 * q, ph: 0.16, kind: "lily", seed: 5, size: 0.8 }); // the leaves only (w 0): the pot is its own box
    m.block(x0, x1, y0, y1);
  }
  {
    const x0 = ROW_A + 0.11, x1 = ROW_A + 0.53, y0 = 1.5, y1 = 2.05;
    pedestal(x0, x1, y0, y1, 1);
    m.box(x0 + 0.01, x1 - 0.01, y0 + 0.03, y1 - 0.03, 0.6, 0.9, [234, 234, 231]);
    m.box(x0 + 0.01, x1 - 0.01, y0 + 0.03, y1 - 0.03, 0.9, 0.93, [206, 208, 212]);
    m.box(x0 + 0.05, x1 - 0.05, y0 + 0.1, y1 - 0.1, 0.93, 0.99, [226, 226, 223]);
    m.box(x0 + 0.08, x1 - 0.08, y0 + 0.14, y1 - 0.14, 0.99, 0.996, [150, 154, 160]);
    m.box(x1 - 0.01, x1 - 0.008, y0 + 0.08, y1 - 0.08, 0.7, 0.76, [60, 62, 68]);
    m.box(x1 - 0.01, x1 - 0.008, y0 + 0.08, y0 + 0.2, 0.8, 0.86, [40, 60, 110]);
    m.end();
    m.block(x0, x1, y0, y1);
  }
  // by the windows: the lounge
  {
    const x0 = 14.15, x1 = 15.7, y0 = NF + 0.05, y1 = y0 + 0.82, xm = (x0 + x1) / 2, C = [206, 198, 184], C2 = [216, 209, 196], C3 = [196, 188, 174];
    for (const [fx, fy] of [[x0 + 0.03, y0 + 0.03], [x1 - 0.09, y0 + 0.03], [x0 + 0.03, y1 - 0.09], [x1 - 0.09, y1 - 0.09]])
      m.box(fx, fx + 0.06, fy, fy + 0.06, 0, 0.06, [62, 44, 34]);
    m.box(x0, x1, y0, y1, 0.06, 0.26, C3);
    m.box(x0, x0 + 0.18, y0, y1, 0.26, 0.6, C);
    m.box(x1 - 0.18, x1, y0, y1, 0.26, 0.6, C);
    m.box(x0 + 0.18, xm, y0, y0 + 0.24, 0.26, 0.82, C);
    m.box(xm, x1 - 0.18, y0, y0 + 0.24, 0.26, 0.8, C3);
    m.box(x0 + 0.18, xm - 0.005, y0 + 0.24, y1, 0.26, 0.43, C2);
    m.box(xm + 0.005, x1 - 0.18, y0 + 0.24, y1, 0.26, 0.43, C2);
    m.box(x1 - 0.5, x1 - 0.2, y0 + 0.25, y0 + 0.37, 0.43, 0.75, [198, 190, 44]); // the yellow cushion
    m.box(xm + 0.04, xm + 0.26, y0 + 0.4, y0 + 0.6, 0.43, 0.55, [242, 212, 62]);
    m.box(xm + 0.09, xm + 0.21, y0 + 0.44, y0 + 0.56, 0.55, 0.64, [246, 218, 72]); // the chick: its body, its head,
    m.box(xm + 0.13, xm + 0.17, y0 + 0.56, y0 + 0.59, 0.58, 0.61, [236, 140, 40]); // its beak
    m.end({ seat: true });
    m.block(x0, x1, y0, y1);
    const t0 = 14.32, t1 = 15.27, u0 = 1.2, u1 = 1.7, h = 0.42, W = [84, 50, 32];
    for (const [fx, fy] of [[t0 + 0.04, u0 + 0.04], [t1 - 0.08, u0 + 0.04], [t0 + 0.04, u1 - 0.08], [t1 - 0.08, u1 - 0.08]])
      m.box(fx, fx + 0.04, fy, fy + 0.04, 0, h - 0.03, [66, 38, 24]);
    m.box(t0, t1, u0, u1, h - 0.03, h, W, { edge: "rgba(50,28,18,.9)" });
    m.box(t0 + 0.5, t0 + 0.82, u0 + 0.04, u0 + 0.22, h, h + 0.04, [236, 236, 232]);
    m.box(t0 + 0.6, t0 + 0.72, u0 + 0.04, u0 + 0.22, h + 0.04, h + 0.042, [206, 40, 44]);
    m.box(t0 + 0.42, t0 + 0.64, u0 + 0.26, u0 + 0.46, h, h + 0.012, [206, 212, 218]);
    m.box(t0 + 0.45, t0 + 0.61, u0 + 0.29, u0 + 0.43, h + 0.012, h + 0.04, [204, 44, 52]);
    m.box(t0 + 0.14, t0 + 0.38, u0 + 0.24, u0 + 0.46, h, h + 0.012, [206, 212, 218]);
    m.box(t0 + 0.17, t0 + 0.35, u0 + 0.27, u0 + 0.43, h + 0.012, h + 0.03, [228, 152, 62]);
    m.box(t0 + 0.7, t0 + 0.9, u0 + 0.27, u0 + 0.45, h, h + 0.12, [180, 142, 100]);
    m.box(t0 + 0.03, t0 + 0.12, u0 + 0.3, u0 + 0.44, h, h + 0.13, [78, 168, 96]);
    m.box(t0 + 0.3, t0 + 0.35, u0 + 0.08, u0 + 0.13, h, h + 0.17, [44, 150, 72]);
    m.box(t0 + 0.16, t0 + 0.25, u0 + 0.06, u0 + 0.15, h, h + 0.07, [40, 40, 44]);
    m.box(t0 + 0.18, t0 + 0.23, u0 + 0.08, u0 + 0.13, h + 0.07, h + 0.11, [96, 150, 92]);
    m.end();
    m.block(t0, t1, u0, u1);
  }
  const LEAN_N = -2.27, BAGS = [[16.15, 0.6, popArt], [16.96, 0.64, label]];
  for (const [cx, cy, print] of BAGS) {
    m.beanBag(cx, cy, print, LEAN_N);
    m.block(cx - 0.38, cx + 0.38, cy - 0.38, cy + 0.38);
  }
  m.plant({ x: 17.5, y: 0.31, h: 0, p: 0.24, ph: 0.62, kind: "lily", seed: 9, size: 1.1, pot: [26, 26, 29] });
  m.block(17.38, 17.62, 0.19, 0.43);
  m.plant({ x: 13.36, y: 0.38, h: 0, p: 0.38, ph: 0.4, kind: "yucca", seed: 21, size: 1.25, pot: [238, 238, 234] });
  m.block(13.17, 13.55, 0.19, 0.57);
  // the east wall
  const r = seeded(4242);
  const SPINES = [[196, 44, 44], [36, 60, 120], [232, 228, 214], [30, 30, 34], [226, 170, 50], [44, 120, 96], [150, 60, 130], [220, 112, 44], [70, 150, 200], [120, 34, 40], [240, 240, 236], [60, 64, 74]];
  const books = (f, a, b, z, hi, pick) => {
    for (let y = a; y < b - 0.02;) {
      const w = Math.min(b - y, 0.028 + r() * 0.03), h = hi * (0.78 + r() * 0.22), d = 0.14 + r() * 0.05;
      m.box(f, f + d, y, y + w - 0.002, z, z + h, pick ? pick(r()) : SPINES[Math.floor(r() * SPINES.length)]);
      y += w;
    }
  };
  const pile = (x0, x1, y0, y1, z, list) => {
    let at = z;
    for (const [h, rgb, inset = 0] of list) {
      m.box(x0 + inset, x1 - inset * 0.5, y0 + inset, y1 - inset, at, at + h, rgb);
      at += h;
    }
  };
  {
    const x0 = EF - 0.28, x1 = EF, y0 = 0.62, y1 = 1.22, H = 2.0, t = 0.02, f = x0 + 0.03;
    m.box(x0, x1, y0, y0 + t, 0, H, OAK);
    m.box(x0, x1, y1 - t, y1, 0, H, OAK);
    m.box(x1 - 0.012, x1, y0 + t, y1 - t, 0.04, H - t, OAK_D);
    m.box(x0, x1 - 0.012, y0 + t, y1 - t, H - t, H, OAK);
    m.box(x1 - 0.012, x1, y0 + t, y1 - t, H - t, H, OAK);
    m.box(x0 + 0.01, x1 - 0.012, y0 + t, y1 - t, 0, 0.04, OAK_D);
    const zs = [0.04, 0.36, 0.68, 1.0, 1.32, 1.64];
    for (const z of zs) m.box(x0, x1 - 0.012, y0 + t, y1 - t, z, z + t, OAK);
    const s = k => zs[k] + t, a = y0 + t + 0.01, b = y1 - t - 0.01;
    pile(f, f + 0.2, a, a + 0.22, s(0), [[0.05, [86, 172, 98]], [0.02, [120, 30, 40], 0.01], [0.02, [34, 34, 40], 0.015]]);
    m.box(f + 0.02, f + 0.2, a + 0.28, b, s(0), s(0) + 0.14, [236, 236, 232]);
    m.box(f, f + 0.16, a + 0.14, a + 0.46, s(1), s(1) + 0.12, [88, 100, 68]);
    m.box(f, f + 0.2, a, a + 0.12, s(1), s(1) + 0.16, [238, 238, 234]);
    pile(f, f + 0.2, a, a + 0.16, s(2), [[0.03, [232, 228, 214]], [0.025, [200, 80, 50], 0.01], [0.02, [240, 240, 236], 0.01]]);
    pile(f, f + 0.2, a + 0.26, b, s(2), [[0.03, [240, 240, 236]], [0.03, [230, 226, 212], 0.01], [0.02, [60, 60, 66], 0.02], [0.03, [236, 236, 232], 0.02]]);
    books(f, a + 0.04, a + 0.36, s(3), 0.22, q => (q < 0.7 ? [214, 196, 150] : [196, 176, 124]));
    books(f, a + 0.37, b, s(3), 0.22, q => (q < 0.5 ? [238, 236, 230] : [190, 44, 40]));
    books(f, b - 0.14, b, s(4), 0.24, q => (q < 0.4 ? [56, 128, 88] : q < 0.7 ? [222, 208, 170] : [36, 34, 36]));
    m.end();
    m.block(x0, x1, y0, y1);
  }
  {
    const x0 = EF - 0.3, x1 = EF, y0 = 1.26, y1 = 3.46, tb = 0.02, Ht = 1.14, f = x0 + 0.04, RIM = 0.15;
    for (const [ux, uy] of [[x0, y0], [x1 - tb, y0], [x0, y1 - tb], [x1 - tb, y1 - tb]])
      m.box(ux, ux + tb, uy, uy + tb, 0, Ht, STEEL);
    m.box(x0, x1, y0, y1, Ht, Ht + 0.03, OAK, { edge: "rgba(120,90,56,.9)" });
    const zs = [0.2, 0.5, 0.8];
    for (const z of zs) m.box(x0, x1, y0 + tb, y1 - tb, z, z + 0.025, OAK, { edge: "rgba(120,90,56,.9)" });
    const a = y0 + 0.04, b = y1 - 0.04;
    books(f, a, a + 0.34, zs[0] + 0.025, 0.24, () => [34, 32, 34]);
    books(f, a + 0.36, b, zs[0] + 0.025, 0.24);
    books(f, a, b, zs[1] + 0.025, 0.25);
    pile(f, f + 0.22, a, a + 0.3, zs[2] + 0.025, [[0.03, [238, 238, 234]], [0.03, [226, 226, 222], 0.01], [0.03, [240, 240, 236], 0.005], [0.03, [214, 220, 226], 0.012]]);
    pile(f, f + 0.2, a + 0.34, a + 0.56, zs[2] + 0.025, [[0.025, [240, 240, 236]], [0.02, [70, 150, 110], 0.01]]);
    books(f, a + 0.62, a + 1.12, zs[2] + 0.025, 0.24, q => (q < 0.75 ? [240, 238, 232] : [196, 44, 44]));
    books(f, a + 1.14, a + 1.66, zs[2] + 0.025, 0.25, q => (q < 0.8 ? [30, 30, 34] : [196, 150, 60]));
    books(f, a + 1.68, b, zs[2] + 0.025, 0.25, q => q < 0.6 ? [238, 226, 170] : q < 0.8 ? [196, 44, 44] : [240, 240, 236]);
    const z = Ht + 0.03, pots = [[1.86, 0.09, [30, 30, 33], "pothos", 0.75, 31], [2.56, 0.11, [182, 98, 62], "lily", 0.75, 33], [3.1, 0.06, [30, 30, 33], "syngonium", 0.5, 35]];
    pile(f, f + 0.22, a, a + 0.34, z, [[0.012, [232, 120, 44]], [0.045, [30, 30, 34], 0.01], [0.04, [26, 26, 30], 0.015], [0.04, [34, 34, 38], 0.02]]);
    pile(f, f + 0.2, a + 0.86, a + 1.12, z, [[0.035, [140, 36, 34]], [0.03, [236, 236, 232], 0.01], [0.03, [228, 228, 224], 0.02]]);
    pile(f, f + 0.2, a + 1.4, a + 1.7, z, [[0.035, [200, 40, 40]], [0.03, [30, 30, 34], 0.015], [0.025, [236, 232, 220], 0.02]]);
    pile(f, f + 0.2, b - 0.2, b, z, [[0.04, [44, 62, 120]], [0.035, [56, 78, 140], 0.01], [0.03, [230, 150, 120], 0.02]]);
    const px = x0 + 0.15;
    for (const [py, q, rgb] of pots) m.box(px - q, px + q, py - q, py + q, z, z + RIM, rgb);
    m.end();
    for (const [py, q, , kind, size, seed] of pots)
      m.plant({ x: px, y: py, h: z, w: 0, p: 2 * q, ph: RIM, kind, seed, size }); // the leaves only (w 0): the pot is its own box
    m.block(x0, x1, y0, y1);
  }
  {
    const x0 = EF - 0.42, x1 = EF, y0 = 3.5, y1 = 4.3, ym = (y0 + y1) / 2, H = 2.2;
    m.box(x0 + 0.03, x1, y0 + 0.02, y1 - 0.02, 0, 0.06, [214, 214, 211]);
    m.box(x0 + 0.02, x1, y0, y1, 0.06, H, CAB);
    for (const [za, zb] of [[0.08, 0.93], [0.95, H - 0.01]]) {
      m.box(x0, x0 + 0.02, y0 + 0.002, ym - 0.002, za, zb, WHITE);
      m.box(x0, x0 + 0.02, ym + 0.002, y1 - 0.002, za, zb, WHITE);
    }
    for (const [za, zb] of [[0.72, 0.88], [1.0, 1.16]])
      for (const hy of [ym - 0.05, ym + 0.03]) m.box(x0 - 0.015, x0, hy, hy + 0.02, za, zb, [176, 178, 182]);
    for (const hy of [ym - 0.045, ym + 0.035]) m.box(x0 - 0.006, x0, hy, hy + 0.012, 0.9, 0.92, [60, 60, 64]);
    m.end();
    m.block(x0, x1, y0, y1);
  }
  {
    const x0 = EF - 0.4, x1 = EF, y0 = 4.3, y1 = 5.9, yu = 4.8, H = 2.2, t = 0.02, f = x0 + 0.05;
    m.box(x0 + 0.03, x1, y0 + 0.02, y1 - 0.02, 0, 0.06, [214, 214, 211]);
    m.box(x0, x1, y0, y0 + t, 0.06, H, CAB);
    m.box(x0, x1, y1 - t, y1, 0.06, H, CAB);
    m.box(x1 - t, x1, y0 + t, y1 - t, 0.06, H, [230, 230, 227]);
    m.box(x0, x1 - t, yu - t / 2, yu + t / 2, 0.06, H - t, CAB);
    m.box(x0, x1 - t, y0 + t, yu - t / 2, H - t, H, CAB);
    m.box(x0, x1 - t, yu - t / 2, y1 - t, H - t, H, CAB);
    const ym = (yu + t / 2 + y1 - t) / 2;
    for (const [a, b, hy] of [[y0 + t, yu - t / 2, y0 + t + 0.05], [yu + t / 2, ym, ym - 0.06], [ym, y1 - t, ym + 0.04]]) {
      m.box(x0, x0 + 0.02, a + 0.002, b - 0.002, 0.08, 0.9, WHITE);
      m.box(x0 - 0.015, x0, hy, hy + 0.02, 0.6, 0.78, [30, 30, 33]);
    }
    const zn = [0.9, 1.22, 1.54, 1.86], zw = [0.9, 1.3, 1.62, 1.94];
    for (const z of zn) m.box(x0, x1 - t, y0 + t, yu - t / 2, z, z + t, CAB);
    for (const z of zw) m.box(x0, x1 - t, yu + t / 2, y1 - t, z, z + t, CAB);
    const n = k => zn[k] + t, w = k => zw[k] + t, a = y0 + t + 0.02, c = yu + t / 2 + 0.03, e = y1 - t - 0.03;
    m.box(f + 0.02, f + 0.2, a + 0.2, a + 0.4, n(0), n(0) + 0.07, [182, 142, 96]); // a carton
    m.box(f, f + 0.22, a + 0.06, a + 0.34, n(1), n(1) + 0.02, [36, 36, 40]);
    m.box(f, f + 0.22, a + 0.06, a + 0.34, n(1) + 0.07, n(1) + 0.09, [36, 36, 40]); // the wire trays
    m.box(f + 0.2, f + 0.22, a + 0.06, a + 0.34, n(1) + 0.02, n(1) + 0.07, [36, 36, 40]);
    pile(f, f + 0.24, a + 0.04, a + 0.36, n(2), [[0.03, [246, 246, 244]], [0.03, [238, 238, 236], 0.01], [0.03, [246, 246, 244], 0.004]]);
    pile(f, f + 0.22, a + 0.1, a + 0.4, n(3), [[0.05, [44, 74, 178]], [0.05, [52, 84, 190], 0.004], [0.05, [44, 74, 178]], [0.05, [52, 84, 190], 0.004]]); // reams of paper
    m.box(f, f + 0.2, a, a + 0.08, n(3), n(3) + 0.03, [240, 240, 238]);
    pile(f, f + MACBOOK.D, c, c + MACBOOK.W, w(0), Array.from({ length: 7 }, (_, k) => [0.017, k % 2 ? [104, 106, 112] : [124, 126, 132]]));
    m.box(f + 0.02, f + 0.22, e - 0.34, e - 0.04, w(0), w(0) + 0.1, [184, 144, 98]);
    m.box(f, f + 0.24, c, c + 0.3, w(1), w(1) + 0.2, [240, 240, 237]);
    m.box(f + 0.02, f + 0.2, c + 0.36, c + 0.6, w(1), w(1) + 0.07, [40, 70, 122]);
    m.box(f, f + 0.24, e - 0.34, e, w(1), w(1) + 0.15, [214, 220, 224]);
    m.box(f, f + 0.22, c + 0.02, c + 0.42, w(2), w(2) + 0.16, [36, 36, 40]);
    m.box(f + 0.02, f + 0.1, c + 0.5, c + 0.58, w(2), w(2) + 0.2, [74, 144, 204]);
    m.box(f + 0.02, f + 0.07, c + 0.62, c + 0.78, w(2), w(2) + 0.06, [222, 52, 96]);
    m.box(f, f + 0.22, e - 0.2, e, w(2), w(2) + 0.012, [246, 246, 244]);
    m.box(f, f + 0.2, c + 0.06, c + 0.38, w(3), w(3) + 0.08, [232, 232, 229]);
    pile(f, f + 0.22, e - 0.34, e - 0.02, w(3), [[0.02, [232, 92, 152]], [0.02, [246, 246, 244], 0.01], [0.03, [238, 238, 236], 0.004], [0.012, [226, 150, 60], 0.02]]);
    m.box(x0 + 0.06, x0 + 0.18, y0 + 0.3, y1 - 0.2, H, H + 0.12, [240, 240, 238]);
    m.box(x0 + 0.2, x0 + 0.3, y0 + 0.5, y1 - 0.1, H, H + 0.1, [228, 230, 234]);
    m.end();
    m.block(x0, x1, y0, y1);
  }  // returned: area [12.2, 0.15, 17.75, 6.1]; shift { from: [15.12, 2.1, 17.22, 6.0], dx: -0.3 } (the plan's things and people of the east row move with it);
  //   noChair [[17.235, 0.28], [16.97, 5.5125], [15.37, 3.5625]]; moved [{ at: [15.37, 2.5875], dy: 0.2825 }]
  m.place("spot", 14.58, 0.78, { flip: false, back: false }); // on the sofa
  m.place("spot", 16.96, 0.74, { flip: false, back: false }); // on the second bean bag
```
