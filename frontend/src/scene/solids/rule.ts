// What the camera's turn does to the building, on the graphics card: outer walls rise as they come to stand behind the
// rooms and sink before them, what hangs on a wall ends where the wall ends, the booths fold, their roofs fade, glass
// in a wall follows it. The same sums as office/heights.ts (there for picking and labels): change both.
import { MODE, PANE_PART, PANE_ROWS, RAISE, ROLE } from "../../office/geom/types";
import { FOLD_TO, NOTHING } from "../../office/heights";
import { BACK_H, WALL_H } from "../../office/storeys";
import type { VertexPart } from "../place";
import { WALLS_UNDER } from "../shared";

const f = (n: number): string => (Number.isInteger(n) ? `${n}.` : String(n));
const is = (what: string, code: number): string => `(${what} > ${f(code - 0.5)} && ${what} < ${f(code + 0.5)})`;
/** where a shape goes that is not there: all of it in one point, far out of the picture */
export const NOWHERE = "vec3(0., -1000., 0.)";

/** float wallTop(vec4 n, float own, float raise), and riseOf(), ease01() it is made of: for a shader of one's own too */
export const WALL_TOP = /* glsl */ `
float ease01(float k) { k = clamp(k, 0., 1.); return k * k * (3. - 2. * k); }
float riseOf(vec2 n) { return ${f(WALL_H)} + ${f(BACK_H - WALL_H)} * ease01(-dot(n, uTurnV) / .7); }
// the top of a wall now; own: how high one stands that rises with no side of the building (n.xy is 0, 0); raise: what it
// does as a wall of the part under floor 2
float wallTop(vec4 n, float own, float raise) {
  float top = dot(n.xy, n.xy) > .5 ? riseOf(n.xy) : own;
  if ${is("raise", RAISE.rises)} top = mix(top, riseOf(n.zw), uFit);
  else {
    if (dot(n.zw, n.zw) > .5) top = max(top, riseOf(n.zw));
    if ${is("raise", RAISE.always)} top = mix(top, ${f(BACK_H)}, uFit);
  }
  // (what stands under a wall of floor 2 comes right up to it: under its floor's edge a hair lower, WALLS_UNDER)
  return min(top, ${is("raise", RAISE.always)} ? uTop + ${f(WALLS_UNDER)} * uFit : uTop);
}
`;

/**
 * vec3 ruled(vec3 p, float role): a point of the shape in its place now. ruleFade: the alpha of what fades; ruleGone:
 * there is nothing of it now (a line asks: two points in one place still are a dot).
 */
export const RULE: VertexPart = {
  name: "rule",
  head: /* glsl */ `
attribute vec4 aWallN, aRule;
attribute vec2 aZ;
uniform vec4 uPanes[${PANE_ROWS}];
#define RULE_FADE ruleFade
float ruleFade = 1.;
bool ruleGone = false;
${WALL_TOP}
float frontOf(vec2 n) { return ease01((dot(n, uTurnV) + .3) / .6); }
vec3 ruled(vec3 p, float role) {
  float mode = aRule.x, foot = aZ.x, top = aZ.y;
  bool upper = role > ${f((ROLE.foot + ROLE.top) / 2)}, there = true;
  if (mode < .5) return p;
  if ${is("mode", MODE.wall)} {
    float now = wallTop(aWallN, top, aRule.z);
    there = now > foot + ${NOTHING};
    if (upper) p.y += now - top;
  } else if ${is("mode", MODE.fold)} {
    float now = top <= ${f(FOLD_TO)} ? top : ${f(FOLD_TO)} + (top - ${f(FOLD_TO)}) * max(frontOf(aWallN.xy), .004);
    there = now > foot + ${NOTHING};
    if (upper) p.y += now - top;
  } else if ${is("mode", MODE.roof)} {
    ruleFade = frontOf(aWallN.xy);
    there = ruleFade >= .02;
  } else if ${is("mode", MODE.cut)} {
    float now = wallTop(aWallN, ${f(WALL_H)}, 0.);
    there = foot < now - .006;
    // (a hair under the lining's own top, which may lie over the same spot)
    p.y = min(p.y, now - .002);
  } else {
    vec4 pane = uPanes[int(aRule.w + .5)];
    float part = aRule.y, now = min(wallTop(aWallN, ${f(WALL_H)}, 0.), pane.x), under = pane.y > 0. && now >= pane.z ? now - pane.y : now;
    if ${is("part", PANE_PART.text)} there = now >= top - 1e-4;
    else {
      float hi = min(top, ${is("part", PANE_PART.post)} ? under : now);
      if ${is("part", PANE_PART.topRail)} {
        foot = under;
        hi = now;
      }
      there = hi > foot + 1e-4;
      p.y = upper ? hi : foot;
    }
  }
  if (there) return p;
  ruleGone = true;
  return ${NOWHERE};
}
`,
  body: /* glsl */ `transformed = ruled(transformed, aLook.w);`,
};
/** For meshes that never change with the turn: SHADING asks for the fade. */
export const NO_RULE: VertexPart = { name: "still", head: "#define RULE_FADE 1.", body: "" };
