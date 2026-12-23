// One storey's light behind the house, as a small picture: drawn anew only when the storey's outline is another one (a
// turn, a floor being built, the floors parting), so the map standing still, moved or zoomed pays for one look-up a pixel.
import {
  BufferAttribute,
  BufferGeometry,
  Camera,
  Color,
  LinearFilter,
  Mesh,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type OrthographicCamera,
  type WebGLRenderer,
} from "three";
import type { FloorNo } from "../../config/types";
import { silhouette, type Silhouette } from "../../office/ground/silhouette";
import { BACK_H, HEIGHT_SCALE } from "../../office/storeys";
import type { FloorModel } from "../../office/types";
import { PX, WORLD_ZOOM, ZPX } from "../../view/camera/projection";
import { reachOf } from "../effects/things";
import { quadIndex, type Attributes } from "../ground/arrays";
import { followMode, modeNow, storeyGroups } from "../place";
import { SHARED, storeyU } from "../shared";
import { glowU, showGlow } from "./chunk";
import { blurMaterial, fieldMaterial, REACH } from "./materials";

/** points across; the light has nothing finer in it than a few of them */
const WIDE = 512;
/** dark all round, camera px: more than the blur spreads the light */
const MARGIN = 60;

const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;
/** A quad a piece. aSize: from its foot (the corner of the least x and z) to the opposite top; aGoes: PIECE, RAISE, no higher than. */
export function fieldArrays({ pieces, a, b }: Silhouette): { attributes: Attributes; index: Uint16Array; a: number; b: number } {
  const N = pieces.length * 4,
    position = new Float32Array(N * 3),
    size = new Float32Array(N * 3),
    corner = new Float32Array(N * 2),
    wallN = new Float32Array(N * 4),
    goes = new Float32Array(N * 3),
    thing = new Float32Array(N);
  pieces.forEach((p, k) => {
    const [x0, y0, x1, y1, z0, z1] = p.b;
    CORNERS.forEach((c, q) => {
      const v = k * 4 + q;
      position.set([x0, z0, y0], v * 3);
      size.set([x1 - x0, z1 - z0, y1 - y0], v * 3);
      corner.set(c, v * 2);
      wallN.set(p.n, v * 4);
      goes.set([p.kind, p.raise, p.most], v * 3);
      thing[v] = p.thing;
    });
  });
  return {
    attributes: {
      position: [3, position, false],
      aSize: [3, size, false],
      aCorner: [2, corner, false],
      aWallN: [4, wallN, false],
      aGoes: [3, goes, false],
      aThing: [1, thing, false],
    },
    index: quadIndex(pieces.length),
    a: a * 6,
    b: b * 6,
  };
}

const target = (w: number, h: number): WebGLRenderTarget => {
  const t = new WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: false });
  t.texture.minFilter = t.texture.magFilter = LinearFilter;
  return t;
};
/** the programs' own places are on the screen already */
const straight = new Camera();
/** One triangle over all of a picture. */
export function wholeScreen(): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  return g;
}

const middle = new Vector3(),
  buffer = new Vector2();

export class FloorGlow {
  private readonly material;
  private readonly blur = blurMaterial();
  private readonly field = new Scene();
  private readonly blurring = new Scene();
  private readonly mesh: Mesh;
  private readonly whole = wholeScreen();
  private readonly drawn: WebGLRenderTarget;
  private readonly between: WebGLRenderTarget;
  private readonly unfollow: () => void;
  /** half the picture's size, camera px */
  private readonly half = new Vector2();
  /** what the outline was made of when it was drawn: the turn, fit, gone, top, intro, stand, the mode */
  private readonly was = new Float64Array(8).fill(NaN);
  private readonly now = new Float64Array(8);

  constructor(
    private readonly n: FloorNo,
    private readonly floor: FloorModel,
  ) {
    const { attributes, index, a, b } = fieldArrays(silhouette(floor)),
      g = new BufferGeometry(),
      // (whatever the turn: a floor's furthest corner goes round in a circle, half as high as wide on the screen)
      round = reachOf(floor).reach * PX * Math.SQRT2;
    for (const [name, [size, data]] of Object.entries(attributes)) g.setAttribute(name, new BufferAttribute(data, size));
    g.setIndex(new BufferAttribute(index, 1));
    this.half.set(round + REACH + MARGIN, round / 2 + (BACK_H / 2) * ZPX + REACH + MARGIN);
    this.material = fieldMaterial(n);
    this.material.uniforms.uHalf.value.copy(this.half);
    this.mesh = new Mesh(g, this.material);
    this.unfollow = followMode(n, this.mesh, { a, b, c: 0 });
    const over = new Mesh(this.whole, this.blur);
    this.mesh.frustumCulled = over.frustumCulled = false;
    this.field.add(this.mesh);
    // (cleared by its own background: the picture's pass switches the renderer's clearing off, and light would lie on light)
    this.field.background = new Color(0, 0, 0);
    this.blurring.add(over);
    const high = Math.round((WIDE * this.half.y) / this.half.x);
    this.drawn = target(WIDE, high);
    this.between = target(WIDE, high);
    showGlow(n, this.drawn.texture);
  }

  /** The outline is to be drawn again whatever it was: the graphics card has lost it. */
  forget(): void {
    this.was.fill(NaN);
  }

  /** Before the frame is drawn, the camera in its place. */
  update(gl: WebGLRenderer, eye: OrthographicCamera): void {
    const { n } = this,
      { at } = glowU[n],
      mode = modeNow();
    if (n === 2 && mode === "one") {
      at.value.set(0, 0, 0, 0); // (its dark corner)
      return;
    }
    if (this.changed(mode === "two" ? 1 : 0)) this.draw(gl);
    const [i, j] = this.floor.centre,
      group = storeyGroups[n].position;
    middle.set(i + group.x, (BACK_H / 2 + group.y) * HEIGHT_SCALE, j + group.z).project(eye);
    gl.getDrawingBufferSize(buffer);
    // points of the screen for one camera px
    const px = ((eye.zoom / WORLD_ZOOM) * buffer.x) / (eye.right - eye.left),
      kx = 1 / (2 * this.half.x * px),
      ky = 1 / (2 * this.half.y * px);
    at.value.set(kx, ky, 0.5 - (0.5 * middle.x + 0.5) * buffer.x * kx, 0.5 - (0.5 * middle.y + 0.5) * buffer.y * ky);
  }

  private changed(part: number): boolean {
    const { now, was } = this,
      u = storeyU[this.n],
      turn = SHARED.uTurn.value;
    now[0] = turn.x;
    now[1] = turn.y;
    now[2] = u.uFit.value;
    now[3] = u.uGone.value;
    now[4] = Math.min(u.uTop.value, BACK_H + 1); // (no wall is higher: the floors parting further change nothing)
    now[5] = u.uIntro.value;
    now[6] = u.uStand.value;
    now[7] = part;
    let changed = false;
    for (let k = 0; k < now.length; k++)
      if (was[k] !== now[k]) {
        was[k] = now[k]!;
        changed = true;
      }
    return changed;
  }

  private draw(gl: WebGLRenderer): void {
    const [i, j] = this.floor.centre,
      { uRight, uTurnV } = SHARED,
      right = uRight.value,
      near = uTurnV.value,
      { uFrom, uStep } = this.blur.uniforms,
      before = gl.getRenderTarget(),
      { drawn, between } = this;
    this.material.uniforms.uMid.value.set((i * right.x + j * right.z) * PX * Math.SQRT2, (BACK_H / 2) * ZPX - ((i * near.x + j * near.y) * PX) / 2);
    gl.setRenderTarget(drawn);
    gl.render(this.field, straight);
    uFrom.value = drawn.texture;
    uStep.value.set(1 / drawn.width, 0);
    gl.setRenderTarget(between);
    gl.render(this.blurring, straight);
    uFrom.value = between.texture;
    uStep.value.set(0, 1 / drawn.height);
    gl.setRenderTarget(drawn);
    gl.render(this.blurring, straight);
    gl.setRenderTarget(before);
  }

  dispose(): void {
    showGlow(this.n, null);
    this.unfollow();
    this.mesh.geometry.dispose();
    this.whole.dispose();
    this.material.dispose();
    this.blur.dispose();
    this.drawn.dispose();
    this.between.dispose();
  }
}
