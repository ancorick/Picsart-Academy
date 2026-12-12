// The WebGL trial (?gl, gl.js): a floor's solids (floor.js) made once into geometry for the graphics card, in the
// map's own units (tiles, z up). What the 2D map works out again for every angle of a turn (which faces show, how
// they are lit, how high a wall stands at the back, what is in front of what) the card does in its vertex shader and
// its depth buffer, from the camera's turn given as uniforms: a frame of a turn costs the same as a frame standing.
// The faces are coloured as shapes.js and stairs.js colour them (the same light, the same shades); textures, grain,
// edge lines and the pictures drawn by hand are not in the trial (those things stand as plain boxes).
// (the map's modules are asked for at the address app.js has them at, with the deploy's stamp on it, read from this
// module's own address: tools/stamp.mjs stamps the imports of v2/ and not of gl/, and a module asked for at another
// address is another module, with a state of its own)
const V = new URL(import.meta.url).search;
const [THREE, { app }, { FONT }, { rel, fpOf }, P] = await Promise.all([
  import(`./three.min.js${V}`),
  import(`../state.js${V}`),
  import(`../glass.js${V}`),
  import(`../order.js${V}`),
  import(`../projection.js${V}`),
]);

// (stairs.js's materials, for its faces that name one)
const COL = {
  tread: [217, 211, 202],
  riser: [196, 189, 180],
  waist: [176, 170, 164],
  stringer: [62, 60, 62],
  rail: [30, 30, 33],
  cap: [242, 241, 237],
  work: [233, 231, 226],
  crt: [231, 225, 210],
  screen: [28, 33, 38],
  caseDark: [26, 27, 30],
  steel: [56, 56, 60],
  marble: [214, 214, 210],
  glass: [205, 232, 240],
};
// the colour of the things the trial draws as plain boxes, by kind
const STAND_IN = {
  sprite: [150, 160, 176],
  sofa: [214, 160, 48],
  custom: [140, 148, 160],
  vase: [210, 205, 196],
  recwall: [230, 228, 224],
  recend: [230, 228, 224],
};

// any colour the canvas knows, as [r, g, b, a] (0..255, a 0..1)
const probe = /** @type {CanvasRenderingContext2D} */ (
  document.createElement("canvas").getContext("2d", { willReadFrequently: true })
);
const parsed = new Map();
/** @param {string} css @returns {number[]} */
export function rgbaOf(css) {
  let v = parsed.get(css);
  if (v) return v;
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = "#000";
  probe.fillStyle = css;
  probe.fillRect(0, 0, 1, 1);
  const d = probe.getImageData(0, 0, 1, 1).data;
  v = [d[0], d[1], d[2], d[3] / 255];
  parsed.set(css, v);
  return v;
}

// The vertex shader of the solids. A vertex carries its face's normal and base colour, how it is lit (aShade.x:
// 0 as shapes.js lights a box's sides, 1 as stairs.js lights a piece's faces, 2 its colour as it is, 3 a bean bag,
// 4 the sofa's velvet, 5 as a piece's face turned another way, aN.xyz), and, for what rises, sinks or goes as the
// camera turns, its mode (aShade.y, bits; SHAPE below); aShade.z: its role (a vertex of the top: 1); aZ: the box's
// foot and top; aWhere: the solid's middle, its laptop's number, its look (1 felt's grain over it, 2 marble).
// (uLower: the first floor's part seen a storey down from the second, placed as building.js places it: fitted
// east-west piece by piece, uFitFrom to uFitTo, moved by uUnder; vPart: where a point is in camera space, for CLIP.
// uOther: the other floor whole, both floors at once (both.js), moved by uOther.xyz: under or over the one shown as
// building.js's drawStorey puts it, a storey and the gap between them apart)
// The first floor's part lies LOW_D further back in depth than where it is: the second floor's floor (in depth only, and
// itself 1 back, under what stands on it) then hides all of the part not seen through the void, as building.js paints
// that floor over it. (What of the part comes up to the second floor's height, the tops of its walls, poked through.)
// So does the other floor whole under the one shown, and over it it lies LOW_D nearer: the second floor is always over
// the first, as building.js paints it after (a storey is as high as the walls at the back: with the floors hardly
// apart those walls' tops would meet the second floor's floor). pushD: that, in depth.
export const LOW_D = 2;
export const PROJECT = /* glsl */ `
uniform float uVC, uVS, uCX, uCY, uCamX, uCamY, uZoom, uW, uH, uBias, uLower;
const float LOWD = ${LOW_D.toFixed(1)};
uniform vec3 uFitFrom, uFitTo, uUnder;
uniform vec4 uOther;
varying vec2 vPart;
const float PX = 30.0, ZPX = 24.0, DK = 1.25, DR = 400.0;
float pushD() { return uLower > 0.5 ? -LOWD : uOther.w > 0.5 ? sign(uOther.z) * LOWD : 0.0; }
vec2 turnUV(vec2 n) { return vec2(n.x * uVC - n.y * uVS, n.x * uVS + n.y * uVC); }
vec3 place(vec3 p) {
  if (uOther.w > 0.5) return p + uOther.xyz;
  if (uLower < 0.5) return p;
  bool a = p.x <= uFitFrom.y;
  float x0 = a ? uFitFrom.x : uFitFrom.y, x1 = a ? uFitFrom.y : uFitFrom.z;
  float y0 = a ? uFitTo.x : uFitTo.y, y1 = a ? uFitTo.y : uFitTo.z;
  return vec3(y0 + (p.x - x0) * (y1 - y0) / (x1 - x0), p.y, p.z) + uUnder;
}
// a point to camera space (the screen at zoom 1, projection.js px) and its depth (larger: nearer)
vec3 camOf(vec3 p) {
  vec2 t = turnUV(p.xy - vec2(uCX, uCY));
  return vec3((t.x - t.y) * PX, (t.x + t.y) * PX * 0.5 - p.z * ZPX, t.x + t.y + DK * p.z);
}
vec4 clipOf(vec2 xy, float d) {
  vPart = xy;
  return vec4((xy.x - uCamX) * uZoom * 2.0 / uW, -(xy.y - uCamY) * uZoom * 2.0 / uH, -(d + pushD()) / DR - uBias, 1.0);
}
vec4 project(vec3 p) {
  vec3 c = camOf(p);
  return clipOf(c.xy, c.z);
}`;
// The first moments (intro.js): each thing growing into its place as popShape draws it, under a map of camera space
// (drawUnder): a thing from the point under its middle, a wall up from the line of its foot. uPop, per thing by its
// number (sid): r 0 standing as it is, 1 not there yet, 2 + its size now a thing (ba: the map's move), 4 + its height
// now a wall (g its foot's slope, a the map's move up); uPopOn 0: nothing coming.
export const POP = /* glsl */ `
uniform sampler2D uPop;
uniform vec2 uPopSize;
uniform float uPopOn;
bool popAt(inout vec2 xy, float sid) {
  if (uPopOn < 0.5 || sid < 0.5) return true;
  vec4 q = texture2D(uPop, (vec2(mod(sid, uPopSize.x), floor(sid / uPopSize.x)) + 0.5) / uPopSize);
  if (q.r < 0.5) return true;
  if (q.r < 1.5) return false;
  if (q.r < 3.75) {
    float v = q.r - 2.0;
    xy = xy * v + q.ba;
  } else xy.y = q.g * xy.x + (q.r - 4.0) * xy.y + q.a;
  return true;
}`;
// Where a vertex of a face is now, as shapes.js draws it, and whether the face is there at all. Its mode (bits): 1 a
// wall standing tall at the back (aN: its outward normals), 2 a cut-away part folding down (aFace: the way its front
// looks), 4 no higher than aZ.y, 8 there only while it looks at the camera (a laptop's screen), 16 fading as it turns
// away, gone when quite away (a booth's roof), 32 hung on a wall that rises and sinks, aN.xy its outward normal: there
// while the wall stands up to aZ.y, the thing's top (its place its own), 64 a part of a pane of glass (glass.js: below),
// 128 drawn from both sides (glass in a piece). The role: 1 a vertex of the top, 0 of the foot.
// A pane (64): its top zTop as the wall it stands in rises (aN.xy its normal, none: aN.z) no higher than aN.z, its top
// rail aN.w high while zTop is aFace.x or more; a part's role: 1 its top no higher than zTop (aZ its own foot and top),
// 2 a post up to the top rail, 3 the top rail, 4 a letter there while zTop is up to its top (aZ.y); and +.5 a vertex of
// its top.
// (a wall round the void, seen a storey down from the second floor: it stands up to the second floor while at the
// back, aRaise.xy its outward side, or always, aRaise.z 2; building.js's lowerMode)
const SHAPE = /* glsl */ `
uniform float uWallH, uBackH, uFoldTo;
float rise(vec2 n) {
  vec2 t = turnUV(n);
  float k = clamp(-(t.x + t.y) / 0.7, 0.0, 1.0);
  return uWallH + (uBackH - uWallH) * k * k * (3.0 - 2.0 * k);
}
float frontness(vec2 f) {
  vec2 t = turnUV(f);
  float k = clamp((t.x + t.y + 0.3) / 0.6, 0.0, 1.0);
  return k * k * (3.0 - 2.0 * k);
}
bool bit(float m, float b) { return mod(floor(m / b + 0.01), 2.0) > 0.5; }
// a wall's top now (n.zw: the other wall of a corner, as high as the higher)
float wallZ(vec4 n) {
  float r = rise(n.xy);
  if (n.z != 0.0 || n.w != 0.0) r = max(r, rise(n.zw));
  return r;
}
bool shape(inout vec3 p, float mode, float role, vec2 zz, vec4 nn, vec2 face, vec3 raise, out float fade) {
  fade = 1.0;
  if (bit(mode, 32.0) && rise(nn.xy) < zz.y - 0.01) return false;
  if (bit(mode, 64.0)) {
    float zTop = nn.z;
    if (nn.x != 0.0 || nn.y != 0.0) zTop = min(rise(nn.xy), nn.z);
    bool rail = nn.w > 0.0 && zTop >= face.x;
    float top = rail ? zTop - nn.w : zTop, T = floor(role + 0.01), lo = zz.x, hi;
    if (T > 3.5) return zz.y <= zTop + 1e-4;
    if (T < 1.5) hi = min(zz.y, zTop);
    else if (T < 2.5) hi = top;
    else {
      if (!rail) return false;
      lo = top;
      hi = zTop;
    }
    if (hi <= lo + 1e-4) return false;
    p.z = role - T > 0.25 ? hi : lo;
    return true;
  }
  float m = mod(mode, 32.0);
  bool raised = uLower > 0.5 && raise.z > 0.5;
  if (m > 0.5 || raised) {
    float z1 = zz.y;
    if (raised) z1 = raise.z > 1.5 ? uBackH : rise(raise.xy);
    else if (bit(m, 1.0)) z1 = bit(m, 4.0) ? min(wallZ(nn), zz.y) : wallZ(nn);
    if (bit(m, 2.0) && z1 > uFoldTo) z1 = uFoldTo + (z1 - uFoldTo) * frontness(face);
    if (bit(m, 8.0) && frontness(face) < 0.5) return false;
    if (bit(m, 16.0)) {
      fade = frontness(face);
      if (fade < 0.02) return false;
    }
    if (z1 <= zz.x + 0.01) return false;
    p.z = role > 0.5 ? z1 : zz.x;
  }
  return true;
}
// (seen a storey down: only what stands in the first floor's part, by its middle, as building.js chooses it)
uniform vec4 uPart;
bool mine(vec2 at) {
  float tol = 0.24;
  return uLower < 0.5 || (at.x > uPart.x - tol && at.x < uPart.z + tol && at.y > uPart.y - tol && at.y < uPart.w + tol);
}
// (a laptop, by its number: there only while someone sits at it, its place in uLaps lit; building.js's laptopsInUse)
uniform sampler2D uLaps;
uniform vec2 uLapsSize;
bool lapOff(float id) {
  if (id < 0.5) return false;
  vec2 at = vec2(mod(id, uLapsSize.x), floor(id / uLapsSize.x));
  return texture2D(uLaps, (at + 0.5) / uLapsSize).r < 0.5;
}
// (lifted for a moment, camera pixels: in the wave of a lesson beginning, building.js's waveLift by the solid's middle,
// its place in uLaps's green (16 pixels at the most); w: aWhere.w, its number four times over (0: never lifted, as the
// walls and the panes) and its look; not seen a storey down)
float hopUp(float w) {
  float id = floor(w / 4.0);
  if (id < 0.5 || uLower > 0.5) return 0.0;
  vec2 at = vec2(mod(id, uLapsSize.x), floor(id / uLapsSize.x));
  return texture2D(uLaps, (at + 0.5) / uLapsSize).g * 16.0;
}
// a face turned away from the camera is not drawn, as the 2D map leaves it out (but glass in a piece)
bool turnedAway(vec3 n, float mode) {
  vec2 t = turnUV(n.xy);
  return !bit(mode, 128.0) && t.x + t.y + DK * n.z <= 1e-4;
}`;
const SOLID_VS = /* glsl */ `
attribute vec3 aNormal;
attribute vec4 aColor;
attribute vec4 aShade;
attribute vec2 aZ;
attribute vec4 aN;
attribute vec2 aFace;
attribute vec3 aRaise;
// (aWhere: the solid's middle, its laptop's number (0: none), its look (1 grain, 2 marble) and four times its number
// in the wave (hopUp))
attribute vec4 aWhere;
uniform vec3 uTint;
varying vec4 vColor;
// x: felt's grain over it (1), y: marble's shade over its stone (-1: not marble)
varying vec2 vLook;
varying vec2 vCam;
#if defined(PANE) || defined(CLAMP)
varying vec3 vWhere;
#endif
#ifdef PANE
// (a cell of a pane's glass, SOLID_FS's ownFrame: aCell where the frame is along the pane on either side of it, its
// foot, the pane's line; aPane along x or y, and how far across the line the frame reaches there (0: none))
attribute vec4 aCell;
attribute vec4 aPane;
varying vec4 vCell;
varying vec4 vPane;
#endif
#ifdef CLAMP
// (a thing that goes into walls: the numbers of those walls in its floor's clamp texture, CLAMP_FS)
attribute vec4 aClamp;
varying vec4 vClamp;
#endif
${PROJECT}
${SHAPE}
${POP}
void main() {
  float model = aShade.x, fade;
  vec3 p = position, n = normalize(aNormal);
  if (!mine(aWhere.xy) || lapOff(aWhere.z) || !shape(p, aShade.y, aShade.z, aZ, aN, aFace, aRaise, fade) || turnedAway(n, aShade.y)) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vColor = vec4(0.0);
    return;
  }
#if defined(PANE) || defined(CLAMP)
  vWhere = p;
#endif
#ifdef PANE
  vCell = aCell;
  vPane = aPane;
#endif
#ifdef CLAMP
  vClamp = aClamp;
#endif
  vec2 t = turnUV(n.xy);
  float k = 1.0, add = aShade.w, lit = max(0.0, (t.x * 0.45 - t.y * 0.55 + n.z) / 1.2263);
  if (model < 0.5) {
    float l = length(t);
    k = 0.78 + 0.14 * (l > 1e-6 ? (t.x * 0.55 - t.y * 0.8) / l : 0.0);
  } else if (model < 1.5) {
    k = 0.55 + 0.55 * lit;
  } else if (model < 2.5) {
  } else if (model < 3.5) {
    // (a bean bag, proxima.js: its shade at the floor and its folds in aShade.w, in steps of a twelfth)
    k = floor((0.58 + 0.5 * lit) * aShade.w * 12.0 + 0.5) / 12.0;
    add = 0.0;
  } else if (model > 4.5) {
    // (lit as if turned another way, aN.xyz: stairs.js's ln, felt pleats too shallow to cull or sort apart)
    vec3 ln = normalize(aN.xyz);
    vec2 tl = turnUV(ln.xy);
    k = 0.55 + 0.55 * max(0.0, (tl.x * 0.45 - tl.y * 0.55 + ln.z) / 1.2263);
  } else {
    // (the hall sofa's velvet, sofa.js: a sheen where it turns away, its quilting's puff in aShade.w; -1 no sheen)
    k = 0.5 + 0.6 * lit;
    add = 0.0;
    if (aShade.w > -0.5) {
      float facing = (t.x + t.y + DK * n.z) / 1.8875;
      k *= aShade.w;
      add = 34.0 / 255.0 * pow(1.0 - clamp(facing, 0.0, 1.0), 3.0);
    }
  }
  vColor = vec4(clamp(aColor.rgb * k + add, 0.0, 1.0) * uTint, aColor.a * fade);
  vLook = vec2(mod(aWhere.w, 2.0) > 0.5 ? 1.0 : 0.0, mod(aWhere.w, 4.0) > 1.5 ? max(0.0, 0.95 - k) * 0.7 : -1.0);
  vec3 c = camOf(place(p));
  c.y -= hopUp(aWhere.w);
  vec2 xy = c.xy;
  if (!popAt(xy, floor(aWhere.w / 4.0))) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vColor = vec4(0.0);
    return;
  }
  c.xy = xy;
  vCam = c.xy;
  gl_Position = clipOf(c.xy, c.z);
}`;
// (the first floor's part seen a storey down: nothing past the column over it on the screen, as building.js clips it:
// a point of the screen is in it if under it, somewhere from the part's floor a storey down up to the shown floor,
// lies the part (uColumn, placed); vPart its place in camera space)
export const CLIP = /* glsl */ `
uniform float uLower, uVC, uVS, uCX, uCY, uBackH;
uniform vec4 uColumn;
varying vec2 vPart;
vec2 planOf(float a, float b) {
  vec2 t = vec2(a + b, b - a) * 0.5;
  return vec2(uCX, uCY) + vec2(t.x * uVC + t.y * uVS, -t.x * uVS + t.y * uVC);
}
bool outside() {
  if (uLower < 0.5) return false;
  float a = vPart.x / 30.0;
  vec2 p0 = planOf(a, (vPart.y - uBackH * 24.0) / 15.0), d = planOf(a, vPart.y / 15.0) - p0;
  float s0 = 0.0, s1 = 1.0;
  for (int k = 0; k < 2; k++) {
    float pk = k == 0 ? p0.x : p0.y, dk = k == 0 ? d.x : d.y, lo = k == 0 ? uColumn.x : uColumn.y,
      hi = k == 0 ? uColumn.z : uColumn.w;
    if (abs(dk) < 1e-6) {
      if (pk < lo || pk > hi) return true;
    } else {
      float ta = (lo - pk) / dk, tb = (hi - pk) / dk;
      s0 = max(s0, min(ta, tb));
      s1 = min(s1, max(ta, tb));
    }
  }
  return s0 > s1;
}`;
// A thing that goes into a wall (or into what hangs on one) the 2D map puts whole in front of that wall or whole behind
// it (order.js's rel, as for two things apart), where the card would show the part in the wall hidden and the part
// out of it in front: a black beam along a wall's top through a column standing out of it, a chair pushed into a
// cabinet's doors (clampsOf: the walls it goes into, each a box, how high it stands now, the side the 2D map puts the
// thing on, 1 in front, -1 behind, 0 no say, and 1 for what hangs on a wall, in its floor's clamp texture). Where the way through a point of it towards
// the camera (as SOLID_FS's ownFrame follows it, the other way) goes through such a wall, the point stays on its side of
// where that way meets the wall nearest the camera, in depth (as people.js keeps a person's picture). Not seen a storey
// down (its fitting, place(), bends that way).
export const CLAMP_FS = /* glsl */ `
#ifdef CLAMP
uniform sampler2D uClamp;
uniform vec2 uClampSize;
uniform vec4 uOther;
uniform float uBias, uZoom;
varying vec3 vWhere;
varying vec4 vClamp;
float clampD(float d0) {
  vec3 r = vec3(uVC + uVS, uVC - uVS, 1.25);
  // (and as far again as depth changes over a pixel or two: the edges are smoothed over several samples of a pixel,
  // each at its own depth, the depth given here the pixel's whole)
  float d = d0, e = 0.004 + 0.03 / uZoom;
  for (int k = 0; k < 4; k++) {
    float id = floor(vClamp[k] + 0.5);
    if (id < 0.5) continue;
    float u = (id + 0.5) / uClampSize.x;
    vec4 m = texture2D(uClamp, vec2(u, 0.75));
    if (abs(m.z) < 0.5) continue;
    vec4 b = texture2D(uClamp, vec2(u, 0.25));
    float lo = (m.x - vWhere.z) / r.z, hi = (m.y - vWhere.z) / r.z;
    if (abs(r.x) < 1e-5) {
      if (vWhere.x < b.x || vWhere.x > b.z) continue;
    } else {
      float t0 = (b.x - vWhere.x) / r.x, t1 = (b.z - vWhere.x) / r.x;
      lo = max(lo, min(t0, t1));
      hi = min(hi, max(t0, t1));
    }
    if (abs(r.y) < 1e-5) {
      if (vWhere.y < b.y || vWhere.y > b.w) continue;
    } else {
      float t0 = (b.y - vWhere.y) / r.y, t1 = (b.w - vWhere.y) / r.y;
      lo = max(lo, min(t0, t1));
      hi = min(hi, max(t0, t1));
    }
    if (hi < lo) continue;
    // (a step r nearer the camera is 2 + 1.25 * 1.25 nearer in depth; behind what hangs on a wall, behind all of it:
    // its flat things lie on the wall's face, at the far side of its box. The points of the thing on one pixel inside
    // the wall keep their order, each a 64th of how deep in the wall it is nearer or farther: put all at one depth,
    // a desk's top and what is under it came through each other in stripes)
    if (m.z > 0.0) d = max(d, d0 + 3.5625 * (hi - min(lo, 0.0) / 64.0) + e);
    else d = min(d, d0 + 3.5625 * ((m.w > 0.5 ? lo : hi) - max(hi, 0.0) / 64.0) - 2.0 * e);
  }
  return d;
}
// (lift: how much nearer than its point it is drawn, a line's hair)
void clampDepth(float lift) {
  if (uLower > 0.5) {
    gl_FragDepth = gl_FragCoord.z;
    return;
  }
  vec3 p = uOther.w > 0.5 ? vWhere + uOther.xyz : vWhere;
  vec2 t = p.xy - vec2(uCX, uCY);
  float d = clampD(t.x * (uVC + uVS) + t.y * (uVC - uVS) + 1.25 * p.z);
  float push = uOther.w > 0.5 ? sign(uOther.z) * ${LOW_D.toFixed(1)} : 0.0;
  gl_FragDepth = 0.5 * (-(d + lift + push) / 400.0 - uBias) + 0.5;
}
#endif`;
const PLAIN_FS = /* glsl */ `
varying vec4 vColor;
${CLIP}
${CLAMP_FS}
void main() {
  if (outside()) discard;
#if defined(CLAMP) && defined(LEAF)
  clampDepth(0.0);
#elif defined(CLAMP)
  clampDepth(0.02);
#endif
  gl_FragColor = vColor;
}`;
// The solids' fragments: felt's grain (paint.js's speckle, a device pixel a dot, laid from the corner of the camera's
// space as the 2D map lays it, uGrainAt) and marble (stairs.js's stone in camera space, its pattern at 0.3, darker as
// the face turns from the light).
const SOLID_FS = /* glsl */ `
uniform sampler2D uGrain, uMarble;
uniform vec2 uGrainAt;
uniform float uViewH;
uniform vec3 uTint;
varying vec4 vColor;
varying vec2 vLook;
varying vec2 vCam;
${CLIP}
${CLAMP_FS}
#ifdef PANE
// A pane's glass (paneOf) as shapes.js draws it, first, and its frame over it: a fragment of a cell of the glass is not
// drawn where, past it, the camera would see the pane's own frame. Its way on from it, away from the camera (camera
// space: a step back along the screen's point, projection.js), is followed through the frame's thickness: if it leaves
// the cell along the pane past a post (or the pane's end post), or below its foot into a rail, that is the frame's.
varying vec3 vWhere;
varying vec4 vCell;
varying vec4 vPane;
float dw;
float wGone(float w, float W) { return dw > 1e-5 ? (W - w) / dw : dw < -1e-5 ? (-W - w) / dw : 1e4; }
bool ownFrame() {
  bool alongX = vPane.x > 0.5;
  float u = alongX ? vWhere.x : vWhere.y, w = (alongX ? vWhere.y : vWhere.x) - vCell.w;
  vec2 d = vec2(-0.5 * (uVC + uVS), 0.5 * (uVS - uVC));
  float du = alongX ? d.x : d.y;
  dw = alongX ? d.y : d.x;
  return (vPane.y > 0.0 && du < 0.0 && u + du * wGone(w, vPane.y) < vCell.x) ||
    (vPane.z > 0.0 && du > 0.0 && u + du * wGone(w, vPane.z) > vCell.y) ||
    (vPane.w > 0.0 && vWhere.z - 0.625 * wGone(w, vPane.w) < vCell.z);
}
#endif
void main() {
  if (outside()) discard;
#ifdef PANE
  if (ownFrame()) discard;
#endif
#ifdef CLAMP
  clampDepth(0.0);
#endif
  vec4 c = vColor;
  if (vLook.y > -0.5) {
    vec3 stone = texture2D(uMarble, vCam / 48.0).rgb * uTint;
    c.rgb = mix(stone, vec3(20.0, 22.0, 26.0) / 255.0 * uTint, vLook.y);
  }
  if (vLook.x > 0.5) {
    vec2 at = mod(floor(vec2(gl_FragCoord.x, uViewH - gl_FragCoord.y) - uGrainAt), 96.0);
    vec4 g = texture2D(uGrain, (at + 0.5) / 96.0);
    c.rgb = mix(c.rgb, g.rgb * uTint, g.a);
  }
  gl_FragColor = c;
}`;
// The lines the 2D map strokes along edges (a wall's top, glass, a board's edge, marble's, a roof's seams): each a
// strip on the screen along its edge, as wide as the 2D map's stroke (aEnd.w CSS pixels and aRoles.w camera pixels at
// zoom 1), its ends where its face's corners are now (SHAPE, their roles aRoles.xy, its mode aRoles.z; aZF its face's
// foot and top, and which way it looks), there while its face is (turned to the camera, aNormal; none: always). aEnd:
// along it (0, 1), across (-1, 1), stretched by half its width at both ends (1: the corners of an outline closed). A wall's top edge against another wall (aNb: its normals, aNbZ: how it is told, 1
// shown while the other is lower, 2 while not as high (a corner's square), its top if it does not rise or -1, and 1 if
// of another colour): shapes.js's linkWalls and joins. A hair nearer than its face.
const LINE_VS = /* glsl */ `
attribute vec3 aB;
attribute vec4 aEnd;
attribute vec4 aRoles;
attribute vec4 aZF;
attribute vec4 aN;
attribute vec3 aRaise;
attribute vec3 aNormal;
attribute vec4 aEdge;
attribute vec4 aNb;
attribute vec3 aNbZ;
attribute vec4 aWhere;
uniform vec3 uTint;
varying vec4 vColor;
#ifdef CLAMP
attribute vec4 aClamp;
varying vec3 vWhere;
varying vec4 vClamp;
#endif
${PROJECT}
${SHAPE}
${POP}
void main() {
  vec3 a = position, b = aB;
  float mode = aRoles.z, fa, fb;
  bool there = mine(aWhere.xy) && !lapOff(aWhere.z) && shape(a, mode, aRoles.x, aZF.xy, aN, aZF.zw, aRaise, fa) &&
    shape(b, mode, aRoles.y, aZF.xy, aN, aZF.zw, aRaise, fb);
  if (dot(aNormal, aNormal) > 0.0 && turnedAway(normalize(aNormal), mode)) there = false;
  if (there && aNbZ.x > 0.5) {
    float nb = aNbZ.y >= 0.0 ? aNbZ.y : wallZ(aNb);
    bool hid = aNbZ.x < 1.5 ? nb >= a.z - 0.01 && !(aNbZ.z > 0.5 && nb < a.z + 0.01) : abs(nb - a.z) < 0.01;
    // (seen a storey down: a wall's joins drawn, its neighbours' tops not followed)
    if (uLower > 0.5) hid = aNbZ.x < 1.5;
    if (hid) there = false;
  }
  if (!there) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vColor = vec4(0.0);
    return;
  }
  vec3 A = camOf(place(a)), B = camOf(place(b));
  float up = hopUp(aWhere.w), sid = floor(aWhere.w / 4.0);
  A.y -= up;
  B.y -= up;
  vec2 pa = A.xy, pb = B.xy;
  if (!popAt(pa, sid) || !popAt(pb, sid)) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vColor = vec4(0.0);
    return;
  }
  A.xy = pa;
  B.xy = pb;
  vec2 sa = (A.xy - vec2(uCamX, uCamY)) * uZoom, sb = (B.xy - vec2(uCamX, uCamY)) * uZoom, d = sb - sa;
  float len = length(d), w = aEnd.w + aRoles.w * uZoom;
  vec2 dir = len > 1e-5 ? d / len : vec2(1.0, 0.0), across = vec2(-dir.y, dir.x);
  vec2 s = mix(sa, sb, aEnd.x) + across * aEnd.y * w * 0.5 + dir * (aEnd.x * 2.0 - 1.0) * aEnd.z * w * 0.5;
  vColor = vec4(aEdge.rgb * uTint, aEdge.a * mix(fa, fb, aEnd.x));
  vPart = s / uZoom + vec2(uCamX, uCamY);
#ifdef CLAMP
  vWhere = mix(a, b, aEnd.x);
  vClamp = aClamp;
#endif
  float dz = mix(A.z, B.z, aEnd.x) + 0.02 + pushD();
  gl_Position = vec4(s.x * 2.0 / uW, -s.y * 2.0 / uH, -dz / DR - uBias, 1.0);
}`;

// The floor: painted with all that lies on it by ground.js, on a canvas under this one; here only its place in depth,
// so what stands under it (the first floor's part seen from the second, a storey down) is hidden where it is
const FLOOR_VS = /* glsl */ `
${PROJECT}
void main() {
  gl_Position = project(place(position));
}`;
const FLOOR_FS = /* glsl */ `
${CLIP}
void main() {
  if (outside()) discard;
  gl_FragColor = vec4(0.0);
}`;

/** The uniforms every material of the trial shares (gl.js sets them each frame). */
export const U = {
  uVC: { value: 1 },
  uVS: { value: 0 },
  uCX: { value: 0 },
  uCY: { value: 0 },
  uCamX: { value: 0 },
  uCamY: { value: 0 },
  uZoom: { value: 1 },
  uW: { value: 1 },
  uH: { value: 1 },
  uBias: { value: 0 },
  uTint: { value: new THREE.Vector3(1, 1, 1) },
  uWallH: { value: 1 },
  uBackH: { value: 1 },
  uFoldTo: { value: 1 },
  uLower: { value: 0 },
  uFitFrom: { value: new THREE.Vector3(0, 1, 2) },
  uFitTo: { value: new THREE.Vector3(0, 1, 2) },
  uUnder: { value: new THREE.Vector3() },
  uPart: { value: new THREE.Vector4() },
  uColumn: { value: new THREE.Vector4() },
  uLaps: { value: null },
  uLapsSize: { value: new THREE.Vector2(1, 1) },
  uGrain: { value: null },
  uMarble: { value: null },
  uGrainAt: { value: new THREE.Vector2() },
  uViewH: { value: 1 },
  uPop: { value: null },
  uPopSize: { value: new THREE.Vector2(1, 1) },
  uPopOn: { value: 0 },
  // (w 0: placed as it is; a Vector4's own w is 1, which would take every floor for the other one: place())
  uOther: { value: new THREE.Vector4(0, 0, 0, 0) },
  uClamp: { value: null },
  uClampSize: { value: new THREE.Vector2(1, 1) },
};
const pattern = c => {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.flipY = false; // (its rows from the top, as the screen's)
  return t;
};
// (paint.js's felt speckle, the same dots: 96 x 96, a device pixel each)
U.uGrain.value = pattern(
  (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 96;
    const g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
    let sd = 977;
    const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 1400; k++) {
      g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${0.05 + r() * 0.08})` : `rgba(255,255,255,${0.04 + r() * 0.07})`;
      g.fillRect(Math.floor(r() * 96), Math.floor(r() * 96), 1, 1);
    }
    return c;
  })(),
);
// (stairs.js's marble, the same stone: soft clouds, grey veins, speckles on pale grey, 160 x 160 camera pixels)
U.uMarble.value = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 160;
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
  g.fillStyle = "#cfd0ce";
  g.fillRect(0, 0, 160, 160);
  let sd = 4111;
  const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 70; k++) {
    const x = r() * 160,
      y = r() * 160,
      rad = 6 + r() * 22,
      gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const tone = r() < 0.5 ? "150,152,150" : "232,232,230";
    gr.addColorStop(0, `rgba(${tone},${0.18 + r() * 0.2})`);
    gr.addColorStop(1, `rgba(${tone},0)`);
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.lineCap = "round";
  for (let k = 0; k < 9; k++) {
    let x = r() * 160,
      y = r() * 160;
    g.beginPath();
    g.moveTo(x, y);
    for (let n = 0; n < 6; n++) {
      x += (r() - 0.5) * 50;
      y += (r() - 0.3) * 30;
      g.lineTo(x, y);
    }
    g.strokeStyle = `rgba(120,122,122,${0.25 + r() * 0.3})`;
    g.lineWidth = 0.6 + r() * 1.4;
    g.stroke();
  }
  for (let k = 0; k < 500; k++) {
    g.fillStyle = `rgba(110,112,112,${r() * 0.35})`;
    g.fillRect(r() * 160, r() * 160, 1 + r() * 1.5, 1 + r());
  }
  const t = pattern(c);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  return t;
})();
const solidMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: SOLID_VS,
  fragmentShader: SOLID_FS,
  side: THREE.DoubleSide,
});
const clearMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: SOLID_VS,
  fragmentShader: SOLID_FS,
  side: THREE.DoubleSide,
  transparent: true,
  depthWrite: false,
});
// (the panes' glass in cells, each knowing its frame: SOLID_FS's ownFrame)
const paneMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: SOLID_VS,
  fragmentShader: SOLID_FS,
  side: THREE.DoubleSide,
  transparent: true,
  depthWrite: false,
  defines: { PANE: 1 },
});
// (what goes into walls, kept on the 2D map's side of them: CLAMP_FS; with its edge lines)
const clampMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: SOLID_VS,
  fragmentShader: SOLID_FS,
  side: THREE.DoubleSide,
  defines: { CLAMP: 1 },
});
// (a booth's roof, fading as it turns away: over what is in the booth, and in depth over what is past it)
const lidMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: SOLID_VS,
  fragmentShader: SOLID_FS,
  side: THREE.DoubleSide,
  transparent: true,
});
const lineMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: LINE_VS,
  fragmentShader: PLAIN_FS,
  side: THREE.DoubleSide,
  transparent: true,
  depthWrite: false,
});
const clampLineMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: LINE_VS,
  fragmentShader: PLAIN_FS,
  side: THREE.DoubleSide,
  transparent: true,
  depthWrite: false,
  defines: { CLAMP: 1 },
});
// (a tile further than it is: what lies on the floor, a shadow drawn by hand under a thing a little in front of its
// foot, is not cut by it; the storey under it is far further)
// (and it marks where it lies in the stencil, drawn first: the first floor's part seen from the second is drawn only
// where the second floor has no floor, through the void, as building.js paints that floor over it: lowerOf. Its walls
// and things that come up to the second floor's height, or past it as they spring into their places in the first
// moments, are not seen through the floor. The three.js constants by their values: the trimmed build lacks them)
const STENCIL = { ALWAYS: 519, NOT_EQUAL: 517, KEEP: 7680, REPLACE: 7681 };
const floorMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uBias: { value: -1 / 400 } },
  vertexShader: FLOOR_VS,
  fragmentShader: FLOOR_FS,
  side: THREE.DoubleSide,
  stencilWrite: true,
  stencilRef: 1,
  stencilFunc: STENCIL.ALWAYS,
  stencilFail: STENCIL.REPLACE,
  stencilZFail: STENCIL.REPLACE,
  stencilZPass: STENCIL.REPLACE,
  colorWrite: false,
});

// The leaves of the sofa's planter (sofa.js): each drawn flat to the screen from its foot to its tip, as sofa.js draws
// it (a spiky one by two curves bowed apart, a dusty miller's broad and wavy, a tuft of moss a disc at its tip), its
// width on the screen; in depth from its foot's to its tip's. aLeaf: how far along (0..1), which side (-1, 1), the
// width (camera pixels at zoom 1), the bend; aKind 0 spiky, 1 dusty, 2 moss.
const LEAF_VS = /* glsl */ `
attribute vec3 aTip;
attribute vec4 aLeaf;
attribute float aKind;
attribute vec3 aCol;
attribute float aSid;
uniform vec3 uTint;
varying vec4 vColor;
#ifdef CLAMP
attribute vec4 aClamp;
varying vec3 vWhere;
varying vec4 vClamp;
#endif
${PROJECT}
${POP}
void main() {
  vec3 B = camOf(place(position)), T = camOf(place(aTip));
  vec2 pb = B.xy, pt = T.xy;
  if (!popAt(pb, aSid) || !popAt(pt, aSid)) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vColor = vec4(0.0);
    return;
  }
  B.xy = pb;
  T.xy = pt;
  vec2 d = T.xy - B.xy;
  float len = max(length(d), 1e-4), s = aLeaf.x, side = aLeaf.y, w = aLeaf.z, along;
  vec2 n = vec2(-d.y, d.x) / len, xy;
  if (aKind < 0.5) {
    along = 0.9 * s * (1.0 - s) + s * s;
    xy = B.xy + d * along + n * (2.0 * s * (1.0 - s) * (aLeaf.w * 0.3 * len + side * w));
  } else if (aKind < 1.5) {
    along = 0.6 * s * (1.0 - s) * (1.0 - s) + 2.25 * s * s * (1.0 - s) + s * s * s;
    xy = B.xy + d * along + n * side * 1.2 * w * (3.0 * s * (1.0 - s) * (1.0 - s) + 2.7 * s * s * (1.0 - s));
  } else {
    along = 1.0;
    float a = s * 6.2831853;
    xy = T.xy + vec2(cos(a), sin(a)) * 0.9 * w * side;
  }
  vColor = vec4(aCol * uTint, 1.0);
  gl_Position = clipOf(xy, mix(B.z, T.z, along));
#ifdef CLAMP
  // (where along it from its foot to its tip, as its depth is)
  vWhere = mix(position, aTip, along);
  vClamp = aClamp;
#endif
}`;
const leafMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: LEAF_VS,
  fragmentShader: PLAIN_FS,
  side: THREE.DoubleSide,
});
// (a planter's leaves going into a wall with the sofa: on its side of the wall, as the sofa's own quads, clampMat)
const clampLeafMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: LEAF_VS,
  fragmentShader: PLAIN_FS,
  side: THREE.DoubleSide,
  defines: { CLAMP: 1, LEAF: 1 },
});

// ---------- the geometry, gathered in plain arrays and made into buffers once ----------
function bag() {
  return { pos: [], nrm: [], col: [], shd: [], zz: [], nn: [], ff: [], rr: [], wh: [], idx: [], n: 0 };
}
// (the panes' glass: each vertex with its cell, CELL and PANE as paneOf sets them)
function cellBag() {
  return { ...bag(), cell: [], pn: [] };
}
// (what goes into walls, and its lines: each vertex with the numbers of those walls, CLAMP as the solid's loop sets it)
function clampBag() {
  return { ...bag(), cl: [] };
}
/**
 * The lines' bag: a strip of 4 vertices each (LINE_VS).
 */
function lineBag() {
  return {
    pos: [],
    b: [],
    end: [],
    roles: [],
    zf: [],
    nn: [],
    rr: [],
    nrm: [],
    col: [],
    nb: [],
    nbz: [],
    wh: [],
    idx: [],
    n: 0,
  };
}
// the middle of the solid being made (seen a storey down, what stands in the first floor's part: SOLID_VS's mine), and
// the number of the laptop being made (0: none)
let AT = [0, 0],
  LAP = 0,
  HOP = 0, // (its number among the floor's things, from 1: hopUp, popAt)
  CELL = [0, 0, 0, 0], // (a cell of a pane's glass: its frame along the pane before and after it, its foot, its line)
  PANE = [0, 0, 0, 0], // (and along x (1) or y (0), how far across the line its frame reaches before, after, under it)
  CLAMP = [0, 0, 0, 0]; // (the walls the solid being made goes into: their numbers in its floor's clamp texture, 0 none)
/**
 * @typedef {{ L: any, c: number[], mask?: number, w?: number[], cap?: number, sides?: boolean, topMask?: number }} Line
 * @typedef {{ model?: number, mode?: number, top?: number[], add?: number, z?: number[], n?: number[], face?: number[],
 *   raise?: number[], look?: number, line?: Line, T?: number }} Look
 */
/**
 * A flat polygon (3 or more points, in order round it), all of one face.
 * @param {any} g the bag @param {number[][]} pts @param {number[]} nrm @param {number[]} c rgba 0..1 @param {Look} o
 */
function poly(g, pts, nrm, c, o) {
  const base = g.n;
  pts.forEach((p, k) => {
    g.pos.push(p[0], p[1], p[2]);
    g.nrm.push(nrm[0], nrm[1], nrm[2]);
    g.col.push(c[0], c[1], c[2], c[3]);
    g.shd.push(o.model ?? 0, o.mode || 0, o.top ? o.top[k] : 0, o.add || 0);
    g.zz.push(...(o.z || [0, 0]));
    g.nn.push(...(o.n || [0, 0, 0, 0]));
    g.ff.push(...(o.face || [0, 0]));
    g.rr.push(...(o.raise || [0, 0, 0]));
    g.wh.push(AT[0], AT[1], LAP, (o.look || 0) + 4 * HOP);
    if (g.cell) {
      g.cell.push(CELL[0], CELL[1], CELL[2], CELL[3]);
      g.pn.push(PANE[0], PANE[1], PANE[2], PANE[3]);
    }
    if (g.cl) g.cl.push(CLAMP[0], CLAMP[1], CLAMP[2], CLAMP[3]);
  });
  for (let k = 1; k + 1 < pts.length; k++) g.idx.push(base, base + k, base + k + 1);
  g.n += pts.length;
  if (o.line) outline(o.line, pts, nrm, o);
}
/**
 * A line from a to b (the roles of their corners as poly's), of a face with normal nrm (null: there always) and of the
 * shape o; c rgba 0..1, w its width [CSS pixels, camera pixels], cap 1: stretched by half its width at both ends; nb a
 * wall against it ({ n, z }: LINE_VS's aNb, aNbZ).
 * @param {any} L @param {number[]} a @param {number[]} b @param {number} ra @param {number} rb
 * @param {number[] | null} nrm @param {Look} o @param {number[]} c @param {number[]} w @param {number} cap
 * @param {{ n: number[], z: number[] } | null} nb
 */
function segment(L, a, b, ra, rb, nrm, o, c, w, cap, nb) {
  const base = L.n;
  for (const [t, side] of [
    [0, -1],
    [1, -1],
    [1, 1],
    [0, 1],
  ]) {
    L.pos.push(a[0], a[1], a[2]);
    L.b.push(b[0], b[1], b[2]);
    L.end.push(t, side, cap, w[0]);
    L.roles.push(ra, rb, o.mode || 0, w[1]);
    L.zf.push(...(o.z || [0, 0]), ...(o.face || [0, 0]));
    L.nn.push(...(o.n || [0, 0, 0, 0]));
    L.rr.push(...(o.raise || [0, 0, 0]));
    L.nrm.push(...(nrm || [0, 0, 0]));
    L.col.push(c[0], c[1], c[2], c[3]);
    L.nb.push(...(nb ? nb.n : [0, 0, 0, 0]));
    L.nbz.push(...(nb ? nb.z : [0, -1, 0]));
    L.wh.push(AT[0], AT[1], LAP, 4 * HOP);
    if (L.cl) L.cl.push(CLAMP[0], CLAMP[1], CLAMP[2], CLAMP[3]);
  }
  L.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  L.n += 4;
}
/**
 * A face's outline, as the 2D map strokes it: its edges (mask: bit k the edge from point k; all), a CSS pixel wide.
 * @param {Line} line @param {number[][]} pts @param {number[] | null} nrm @param {Look} o
 */
function outline(line, pts, nrm, o) {
  const N = pts.length,
    mask = line.mask ?? -1;
  for (let k = 0; k < N; k++)
    if (mask & (1 << (k % 31)))
      segment(
        line.L,
        pts[k],
        pts[(k + 1) % N],
        o.top ? o.top[k] : 0,
        o.top ? o.top[(k + 1) % N] : 0,
        nrm,
        o,
        line.c,
        line.w || [1, 0],
        line.cap ?? 1,
        null,
      );
}
const SIDES = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
/**
 * A box (no bottom): its top and the four sides (but those `cut`, where two pieces of one long box meet). With a line:
 * its top's edges (topMask, all) and, `sides`, each side's.
 * @param {any} g @param {number[]} b [x0, y0, x1, y1, z0, z1] @param {number[]} c rgba 0..1, the sides' colour
 * @param {Look & { topC?: number[], cut?: number }} o
 */
function box(g, b, c, o = {}) {
  const [x0, y0, x1, y1, z0, z1] = b,
    corners = [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ];
  // (the roles of a foot's and a top's corners: a pane's parts have their own, SHAPE)
  const [r0, r1] = o.T ? [o.T, o.T + 0.5] : [0, 1];
  const common = {
    mode: o.mode || 0,
    add: o.add || 0,
    z: o.z || [z0, z1],
    n: o.n,
    face: o.face,
    raise: o.raise,
    look: o.look || 0,
  };
  const line = o.line;
  // the top: lit as it is in the 2D map, which does not change with the turn
  poly(
    g,
    corners.map(p => [p[0], p[1], z1]),
    [0, 0, 1],
    o.topC || c,
    {
      ...common,
      model: o.topC ? 2 : (o.model ?? 0),
      top: [r1, r1, r1, r1],
      line: line && (line.topMask ?? 15) ? { ...line, mask: line.topMask ?? 15 } : undefined,
    },
  );
  for (let k = 0; k < 4; k++) {
    if (o.cut && o.cut & (1 << k)) continue;
    const p = corners[k],
      q = corners[(k + 1) % 4];
    poly(
      g,
      [
        [p[0], p[1], z0],
        [q[0], q[1], z0],
        [q[0], q[1], z1],
        [p[0], p[1], z1],
      ],
      [SIDES[k][0], SIDES[k][1], 0],
      c,
      {
        ...common,
        model: o.model ?? 0,
        top: [r0, r0, r1, r1],
        line: line && line.sides ? { ...line, mask: 15 } : undefined,
      },
    );
  }
}
const k255 = (rgb, k = 1, a = 1) => [(rgb[0] * k) / 255, (rgb[1] * k) / 255, (rgb[2] * k) / 255, a];
/** a "#rrggbb" (or any colour) as rgba 0..1 */
const cssOf = (css, k = 1) => {
  const v = rgbaOf(css);
  return k255(v, k, v[3]);
};
/** a colour as rgba 0..1 with its alpha times a */
const lineOf = (css, a = 1) => {
  const v = cssOf(css);
  v[3] *= a;
  return v;
};

// the lines shapes.js strokes: round a wall's top, along glass's edges
const WALL_LINE = "rgba(80,90,110,.35)",
  GLASS_LINE = "rgba(120,190,215,.9)";
/**
 * A wall that stands against this one, as LINE_VS is told of it: kind 1 the line shown while it is lower (linkWalls),
 * 2 while it is not as high (joins).
 * @param {any} t the other wall (null: a wall WALL_H high) @param {number} kind @param {boolean} [other] of another colour
 */
const nbOf = (t, kind, other = false) => {
  const rises = t && t.wall && t.n && !t.tall;
  return {
    n: rises ? [t.n[0], t.n[1], t.n2 ? t.n2[0] : 0, t.n2 ? t.n2[1] : 0] : [0, 0, 0, 0],
    z: [kind, rises ? -1 : !t ? app.WALL_H : t.tall ? app.BACK_H : t.b[5], other ? 1 : 0],
  };
};
/**
 * The line round a wall's top, as shapes.js strokes it: not where two pieces of one wall meet (cut), and along a side
 * with walls against it (linkWalls' adj) in stretches, each there while the wall against it is lower (or of another
 * colour and not higher); a corner's square (joins) not towards a wall as high as it now.
 * @param {any} s @param {number[]} b @param {any} L @param {Look} common @param {number[]} c
 */
function wallTopLines(s, b, L, common, c) {
  const [x0, y0, x1, y1, z0, z1] = b,
    at = (k, u) => (k === 0 ? [u, y0, z1] : k === 1 ? [x1, u, z1] : k === 2 ? [u, y1, z1] : [x0, u, z1]),
    line = (k, p, q, nb) => segment(L, at(k, p), at(k, q), 1, 1, null, common, c, [1, 0], 1, nb);
  for (let k = 0; k < 4; k++) {
    const lo = k % 2 ? y0 : x0,
      hi = k % 2 ? y1 : x1,
      list = s.adj && s.adj[k] && s.adj[k].length ? s.adj[k] : null;
    if (list) {
      // (the stretches sideRuns makes)
      const marks = [lo, hi];
      for (const n of list) {
        if (n.a > lo + 0.02 && n.a < hi - 0.02) marks.push(n.a);
        if (n.b > lo + 0.02 && n.b < hi - 0.02) marks.push(n.b);
      }
      marks.sort((p, q) => p - q);
      for (let i = 0; i + 1 < marks.length; i++) {
        const p = marks[i],
          q = marks[i + 1],
          m = (p + q) / 2;
        if (q - p < 1e-4) continue;
        const n = list.find(n => n.a <= m && m <= n.b && n.s.b[4] <= z0 + 0.01);
        line(k, p, q, n ? nbOf(n.s, 1, n.line) : null);
      }
    } else if (s.joins && !s.adj) {
      const j = s.joins.find(([bit]) => bit === 1 << k);
      line(k, lo, hi, j ? nbOf(j[1] ? { wall: true, n: j[1], b } : null, 2) : null);
    } else if (!(s.cut & (1 << k))) line(k, lo, hi, null);
  }
}
/**
 * A closed room's lid as roof.js draws it: a field of slate inset by the flashing, its standing seams across its
 * shorter side (each a pale line and its dark shade), the field's edge.
 * @param {number[]} b @param {any} B the bags
 */
function roofOn(b, B) {
  const M = app.M,
    [x0, y0, x1, y1, , z] = b,
    rim = Math.min(0.16 * M, (x1 - x0) / 6, (y1 - y0) / 6),
    a = x0 + rim,
    bb = y0 + rim,
    c = x1 - rim,
    d = y1 - rim,
    zf = z + 0.002,
    lw = 0.04 * M * 30,
    o = {};
  const field = [
    [a, bb, zf],
    [c, bb, zf],
    [c, d, zf],
    [a, d, zf],
  ];
  poly(B.opaque, field, [0, 0, 1], cssOf("#6f7989"), { model: 2 });
  const alongX = c - a >= d - bb,
    len = alongX ? c - a : d - bb,
    n = Math.max(2, Math.round(len / (0.62 * M))),
    off = 0.045 * M,
    seam = (w, css) =>
      segment(
        B.lines,
        alongX ? [w, bb, zf] : [a, w, zf],
        alongX ? [w, d, zf] : [c, w, zf],
        0,
        0,
        null,
        o,
        cssOf(css),
        [0, lw],
        0,
        null,
      );
  for (let k = 1; k < n; k++) seam((alongX ? a : bb) + (len * k) / n + off, "rgba(22, 30, 48, .3)");
  for (let k = 1; k < n; k++) seam((alongX ? a : bb) + (len * k) / n, "rgba(255, 255, 255, .34)");
  outline({ L: B.lines, c: cssOf("rgba(22, 30, 48, .35)"), w: [0, lw * 0.8] }, field, null, o);
}

/**
 * A box solid of the floor (shapes.js boxShape): walls rising at the back, cut-away parts folding, a booth's roof
 * fading, glass and its edges, the line round a wall's top, felt's grain, a closed room's roof.
 * @param {any} s @param {any} B the bags
 */
function boxSolid(s, B) {
  const b = s.b.slice();
  let mode = 0;
  if (s.tall) b[5] = app.BACK_H;
  else if (s.wall && s.n) mode |= 1;
  if (s.fold === "roof") mode |= 16;
  else if (s.fold) mode |= 2;
  const glass = !!s.glass,
    alpha = glass ? 0.38 : 1,
    c = cssOf(s.c, 1);
  c[3] = alpha;
  const topC = cssOf(s.c, s.wall ? 0.92 : 1.04);
  topC[3] = alpha;
  // A side with walls against it (linkWalls' adj) is there as shapes.js draws it, from the top of what stands against it
  // up, whatever `cut` says: here the whole side, the part inside the wall against it hidden by depth. (`cut` left it
  // out for good: a wall risen over its neighbour showed a hole in place of its end, the tall stretch of Ada Lovelace's
  // east wall by the flight over the low one, and what stood behind it showed through.)
  let cut = s.cut || 0;
  if (s.adj) for (let k = 0; k < 4; k++) if (s.adj[k] && s.adj[k].length) cut &= ~(1 << k);
  const o = {
    model: 0,
    topC,
    mode,
    cut,
    n: s.n ? [s.n[0], s.n[1], s.n2 ? s.n2[0] : 0, s.n2 ? s.n2[1] : 0] : undefined,
    face: s.facing,
    raise: s.raise ? [s.raise[0], s.raise[1], s.raiseAlways ? 2 : 1] : undefined,
    look: s.grain ? 1 : 0,
  };
  // (glass: each side's edges, and its top's but where two pieces meet; a wall's top: its own line, below)
  if (glass)
    o.line = {
      L: B.clearLines,
      c: lineOf(GLASS_LINE, alpha),
      sides: true,
      topMask: s.wall ? 0 : ~(s.cut || 0) & 15,
    };
  box(glass ? B.clear : s.fold === "roof" ? B.lid : B.opaque, b, c, o);
  if (s.wall)
    wallTopLines(
      s,
      b,
      glass ? B.clearLines : B.lines,
      { mode, z: [b[4], b[5]], n: o.n, raise: o.raise },
      lineOf(WALL_LINE, alpha),
    );
  if (s.roof) roofOn(b, B);
}

/**
 * A pane of glass (glass.js) as shapes.js's paneShape draws it, the same from both sides: the clear glass edged in pale
 * blue, the frosted bands in it (their face to the camera, half see-through), its black rails and posts (the top rail
 * and the posts following the top as the wall it stands in rises), a door's handle on both faces, the lettering on both
 * faces (each laid out to read left to right on the screen from its side).
 * @param {any} s @param {any} B the bags
 */
function paneOf(s, B) {
  const { ax, c, lo, hi } = s,
    M = app.M,
    h = s.t / 2,
    e = 0.005 * M,
    FRAME = cssOf("#1b1b1e"),
    z0 = s.z0 || 0;
  const nrm = ax === 1 ? [0, 1] : [1, 0];
  // (SHAPE's pane: the wall's normal, the top no higher than, the top rail and from how high it is there)
  const n = [s.n ? s.n[0] : 0, s.n ? s.n[1] : 0, s.n ? s.zMax || 1e6 : s.z1, s.topRail || 0],
    face = [s.topFrom || 0, 0];
  const at = (u, w, z) => (ax === 1 ? [u, c + w, z] : [c + w, u, z]);
  const slab = (g, T, u0, u1, z0, z1, w0, w1, col, o = {}) => {
    if (u1 <= u0 + 1e-6) return;
    const a = at(u0, w0, z0),
      b = at(u1, w1, z1);
    box(g, [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), z0, z1], col, {
      model: 0,
      topC: [col[0] * 1.04, col[1] * 1.04, col[2] * 1.04, col[3]],
      mode: 64,
      n,
      face,
      z: [z0, z1],
      T,
      ...o,
    });
  };
  for (const side of [-1, 1])
    for (const d of s.handles) {
      const a = side * (h + 0.012 * M),
        b = side * (h + 0.05 * M);
      slab(B.opaque, 1, d.u - 0.0125 * M, d.u + 0.0125 * M, d.z0, d.z1, Math.min(a, b), Math.max(a, b), FRAME);
    }
  // The glass in cells, between the frame's members: along the pane between its end posts and posts, up it between its
  // bottom rail, rails and its top (the top rail's foot, as the posts). shapes.js draws the glass whole and the frame
  // over it: here a cell's fragment is not drawn where, through it, the frame would be seen (SOLID_FS's ownFrame), so no
  // post's side nor rail's top in the glass is tinted by it, and what stands behind the pane is, as in the 2D map. The
  // bands in it, cut as the cells are, the same way (their face to the camera only, as light from either side: 0.97).
  const glass = cssOf(s.tint),
    g0 = lo + (s.ends || 0),
    g1 = hi - (s.ends || 0),
    zb = z0 + s.bottom;
  glass[3] = s.alpha;
  // (its pale blue edges as before: the glass between its end posts, whole)
  slab(bag(), 2, g0, g1, z0, 1e6, -h, h, glass, {
    line: { L: B.clearLines, c: lineOf(GLASS_LINE, s.alpha), sides: true, topMask: 15 },
  });
  // (its frame along it: the end posts and the posts, [from, to, how far across its line]. Not the black posts of the
  // glass, shapes.js's glassEnds: those the 2D map sorts as any wall, the glass's end over one or one seen through it)
  const W = h + e,
    along = [];
  if (s.ends) along.push([lo, lo + s.ends, W], [hi - s.ends, hi, W]);
  for (const [a, b] of s.posts) along.push([a, b, W]);
  along.sort((p, q) => p[0] - q[0]);
  const uCells = []; // [from, to]
  let u = lo;
  for (const [a, b] of along) {
    if (a >= hi) break;
    if (a > u + 1e-6) uCells.push([u, a]);
    if (b > u) u = b;
  }
  if (hi > u + 1e-6) uCells.push([u, hi]);
  // (the frame just before a cell and just after it: where it is, how far across)
  const before = u0 => {
      let m = null;
      for (const p of along) if (p[1] <= u0 + 1e-6 && p[1] >= u0 - 0.06 && (!m || p[1] > m[1])) m = p;
      return m ? [m[1], m[2]] : [0, 0];
    },
    after = u1 => {
      let m = null;
      for (const p of along) if (p[0] >= u1 - 1e-6 && p[0] <= u1 + 0.06 && (!m || p[0] < m[0])) m = p;
      return m ? [m[0], m[2]] : [0, 0];
    };
  const zCells = []; // [foot, top, a rail under it, its role: 1 its top no higher than the pane's, 2 up to the top]
  let zc = s.bottom ? zb : z0,
    railed = !!s.bottom;
  for (const [a, b] of s.rails.slice().sort((p, q) => p[0] - q[0])) {
    if (a > zc + 1e-6) zCells.push([zc, a, railed, 1]);
    zc = Math.max(zc, b);
    railed = true;
  }
  zCells.push([zc, 1e6, railed, 2]);
  for (const [ua, ub] of uCells) {
    const [pa, wa] = before(ua),
      [pb, wb] = after(ub);
    for (const [za, zt, under, T] of zCells) {
      CELL = [pa, pb, za, c];
      PANE = [ax === 1 ? 1 : 0, wa, wb, under ? W : 0];
      slab(B.panes, T, ua, ub, za, zt, -h, h, glass);
      for (const b of s.bands) {
        const u0 = Math.max(ua, b.u0 === null ? lo : b.u0),
          u1 = Math.min(ub, b.u1 === null ? hi : b.u1),
          bz0 = Math.max(za, b.z0),
          bz1 = Math.min(zt, b.z1),
          col = k255(b.c, 0.97, b.a || 0.76);
        if (u1 <= u0 + 1e-6 || bz1 <= bz0 + 1e-6) continue;
        for (const side of [-1, 1]) {
          const w = side * h,
            p = [at(u0, w, bz0), at(u1, w, bz0), at(u1, w, bz1), at(u0, w, bz1)];
          poly(B.panes, p, [nrm[0] * side, nrm[1] * side, 0], col, {
            model: 2,
            mode: 64,
            n,
            face,
            z: [bz0, bz1],
            top: [1, 1, 1.5, 1.5],
            look: b.grain ? 1 : 0,
          });
        }
      }
    }
  }
  CELL = [0, 0, 0, 0];
  PANE = [0, 0, 0, 0];
  // the frame: the bottom rail, the rails across, the top rail, the posts, the ends
  const fw0 = -(h + e),
    fw1 = h + e;
  if (s.bottom) slab(B.opaque, 1, lo, hi, z0, zb, fw0, fw1, FRAME);
  for (const [a, b] of s.rails) slab(B.opaque, 1, lo, hi, a, b, fw0, fw1, FRAME);
  if (s.topRail) slab(B.opaque, 3, lo, hi, 0, 1, fw0 - s.topW, fw1 + s.topW, FRAME);
  for (const [a, b, col] of s.posts) slab(B.opaque, 2, a, b, zb, 1, fw0, fw1, col ? k255(col) : FRAME);
  if (s.ends) {
    slab(B.opaque, 2, lo, lo + s.ends, zb, 1, fw0, fw1, FRAME);
    slab(B.opaque, 2, hi - s.ends, hi, zb, 1, fw0, fw1, FRAME);
  }
  // the lettering, on both faces: on each the way along the line that goes right on the screen while it is seen
  for (const side of [-1, 1]) {
    const ltr = ax === 1 ? side : -side,
      wt = side * (h + e + 0.002 * M),
      fn = [nrm[0] * side, nrm[1] * side, 0];
    for (const t of s.texts) {
      const cols = [...t.text].length * 6 - 1,
        len = cols * t.q,
        left = t.align === "left" ? (ltr > 0 ? t.u0 : t.u1) : (t.u0 + t.u1) / 2 - (ltr * len) / 2,
        col = typeof t.c === "string" ? cssOf(t.c) : k255(t.c || [246, 248, 248]),
        o = { model: 2, mode: 64, n, face, z: [0, t.top], top: [4, 4, 4, 4] };
      const xAt = k => left + ltr * k * t.q,
        cell = (k0, k1, za, zb) => {
          const ua = Math.min(xAt(k0), xAt(k1)),
            ub = Math.max(xAt(k0), xAt(k1));
          poly(B.opaque, [at(ua, wt, za), at(ub, wt, za), at(ub, wt, zb), at(ua, wt, zb)], fn, col, o);
        };
      [...t.text].forEach((ch, i) =>
        (FONT[ch] || FONT[" "]).forEach((row, r) =>
          [...row].forEach((v, k) => {
            if (v === "1") cell(i * 6 + k, i * 6 + k + 1, t.top - (r + 1) * t.qz, t.top - r * t.qz);
          }),
        ),
      );
      for (const [k, z, sz] of t.dots) {
        const d = sz / t.q / 2;
        cell(k - d, k + d, z - sz / 2, z + sz / 2);
      }
    }
  }
}

// What decal.js hangs on a wall (the windows, the posters, the bricks, the shelves: a few hundred thin boxes each), read
// back out of its own drawing, so it is made of the same boxes in the same colours. Its build() is given a projection
// that numbers the points asked of it (a point's number for its x on the "screen", the square of it for y: never one
// map of the wall's plane, so decal.js draws face by face) and a canvas that keeps the outlines it fills; the camera
// is turned so the decal's front is lit at a hair over 1: the colours come out as they are. A face into the room
// alone is a flat thing; one followed by a top is a thick one (decal.js paints its front, its top, its end), made a
// box. null where the drawing is not of that kind (then it is not drawn).
const DECAL_LIT = ((1.0001 - 0.55) / 0.55) * (Math.hypot(0.45, -0.55, 1) / 0.45);
class Outlines {
  constructor() {
    this.polys = [];
    this.cur = null;
  }
  moveTo(x) {
    this.cur = [x];
    this.polys.push(this.cur);
  }
  lineTo(x) {
    if (this.cur) this.cur.push(x);
  }
  closePath() {}
}
function decalPieces(s) {
  const n = s.onWall,
    fx = -n[0],
    fy = -n[1],
    pts = [];
  const px = (x, y, z = 0) => {
    pts.push([x, y, z]);
    const i = pts.length - 1;
    return [i, i * i + 0.5];
  };
  const filled = [];
  let cur = null,
    bad = false;
  const g = {
    fillStyle: "",
    beginPath() {
      cur = new Outlines();
    },
    moveTo(x) {
      cur.moveTo(x);
    },
    lineTo(x) {
      cur.lineTo(x);
    },
    closePath() {},
    fill(p) {
      const o = p || cur;
      if (!(o instanceof Outlines) || typeof g.fillStyle !== "string") bad = true;
      else for (const q of o.polys) filled.push({ ids: q, c: g.fillStyle });
    },
    save() {},
    restore() {},
    transform() {
      bad = true;
    },
    setTransform() {},
  };
  const keep = globalThis.Path2D;
  try {
    globalThis.Path2D = /** @type {any} */ (Outlines);
    const V = {
      px,
      depth: () => 0,
      VC: fx ? DECAL_LIT / fx : 0,
      VS: fx ? 0 : -DECAL_LIT / fy,
      PX: 30,
      ZPX: 24,
    };
    const sh = s.build(V);
    for (const part of sh.parts || []) part.draw(g);
  } catch {
    bad = true;
  } finally {
    globalThis.Path2D = keep;
  }
  if (bad) return null;
  const out = [];
  for (const { ids, c } of filled) {
    if (ids.length < 3) continue;
    const P = ids.map(i => pts[i]);
    if (P.some(p => !p)) return null;
    // the face's normal (Newell's), to tell the front, the top and the end apart
    let nx = 0,
      ny = 0,
      nz = 0;
    for (let k = 0; k < P.length; k++) {
      const a = P[k],
        b = P[(k + 1) % P.length];
      nx += (a[1] - b[1]) * (a[2] + b[2]);
      ny += (a[2] - b[2]) * (a[0] + b[0]);
      nz += (a[0] - b[0]) * (a[1] + b[1]);
    }
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;
    const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c);
    if (Math.abs(nz) > 0.9) {
      // a top: of the thick thing whose front was the face before it
      const last = out[out.length - 1];
      if (last && !last.top) last.top = P;
      continue;
    }
    if (Math.abs(nx * fx + ny * fy) > 0.9 && m) out.push({ P, rgb: [+m[1], +m[2], +m[3]], top: null });
    // (an end: the box made of the front and the top has both)
  }
  return out;
}

// ---------- the hall sofa (sofa.js): its own quads and leaves ----------
// (its materials, as sofa.js has them)
const VELVET = [221, 145, 38];
const SOFA = {
  plinth: [70, 44, 14],
  front: VELVET,
  seat: VELVET,
  back: VELVET,
  top: VELVET,
  lip: [28, 30, 33],
  soil: [46, 36, 30],
  seam: [120, 72, 14],
};
const NO_SHEEN = new Set(["lip", "soil", "plinth"]);
// the leaves' colours along them, as sofa.js's gradients (the camera standing)
const LEAF_STOPS = {
  spiky: l => [
    [0, l.tone < 0.5 ? "#3f5a52" : "#4d665c"],
    [0.5, l.tone < 0.5 ? "#7f9a92" : "#8aa39a"],
    [1, l.tone < 0.4 ? "#bccbc6" : "#a9bdb5"],
  ],
  dusty: l => [
    [0, "#5f716b"],
    [0.55, l.tone < 0.5 ? "#8fa19b" : "#9aaba5"],
    [1, "#bcc8c4"],
  ],
};
const along = (kind, s) =>
  kind === "spiky" ? 0.9 * s * (1 - s) + s * s : 0.6 * s * (1 - s) * (1 - s) + 2.25 * s * s * (1 - s) + s * s * s;
function stopAt(stops, t) {
  let k = 0;
  while (k + 2 < stops.length && t > stops[k + 1][0]) k++;
  const [t0, c0] = stops[k],
    [t1, c1] = stops[k + 1],
    a = rgbaOf(c0),
    b = rgbaOf(c1),
    f = Math.max(0, Math.min(1, (t - t0) / (t1 - t0)));
  return [0, 1, 2].map(i => (a[i] + (b[i] - a[i]) * f) / 255);
}
function leafBag() {
  return { base: [], tip: [], leaf: [], kind: [], col: [], sid: [], cl: [], idx: [], n: 0 };
}
const LEAF_N = 6;
function leaf(L, kind, base, tip, l, M) {
  const w = l.wid * M * 30 * 0.9, // (camera pixels at zoom 1: sofa.js's l.wid * M * PX * 0.9)
    no = kind === "spiky" ? 0 : kind === "dusty" ? 1 : 2,
    first = L.n;
  const push = (s, side, c) => {
    L.base.push(base[0], base[1], base[2]);
    L.tip.push(tip[0], tip[1], tip[2]);
    L.leaf.push(s, side, w, kind === "spiky" ? l.bend : 0);
    L.kind.push(no);
    L.col.push(c[0], c[1], c[2]);
    L.sid.push(HOP);
    L.cl.push(CLAMP[0], CLAMP[1], CLAMP[2], CLAMP[3]);
    L.n++;
  };
  if (no === 2) {
    const c = rgbaOf(l.tone < 0.33 ? "#3f5730" : l.tone < 0.66 ? "#557040" : "#6b8a4c").map(v => v / 255);
    push(0, 0, c);
    for (let k = 0; k < 8; k++) push(k / 8, 1, c);
    for (let k = 0; k < 8; k++) L.idx.push(first, first + 1 + k, first + 1 + ((k + 1) % 8));
    return;
  }
  const stops = LEAF_STOPS[kind](l);
  for (let i = 0; i <= LEAF_N; i++) {
    const s = i / LEAF_N,
      c = stopAt(stops, along(kind, s));
    push(s, -1, c);
    push(s, 1, c);
    if (i < LEAF_N) {
      const a = first + 2 * i;
      L.idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
}
function sofaPiece(s, opaque, leaves) {
  if (!s.geo)
    try {
      app.solidShape(s); // (sofa.js works its geometry out once, on the piece: s.geo)
    } catch {
      return false;
    }
  const G = s.geo;
  if (!G) return false;
  for (const Q of G.quads) {
    const P = Q.ids.map(i => [G.P[i * 3], G.P[i * 3 + 1], G.P[i * 3 + 2]]);
    poly(opaque, P, Q.n, k255(SOFA[Q.mat] || VELVET), { model: 4, add: NO_SHEEN.has(Q.mat) ? -1 : Q.puff });
  }
  for (const pl of G.plants) for (const { l, tip } of pl.leaves) leaf(leaves, pl.kind, pl.base, tip, l, s.M);
  return true;
}

// ---------- a bean bag (proxima.js beanBag): its quads read back out of its own drawing ----------
// Its build() is asked at eight turns (each quad turned to the camera at one of them at least) with a projection that
// numbers the points (its surface's grid first, row by row of 56 round it, then its shadow's four corners, then its
// knot); a quad's grid place gives its row (the shade at the floor, the folds at the top) and its colour is its
// print's, the light taken out (proxima.js's own light, in steps of a twelfth).
const BAG_NA = 56;
function bagPieces(s) {
  const quads = new Map();
  let knot = null,
    shadow = null;
  for (let a = 0; a < 8; a++) {
    const ang = (a * Math.PI) / 4,
      VC = Math.cos(ang),
      VS = Math.sin(ang),
      pts = [],
      filled = [];
    const px = (x, y, z = 0) => {
      pts.push([x, y, z]);
      const i = pts.length - 1;
      return [i, i * i + 0.5];
    };
    let cur = null;
    const g = {
      fillStyle: "",
      strokeStyle: "",
      lineWidth: 1,
      beginPath() {
        cur = new Outlines();
      },
      moveTo(x) {
        cur.moveTo(x);
      },
      lineTo(x) {
        cur.lineTo(x);
      },
      closePath() {},
      ellipse() {},
      stroke() {},
      fill(p) {
        const o = p || cur;
        if (o instanceof Outlines && typeof g.fillStyle === "string")
          for (const q of o.polys) filled.push({ ids: q, c: g.fillStyle });
      },
    };
    const keep = globalThis.Path2D;
    try {
      globalThis.Path2D = /** @type {any} */ (Outlines);
      const sh = s.build({ px, depth: () => 0, VC, VS, PX: 30, ZPX: 24 });
      for (const part of sh.parts || []) part.draw(g);
    } catch {
      return null;
    } finally {
      globalThis.Path2D = keep;
    }
    const NT = Math.round((pts.length - 5) / BAG_NA) - 1;
    if (NT < 2 || (NT + 1) * BAG_NA + 5 !== pts.length) return null;
    knot = pts[pts.length - 1];
    shadow = pts.slice(pts.length - 5, pts.length - 1);
    const LN = Math.hypot(0.45, -0.55, 1);
    for (const { ids, c } of filled) {
      if (ids.length !== 4 || ids[0] >= (NT + 1) * BAG_NA || quads.has(ids[0])) continue;
      const m = /rgb\((\d+),(\d+),(\d+)\)/.exec(c);
      if (!m) continue;
      const [A, B, C, D] = ids.map(i => pts[i]),
        j = Math.floor(ids[0] / BAG_NA),
        k = ids[0] % BAG_NA;
      const e1 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]],
        e2 = [D[0] - B[0], D[1] - B[1], D[2] - B[2]];
      let nx = e1[1] * e2[2] - e1[2] * e2[1],
        ny = e1[2] * e2[0] - e1[0] * e2[2],
        nz = e1[0] * e2[1] - e1[1] * e2[0];
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl;
      ny /= nl;
      nz /= nl;
      const nu = nx * VC - ny * VS,
        nv = nx * VS + ny * VC,
        tt = j / NT;
      let f = j < 2 ? 0.82 : 1;
      if (tt > 0.7) f *= 1 - ((0.18 * (tt - 0.7)) / 0.3) * Math.abs(Math.sin((k * Math.PI * 7) / BAG_NA));
      const k0 = Math.round((0.58 + 0.5 * Math.max(0, (nu * 0.45 + nv * -0.55 + nz) / LN)) * f * 12) / 12;
      if (!(k0 > 0)) continue;
      const rgb = [+m[1], +m[2], +m[3]].map(v => Math.min(255, Math.round((v + 0.5) / k0)));
      quads.set(ids[0], { P: [A, B, C, D], n: [nx, ny, nz], rgb, f });
    }
  }
  return { quads: [...quads.values()], knot, shadow };
}

/**
 * A floor made into meshes: { group, counts, vertices }.
 * @param {any} world  floor.js's floor
 */
/**
 * A solid's middle on the floor, as building.js reads it off its shape's footprint.
 * @param {any} s
 */
function middleOf(s) {
  const fp = s.fp;
  if (fp) return [(fp[0] + fp[1]) / 2, (fp[2] + fp[3]) / 2];
  const b = s.b || (s.top && s.top.b);
  if (b) return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
  if (s.kind === "pane") return s.ax === 1 ? [(s.lo + s.hi) / 2, s.c] : [s.c, (s.lo + s.hi) / 2];
  if (s.at) return [s.at[0], s.at[1]];
  // (no place of its own, as the hall sofa's pieces: its shape's footprint, which building.js reads)
  try {
    const sh = app.solidShape(s);
    if (sh && sh.fp) return [(sh.fp[0] + sh.fp[1]) / 2, (sh.fp[2] + sh.fp[3]) / 2];
  } catch {
    // (no shape at this turn: as before, nowhere)
  }
  return [0, 0];
}
// ---------- what goes into walls, kept on the 2D map's side of them (CLAMP_FS) ----------
// A thing whose boxes go into a wall's box (or into what decal.js and stairs.js hang on a wall), with the four it goes
// furthest into; each such pair is told the side the 2D map puts the thing on (order.js's rel of the two as shapes.js
// makes them), afresh as the camera turns (clampsOf).
const CLAMP_KINDS = new Set(["box", "table", "mesh", "cyl", "ball", "sofa", "custom"]);
const thinOf = (/** @type {number} */ lo, /** @type {number} */ hi) =>
  hi - lo < 0.3 ? [(lo + hi) / 2 - 0.01, (lo + hi) / 2 + 0.01] : [lo, hi];
/**
 * A solid as order.js's rel takes it: shapes.js's box on the floor and heights (fp), fpE and building plane; a wall's
 * height set by clampsOf. Null: one the map has no box for.
 * @param {any} s
 */
export function orderShapeOf(s) {
  if (s.kind === "box") {
    const [x0, y0, x1, y1, z0, z1] = s.b,
      [fx0, fx1] = thinOf(x0, x1),
      [fy0, fy1] = thinOf(y0, y1),
      w = x1 - x0,
      dd = y1 - y0;
    const plane = !(s.wall || s.glass)
      ? null
      : w < 0.3 && dd > 2 * w
        ? { ax: 0, c: (x0 + x1) / 2, lo: y0, hi: y1 }
        : dd < 0.3 && w > 2 * dd
          ? { ax: 1, c: (y0 + y1) / 2, lo: x0, hi: x1 }
          : null;
    return { fp: fpOf(fx0, fy0, fx1, fy1, z0, s.tall ? app.BACK_H : z1), fpE: s.wall ? 0.12 : 0, plane, src: s, d: 0 };
  }
  if (s.kind === "table") {
    const t = s.top.b;
    return { fp: fpOf(t[0], t[1], t[2], t[3], s.legs && s.legs.length ? 0 : t[4], t[5] + 0.6 * app.M), src: s, d: 0 };
  }
  let f = s.fp;
  if (!f && (s.kind === "cyl" || s.kind === "ball" || s.kind === "sofa" || s.kind === "custom")) {
    try {
      f = app.solidShape(s).fp;
    } catch {
      f = null;
    }
  }
  if (!f) return null;
  const n = s.onWall;
  let plane = null;
  if (n && s.kind === "custom") {
    // (decal.js: the wall's face)
    const face = n[0] > 0 ? f[1] : n[0] < 0 ? f[0] : n[1] > 0 ? f[3] : f[2];
    plane = n[0] ? { ax: 0, c: face, lo: f[2], hi: f[3] } : { ax: 1, c: face, lo: f[0], hi: f[1] };
  } else if (n)
    plane = n[0]
      ? { ax: 0, c: (f[0] + f[1]) / 2, lo: f[2], hi: f[3] }
      : { ax: 1, c: (f[2] + f[3]) / 2, lo: f[0], hi: f[1] };
  return { fp: f.slice(), fpE: s.fpE || 0, plane, src: s, d: 0 };
}
/** @param {any} s its geometry's boxes [x0, y0, x1, y1, z0, z1] */
export function boxesOf(s) {
  if (s.kind === "box") return [s.b];
  if (s.kind === "table") return [s.top.b, ...(s.legs || []).map(l => l.b), ...(s.divs || []).map(d => d.b)];
  if (s.kind === "mesh" && s.boxes) return s.boxes.filter(it => !it.rider).map(it => it.b);
  const f = s.fp;
  return f ? [[f[0], f[2], f[1], f[3], f[4], f[5]]] : [];
}
/** @param {any} t a wall, or what hangs on one (as boxShape, decal.js and stairs.js show them) */
const wallLike = t =>
  (t.kind === "box" && t.wall && !t.glass && t.fold !== "roof") ||
  (t.onWall && t.fp && (t.kind === "mesh" || (t.kind === "custom" && t.bakeable)));
/**
 * A floor's things that go into walls: their walls' numbers (ids, by solid), the pairs (the thing's and the wall's
 * shapes as rel takes them, the wall's box) and the texture clampsOf keeps them in (a column a pair, from 1: the
 * wall's box on the floor, then its foot, its top now, the side).
 * @param {any} world
 */
function clampsFor(world) {
  const CELLW = 2,
    grid = new Map(),
    key = (/** @type {number} */ i, /** @type {number} */ j) => i * 65536 + j;
  for (const t of world.solids) {
    if (!wallLike(t)) continue;
    const f = t.fp,
      b = t.kind === "box" ? t.b : [f[0], f[2], f[1], f[3], f[4], f[5]],
      o = { t, b, top: t.kind === "box" && (t.tall || t.n) ? Math.max(b[5], app.BACK_H) : b[5], sh: null };
    for (let i = Math.floor(b[0] / CELLW); i <= Math.floor(b[2] / CELLW); i++)
      for (let j = Math.floor(b[1] / CELLW); j <= Math.floor(b[3] / CELLW); j++) {
        const k = key(i, j);
        let a = grid.get(k);
        if (!a) grid.set(k, (a = []));
        a.push(o);
      }
  }
  const ids = new Map(),
    pairs = [];
  for (const s of world.solids) {
    if (!CLAMP_KINDS.has(s.kind) || (s.kind === "box" && (s.wall || s.glass))) continue;
    if (s.kind === "custom" && !(s.onWall && s.bakeable) && !s.seatPiece) continue; // (drawn by hand: drawn.js)
    const pen = new Map();
    for (const b of boxesOf(s))
      for (let i = Math.floor(b[0] / CELLW); i <= Math.floor(b[2] / CELLW); i++)
        for (let j = Math.floor(b[1] / CELLW); j <= Math.floor(b[3] / CELLW); j++)
          for (const o of grid.get(key(i, j)) || []) {
            if (o.t === s || (s.onWall && o.t.onWall)) continue;
            const c = o.b,
              ox = Math.min(b[2], c[2]) - Math.max(b[0], c[0]),
              oy = Math.min(b[3], c[3]) - Math.max(b[1], c[1]),
              oz = Math.min(b[5], o.top) - Math.max(b[4], c[4]);
            if (ox > 0.004 && oy > 0.004 && oz > 0.004) pen.set(o, Math.max(pen.get(o) || 0, Math.min(ox, oy)));
          }
    if (!pen.size) continue;
    const a = orderShapeOf(s);
    if (!a) continue;
    const mine = [0, 0, 0, 0];
    [...pen]
      .sort((p, q) => q[1] - p[1])
      .slice(0, 4)
      .forEach(([o], k) => {
        if (!o.sh) o.sh = orderShapeOf(o.t);
        if (!o.sh) return;
        pairs.push({ a, o });
        mine[k] = pairs.length;
      });
    ids.set(s, mine);
  }
  // The things drawn by hand (drawn.js, plants.js's leaves and the like) stand in depth as a sheet facing the camera
  // through their footprint's nearest corner: beside a wall, the sheet reaches in front of it (or behind it) where the
  // picture is wider than the footprint, leaves over a wall's top the 2D map puts in front of the plant. The walls
  // within a tile of the footprint, the four nearest (clampsOf's side for each as for the rest; drawnClampOf).
  const NEAR = 1;
  for (const s of world.solids) {
    const things =
      s.kind === "custom" && !s.onWall && !s.seatPiece
        ? [s]
        : s.kind === "mesh" && s.boxes
          ? s.boxes.filter((/** @type {any} */ it) => it.rider && it.rider.fp).map((/** @type {any} */ it) => it.rider)
          : [];
    for (const r of things) {
      const f = r.fp;
      if (!f) continue;
      const by = new Map();
      for (let i = Math.floor((f[0] - NEAR) / CELLW); i <= Math.floor((f[1] + NEAR) / CELLW); i++)
        for (let j = Math.floor((f[2] - NEAR) / CELLW); j <= Math.floor((f[3] + NEAR) / CELLW); j++)
          for (const o of grid.get(key(i, j)) || []) {
            if (by.has(o)) continue;
            const c = o.b,
              gx = Math.max(0, c[0] - f[1], f[0] - c[2]),
              gy = Math.max(0, c[1] - f[3], f[2] - c[3]),
              g = Math.hypot(gx, gy);
            if (g <= NEAR) by.set(o, g);
          }
      if (!by.size) continue;
      const a = orderShapeOf(r);
      if (!a) continue;
      const mine = [0, 0, 0, 0];
      [...by]
        .sort((p, q) => p[1] - q[1])
        .slice(0, 4)
        .forEach(([o], k) => {
          if (!o.sh) o.sh = orderShapeOf(o.t);
          if (!o.sh) return;
          pairs.push({ a, o });
          mine[k] = pairs.length;
        });
      ids.set(r, mine);
    }
  }
  const W = pairs.length + 1,
    data = new Float32Array(W * 2 * 4);
  pairs.forEach(({ o }, k) => data.set([o.b[0], o.b[1], o.b[2], o.b[3]], (k + 1) * 4));
  // (THREE.FloatType's value: the trimmed build does not export it)
  const tex = new THREE.DataTexture(data, W, 2, THREE.RGBAFormat, 1015);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return { ids, pairs, data, tex, size: [W, 2], at: "" };
}
// (shapes.js's wallTop and frontness, for the camera's turn now)
const riseNow = (/** @type {number[]} */ n) => {
  const back = -(n[0] * P.VC - n[1] * P.VS + (n[0] * P.VS + n[1] * P.VC)),
    k = Math.max(0, Math.min(1, back / 0.7));
  return app.WALL_H + (app.BACK_H - app.WALL_H) * k * k * (3 - 2 * k);
};
const frontNow = (/** @type {number[]} */ f) => {
  const k = Math.max(0, Math.min(1, (f[0] * P.VC - f[1] * P.VS + (f[0] * P.VS + f[1] * P.VC) + 0.3) / 0.6));
  return k * k * (3 - 2 * k);
};
/**
 * A wall of a pair as it stands now (shapes.js's boxTop; what hangs on a wall, while the wall stands up to its top):
 * [there, its top].
 * @param {any} t
 */
function standsNow(t) {
  if (t.kind !== "box") return [riseNow(t.onWall) >= t.fp[5] - 0.01, t.fp[5]];
  let z1 = t.tall ? app.BACK_H : t.n ? (t.n2 ? Math.max(riseNow(t.n), riseNow(t.n2)) : riseNow(t.n)) : t.b[5];
  const FOLD_TO = 1.2 * app.M;
  if (t.fold && z1 > FOLD_TO) z1 = FOLD_TO + (z1 - FOLD_TO) * frontNow(t.facing);
  return [z1 > t.b[4] + 0.01, z1];
}
/**
 * A wall, or what hangs on one (its box on the floor and heights fp, as orderShapeOf's), as it stands now, for
 * people.js: [there, its top].
 * @param {any} t @param {number[]} fp
 */
export const standsNowOf = (t, fp) => (t.kind === "box" ? standsNow(t) : [riseNow(t.onWall) >= fp[5] - 0.01, fp[5]]);
/**
 * The things of a floor that go into walls, on the side of each the 2D map puts them for the camera's turn now, into
 * its clamp texture, and that texture for the floor shown, (lower) its first floor's part or (2) the other floor.
 * @param {any} built buildFloorMeshes's @param {boolean | number} lower
 */
export function clampsOf(built, lower) {
  const C = built.clamp,
    u = lower === 2 ? OTHER : lower ? LOWER : U;
  u.uClamp.value = C.tex;
  u.uClampSize.value.set(C.size[0], C.size[1]);
  const at = `${P.VC},${P.VS}`;
  if (C.at === at || !C.pairs.length) return;
  C.at = at;
  const row = C.size[0] * 4;
  C.pairs.forEach(({ a, o }, k) => {
    const [there, top] = standsNow(o.t),
      i = row + (k + 1) * 4;
    o.sh.fp[5] = top;
    C.data[i] = o.b[4];
    C.data[i + 1] = top;
    // (rel's guesses, the two cutting into each other, the 2D map's sort keeps only where nothing sure stands against
    // them, often not: a guess is followed where it puts the thing behind, which hides only what is in the wall; put
    // in front by a guess, a lining's end in a trim beside it came through the wall beyond the trim)
    const r = rel(a, o.sh);
    C.data[i + 2] = !there ? 0 : r === 2 ? 1 : r < 0 ? -1 : 0;
    C.data[i + 3] = o.t.kind === "box" ? 0 : 1;
  });
  C.tex.needsUpdate = true;
}
// (each floor's clampsFor, by its world)
const CLAMPS = new WeakMap();
/**
 * The walls near a thing drawn by hand (drawn.js), their numbers in its floor's clamp texture, or null.
 * @param {any} world @param {any} thing the solid, or a piece's rider
 */
export function drawnClampOf(world, thing) {
  const C = CLAMPS.get(world);
  return (C && C.ids.get(thing)) || null;
}

export function buildFloorMeshes(world) {
  const opaque0 = bag(),
    clear = bag(),
    lid = bag(), // (the booths' roofs, fading as they turn away)
    lines0 = lineBag(),
    clearLines = lineBag(), // (along glass: over it)
    panes = cellBag(), // (the panes' glass, in cells: paneOf)
    // (what goes into walls, and its lines: clampsFor)
    clamped = clampBag(),
    clampedLines = { ...lineBag(), cl: [] },
    clamp = clampsFor(world),
    B = { opaque: opaque0, clear, lid, lines: lines0, clearLines, panes },
    under = bag(), // (what lies on the floor, drawn by hand: a bean bag's shadow)
    leaves = leafBag(),
    clampedLeaves = leafBag(),
    floor = { pos: [], idx: [], n: 0 };
  let opaque = opaque0;
  /** @type {typeof lines0} */ let lines; // (each solid's, standIn's: of the floor, or of what goes into walls)
  CLAMPS.set(world, clamp);
  const counts = {};
  const M = app.M;
  // the laptops, numbered from 1 (their places in the laptops' texture: lapsOf)
  const lapList = [],
    lapId = l => l.glId || (lapList.push(l), (l.glId = lapList.length));
  // the solids, numbered from 1, each by its middle: lifted in the wave of a lesson beginning (not the walls nor the
  // panes, as building.js: hopsOf), growing into their places in the first moments (popsOf)
  const hopList = [];
  const standIn = (kind, s) => {
    let fp;
    try {
      const sh = app.solidShape(s);
      fp = sh && sh.fp;
    } catch {
      return;
    }
    if (!fp || !(fp[1] > fp[0]) || !(fp[3] > fp[2])) return;
    const top = Math.max(fp[5], fp[4] + 0.05 * M);
    box(opaque, [fp[0], fp[2], fp[1], fp[3], fp[4], top], k255(STAND_IN[kind] || [150, 150, 150]), { model: 1 });
  };
  for (const s of world.solids) {
    counts[s.kind] = (counts[s.kind] || 0) + 1;
    const into = clamp.ids.get(s);
    CLAMP = into || [0, 0, 0, 0];
    opaque = B.opaque = into ? clamped : opaque0;
    lines = B.lines = into ? clampedLines : lines0;
    AT = middleOf(s);
    hopList.push({ s, at: AT, hop: !(s.wall || s.kind === "pane") });
    HOP = hopList.length;
    if (s.kind === "box") boxSolid(s, B);
    else if (s.kind === "table") {
      for (const l of s.legs || []) boxSolid(l, B);
      boxSolid(s.top, B);
      for (const d of s.divs || []) boxSolid(d, B);
      for (const { l } of s.laps || []) {
        LAP = lapId(l);
        for (const p of l.parts) {
          if (p.facing) {
            // (a laptop's screen: only while it looks at the camera, else the lid hides it)
            const c = cssOf(p.c);
            box(opaque, p.b, c, { model: 0, topC: cssOf(p.c, 1.04), mode: 8, face: p.facing });
          } else boxSolid(p, B);
        }
        LAP = 0;
      }
    } else if (s.kind === "mesh" && s.boxes) {
      // (one hung on a wall that rises and sinks: there while the wall stands up to its top, shapes.js)
      const onWall = /** @type {Look} */ (
        s.onWall && s.fp ? { mode: 32, n: [s.onWall[0], s.onWall[1], 0, 0], z: [0, s.fp[5]] } : {}
      );
      for (const it of s.boxes) {
        if (it.rider) continue; // (a plant drawn in code among the boxes: drawn.js)
        LAP = it.lap ? lapId(it.lap) : 0;
        const c = k255(it.rgb || [150, 150, 150]);
        box(opaque, it.b, c, {
          model: 1,
          topC: k255(it.rgb || [150, 150, 150], 0.9785),
          add: (it.add || 0) / 255,
          look: it.grain ? 1 : 0,
          line: it.edge ? { L: lines, c: cssOf(it.edge), sides: true } : undefined,
          ...onWall,
        });
      }
      LAP = 0;
    } else if (s.kind === "mesh" && s.faces) {
      const onWall = /** @type {Look} */ (
        s.onWall && s.fp ? { mode: 32, n: [s.onWall[0], s.onWall[1], 0, 0], z: [0, s.fp[5]] } : {}
      );
      // (stairs.js's faces: marble its stone, edged; glass pale, edged, from both sides while see-through; the others
      // their colour lit, a face lit as if turned another way (ln), felt's grain, an edge line of their own)
      for (const f of s.faces) {
        const both = f.alpha ? 128 : 0,
          mode = (onWall.mode || 0) | both;
        if (f.mat === "marble")
          poly(opaque, f.pts, f.n, k255(COL.marble), {
            ...onWall,
            model: 1,
            look: 2,
            line: { L: lines, c: cssOf("rgba(80,82,84,.35)") },
          });
        else if (f.mat === "glass") {
          const a = f.alpha ?? 1;
          poly(a < 1 ? clear : opaque, f.pts, f.n, k255(COL.glass, 1, a), {
            ...onWall,
            model: 2,
            mode,
            line: { L: a < 1 ? clearLines : lines, c: lineOf("rgba(150,190,205,.9)", a) },
          });
        } else {
          const ln = f.ln && !s.onWall;
          poly(opaque, f.pts, f.n, k255(f.rgb || COL[f.mat] || [150, 150, 150]), {
            ...onWall,
            model: ln ? 5 : 1,
            mode,
            add: (f.add || 0) / 255,
            look: f.grain ? 1 : 0,
            n: ln ? [f.ln[0], f.ln[1], f.ln[2], 0] : onWall.n,
            line: typeof f.edge === "string" ? { L: lines, c: cssOf(f.edge) } : undefined,
          });
        }
      }
    } else if (s.kind === "pane") paneOf(s, B);
    else if (s.kind === "cyl") {
      const [x, y] = s.at,
        N = 14,
        c = cssOf(s.c),
        ring = [];
      for (let k = 0; k < N; k++) {
        const a = (k / N) * Math.PI * 2;
        ring.push([x + Math.cos(a) * s.r, y + Math.sin(a) * s.r]);
      }
      poly(
        opaque,
        ring.map(p => [p[0], p[1], s.h]),
        [0, 0, 1],
        cssOf(s.c, 1.04),
        { model: 2 },
      );
      for (let k = 0; k < N; k++) {
        const p = ring[k],
          q = ring[(k + 1) % N],
          a = ((k + 0.5) / N) * Math.PI * 2;
        poly(
          opaque,
          [
            [p[0], p[1], 0],
            [q[0], q[1], 0],
            [q[0], q[1], s.h],
            [p[0], p[1], s.h],
          ],
          [Math.cos(a), Math.sin(a), 0],
          c,
          { model: 0 },
        );
      }
    } else if (s.kind === "ball") {
      const [x, y, z] = s.at,
        c = cssOf(s.c),
        R = 8,
        Q = 12;
      const at = (i, j) => {
        const t = (i / R) * Math.PI,
          f = (j / Q) * Math.PI * 2;
        return [Math.sin(t) * Math.cos(f), Math.sin(t) * Math.sin(f), Math.cos(t)];
      };
      for (let i = 0; i < R; i++)
        for (let j = 0; j < Q; j++) {
          const ps = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)],
            m = at(i + 0.5, j + 0.5);
          poly(
            opaque,
            ps.map(p => [x + p[0] * s.r, y + p[1] * s.r, z + p[2] * s.r]),
            m,
            c,
            { model: 1 },
          );
        }
    } else if (s.kind === "custom" && s.onWall && s.bakeable) {
      // what decal.js hangs on a wall: its flat things on the wall's face, its thick ones boxes, there while the wall
      // stands up to the top of it all
      const pieces = decalPieces(s);
      if (!pieces) {
        counts.lost = (counts.lost || 0) + 1;
        continue;
      }
      const wall = { model: 1, mode: 32, n: [s.onWall[0], s.onWall[1], 0, 0], z: [0, s.fp[5]] };
      for (const it of pieces) {
        const c = k255(it.rgb);
        if (!it.top) {
          poly(opaque, it.P, [-s.onWall[0], -s.onWall[1], 0], c, wall);
          continue;
        }
        const xs = it.top.map(p => p[0]),
          ys = it.top.map(p => p[1]),
          zs = it.P.map(p => p[2]);
        box(
          opaque,
          [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), Math.min(...zs), Math.max(...zs)],
          c,
          wall,
        );
      }
    } else if (s.kind === "custom" && s.onWall) {
      // (a thing drawn by hand on a wall, not decal.js's: drawn.js)
    } else if (s.kind === "sofa") {
      if (!sofaPiece(s, opaque, opaque === clamped ? clampedLeaves : leaves)) counts.lost = (counts.lost || 0) + 1;
    } else if (s.kind === "custom" && s.seatPiece) {
      // a bean bag: its own quads, its knot, its shadow on the floor
      const bag = bagPieces(s);
      if (!bag) {
        counts.lost = (counts.lost || 0) + 1;
        continue;
      }
      for (const q of bag.quads) poly(opaque, q.P, q.n, k255(q.rgb), { model: 3, add: q.f });
      if (bag.shadow) {
        const [a, b, c, d] = bag.shadow.map(p => [p[0], p[1], 0.005]);
        poly(under, [a, c, b, d], [0, 0, 1], [0, 0, 0, 0.22], { model: 2 });
      }
      if (bag.knot) {
        const [x, y, z] = bag.knot,
          rh = 0.025 * M,
          rz = 0.015 * M,
          c = cssOf("#b83d33");
        for (let i = 0; i < 6; i++)
          for (let j = 0; j < 10; j++) {
            const at = (ii, jj) => {
              const t = (ii / 6) * Math.PI,
                f = (jj / 10) * Math.PI * 2;
              return [Math.sin(t) * Math.cos(f), Math.sin(t) * Math.sin(f), Math.cos(t)];
            };
            const ps = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)],
              m = at(i + 0.5, j + 0.5);
            poly(
              opaque,
              ps.map(p => [x + p[0] * rh, y + p[1] * rh, z + p[2] * rz]),
              m,
              c,
              { model: 1 },
            );
          }
      }
    } else if (s.kind === "custom" || s.kind === "recwall" || s.kind === "recend" || s.kind === "vase") {
      // (drawn by hand: drawn.js paints them as the 2D map does, each in its place in depth)
    } else standIn(s.kind, s);
  }
  CLAMP = [0, 0, 0, 0];
  opaque = B.opaque = opaque0;
  lines = B.lines = lines0;
  // the floor of each room (its place in depth: ground.js paints it)
  for (const r of world.L.rooms) {
    if (r.hole || !(r.w > 0) || !(r.d > 0)) continue;
    const base = floor.n;
    for (const p of [
      [r.i0, r.j0],
      [r.i0 + r.w, r.j0],
      [r.i0 + r.w, r.j0 + r.d],
      [r.i0, r.j0 + r.d],
    ])
      floor.pos.push(p[0], p[1], 0);
    floor.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    floor.n += 4;
  }
  const group = new THREE.Group();
  const add = (g, mat, order) => {
    if (!g.n) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(g.pos, 3));
    geo.setAttribute("aNormal", new THREE.Float32BufferAttribute(g.nrm, 3));
    geo.setAttribute("aColor", new THREE.Float32BufferAttribute(g.col, 4));
    geo.setAttribute("aShade", new THREE.Float32BufferAttribute(g.shd, 4));
    geo.setAttribute("aZ", new THREE.Float32BufferAttribute(g.zz, 2));
    geo.setAttribute("aN", new THREE.Float32BufferAttribute(g.nn, 4));
    geo.setAttribute("aFace", new THREE.Float32BufferAttribute(g.ff, 2));
    geo.setAttribute("aRaise", new THREE.Float32BufferAttribute(g.rr, 3));
    geo.setAttribute("aWhere", new THREE.Float32BufferAttribute(g.wh, 4));
    if (g.cell) {
      geo.setAttribute("aCell", new THREE.Float32BufferAttribute(g.cell, 4));
      geo.setAttribute("aPane", new THREE.Float32BufferAttribute(g.pn, 4));
    }
    if (g.cl) geo.setAttribute("aClamp", new THREE.Float32BufferAttribute(g.cl, 4));
    geo.setIndex(g.idx);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    group.add(mesh);
  };
  const addLines = (L, order, mat = lineMat) => {
    if (!L.n) return;
    const geo = new THREE.BufferGeometry();
    for (const [name, arr, k] of [
      ["position", L.pos, 3],
      ["aB", L.b, 3],
      ["aEnd", L.end, 4],
      ["aRoles", L.roles, 4],
      ["aZF", L.zf, 4],
      ["aN", L.nn, 4],
      ["aRaise", L.rr, 3],
      ["aNormal", L.nrm, 3],
      ["aEdge", L.col, 4],
      ["aNb", L.nb, 4],
      ["aNbZ", L.nbz, 3],
      ["aWhere", L.wh, 4],
    ])
      geo.setAttribute(name, new THREE.Float32BufferAttribute(arr, /** @type {number} */ (k)));
    if (L.cl) geo.setAttribute("aClamp", new THREE.Float32BufferAttribute(L.cl, 4));
    geo.setIndex(L.idx);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    group.add(mesh);
  };
  if (floor.n) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(floor.pos, 3));
    geo.setIndex(floor.idx);
    const mesh = new THREE.Mesh(geo, floorMat);
    mesh.frustumCulled = false;
    mesh.renderOrder = -1; // (before all, the first floor's part's own floor too: its stencil)
    group.add(mesh);
  }
  add(under, clearMat, 1);
  add(opaque, solidMat, 2);
  add(clamped, clampMat, 2);
  addLines(lines, 3);
  addLines(clampedLines, 3, clampLineMat);
  add(lid, lidMat, 9);
  add(clear, clearMat, 10);
  add(panes, paneMat, 10);
  addLines(clearLines, 11);
  for (const [L, mat] of [
    [leaves, leafMat],
    [clampedLeaves, clampLeafMat],
  ]) {
    if (!L.n) continue;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(L.base, 3));
    geo.setAttribute("aTip", new THREE.Float32BufferAttribute(L.tip, 3));
    geo.setAttribute("aLeaf", new THREE.Float32BufferAttribute(L.leaf, 4));
    geo.setAttribute("aKind", new THREE.Float32BufferAttribute(L.kind, 1));
    geo.setAttribute("aCol", new THREE.Float32BufferAttribute(L.col, 3));
    geo.setAttribute("aSid", new THREE.Float32BufferAttribute(L.sid, 1));
    if (mat === clampLeafMat) geo.setAttribute("aClamp", new THREE.Float32BufferAttribute(L.cl, 4));
    geo.setIndex(L.idx);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    group.add(mesh);
  }
  HOP = 0;
  const LW = 256,
    LH = Math.ceil((Math.max(lapList.length, hopList.length) + 1) / LW),
    lapData = new Uint8Array(LW * LH * 4),
    lapTex = new THREE.DataTexture(lapData, LW, LH, THREE.RGBAFormat);
  lapTex.magFilter = lapTex.minFilter = THREE.NearestFilter;
  lapTex.needsUpdate = true;
  const popData = new Float32Array(LW * LH * 4),
    // (THREE.FloatType's value: the trimmed build, three.min.js, does not export it)
    popTex = new THREE.DataTexture(popData, LW, LH, THREE.RGBAFormat, 1015);
  popTex.magFilter = popTex.minFilter = THREE.NearestFilter;
  popTex.needsUpdate = true;
  return {
    group,
    counts,
    laps: { list: lapList, hops: hopList, data: lapData, tex: lapTex, size: [LW, LH], lifted: false },
    pops: { data: popData, tex: popTex, on: false },
    clamp,
    vertices:
      opaque.n +
      clamped.n +
      clear.n +
      panes.n +
      under.n +
      lid.n +
      lines.n +
      clampedLines.n +
      clearLines.n +
      floor.n +
      leaves.n +
      clampedLeaves.n,
    lower: null,
    other: null,
  };
}

// the materials of the first floor's part seen from the second: as the others, with uLower on
const lowered = new Map();
const LOWER = {
  uLower: { value: 1 },
  uClamp: { value: null },
  uClampSize: { value: new THREE.Vector2(1, 1) },
  uLaps: { value: null },
  uLapsSize: { value: new THREE.Vector2(1, 1) },
  uPop: { value: null },
  uPopSize: { value: new THREE.Vector2(1, 1) },
  uPopOn: { value: 0 },
};
// (and those of the other floor whole, both floors at once: uOther, set by gl.js)
const othered = new Map();
export const OTHER = {
  uOther: { value: new THREE.Vector4(0, 0, 0, 1) },
  uClamp: { value: null },
  uClampSize: { value: new THREE.Vector2(1, 1) },
  uLaps: { value: null },
  uLapsSize: { value: new THREE.Vector2(1, 1) },
  uPopOn: { value: 0 },
};
/**
 * The laptops of a floor as they are now (building.js's laptopsInUse marks them on), into its texture, and that
 * texture for the floor shown, (lower) the first floor's part seen from the second, or (2) the other floor whole.
 * @param {any} built buildFloorMeshes's @param {boolean | number} lower
 */
export function lapsOf(built, lower) {
  const L = built.laps;
  let changed = false;
  L.list.forEach((l, k) => {
    const v = l.on ? 255 : 0;
    if (L.data[(k + 1) * 4] !== v) {
      L.data[(k + 1) * 4] = v;
      changed = true;
    }
  });
  if (changed) L.tex.needsUpdate = true;
  const u = lower === 2 ? OTHER : lower ? LOWER : U;
  u.uLaps.value = L.tex;
  u.uLapsSize.value.set(L.size[0], L.size[1]);
}
/**
 * The solids of the floor shown as high as the wave of a lesson beginning lifts them now (lift: building.js's
 * waveLift, camera pixels, by a solid's middle), into its laptops' texture's green; once more when it is over, all down.
 * @param {any} built buildFloorMeshes's @param {boolean} waving @param {(i: number, j: number) => number} lift
 */
export function hopsOf(built, waving, lift) {
  const L = built.laps;
  if (!waving && !L.lifted) return;
  L.lifted = waving;
  L.hops.forEach(({ at, hop }, k) => {
    L.data[(k + 1) * 4 + 1] = waving && hop ? Math.round(Math.max(0, Math.min(1, lift(at[0], at[1]) / 16)) * 255) : 0;
  });
  L.tex.needsUpdate = true;
}
/**
 * The things of the floor shown in the first moments (intro.js) as they are drawn now: pop(s, at) for a thing (its
 * solid, its middle) [r, g, b, a] as POP reads them, null standing as it is; pop null: nothing coming (all standing).
 * @param {any} built buildFloorMeshes's
 * @param {((s: any, at: number[]) => number[] | null) | null} pop
 * @param {boolean} [lower] for the first floor's part seen from the second
 */
export function popsOf(built, pop, lower = false) {
  const P = built.pops,
    L = built.laps,
    u = lower ? LOWER : U;
  u.uPop.value = P.tex;
  u.uPopSize.value.set(L.size[0], L.size[1]);
  u.uPopOn.value = pop ? 1 : 0;
  if (!pop) {
    if (P.on) {
      P.data.fill(0);
      P.tex.needsUpdate = true;
      P.on = false;
    }
    return;
  }
  P.on = true;
  L.hops.forEach(({ s, at }, k) => {
    const q = pop(s, at);
    if (q) P.data.set(q, (k + 1) * 4);
    else P.data.fill(0, (k + 1) * 4, (k + 2) * 4);
  });
  P.tex.needsUpdate = true;
}
/**
 * A floor's meshes again, as the other floor whole, both floors at once (the geometry shared; OTHER places it).
 * @param {any} built  buildFloorMeshes's
 */
export function otherOf(built) {
  if (built.other) return built.other;
  const group = new THREE.Group();
  for (const m of built.group.children) {
    let mat = othered.get(m.material);
    if (!mat) {
      mat = m.material.clone();
      mat.uniforms = { ...m.material.uniforms, ...OTHER };
      othered.set(m.material, mat);
    }
    const mesh = new THREE.Mesh(m.geometry, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = m.renderOrder;
    group.add(mesh);
  }
  built.other = group;
  return group;
}
/**
 * The first floor's meshes again, as its part seen a storey down from the second (the geometry shared).
 * @param {any} built  buildFloorMeshes's
 */
export function lowerOf(built) {
  if (built.lower) return built.lower;
  const group = new THREE.Group();
  for (const m of built.group.children) {
    let mat = lowered.get(m.material);
    if (!mat) {
      mat = m.material.clone();
      mat.uniforms = { ...m.material.uniforms, ...LOWER };
      // (only where the second floor's floor is not: floorMat's stencil)
      mat.stencilWrite = true;
      mat.stencilWriteMask = 0;
      mat.stencilRef = 1;
      mat.stencilFunc = STENCIL.NOT_EQUAL;
      mat.stencilFail = mat.stencilZFail = mat.stencilZPass = STENCIL.KEEP;
      lowered.set(m.material, mat);
    }
    const mesh = new THREE.Mesh(m.geometry, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = Math.max(0, m.renderOrder);
    group.add(mesh);
  }
  built.lower = group;
  return group;
}
