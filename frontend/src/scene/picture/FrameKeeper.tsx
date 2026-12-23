// A change of the whole picture between two frames: the last frame before it is copied off the canvas, the change is made,
// and the copy fades out over the frames after it. The scene is told by a call, React has no part in it.
import {
  FramebufferTexture,
  LinearFilter,
  Mesh,
  NoColorSpace,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  type IUniform,
  type WebGLRenderer,
} from "three";
import { useEffect } from "react";
import { screen } from "../../view/screen";
import { leftAlpha, leftPlace, type LeftEase } from "./left";
import { drawOver } from "./overlay";

export interface LeftHow {
  /** how long it fades; 0: the change alone (reduced motion) */
  ms: number;
  ease: LeftEase;
  /** it goes with the camera from where that is after the change; false: it stays on the screen */
  follow: boolean;
}
/** the copy is as large as the screen: let go so long after its last use */
const FREE_MS = 2000;

class Keeper {
  private readonly swaps: (() => void)[] = [];
  private how: LeftHow = { ms: 0, ease: "smooth", follow: false };
  private copy: FramebufferTexture | null = null;
  private readonly size = new Vector2();
  private readonly was = { x: 0, y: 0, z: 1 };
  /** `was` is known: else the first frame drawn after the change tells it */
  private placed = false;
  private at = 0;
  private fading = false;
  private readonly uFrame: IUniform<FramebufferTexture | null> = { value: null };
  private readonly uAlpha = { value: 1 };
  /** scale (z) and shift of the screen's own coordinates */
  private readonly uPlace = { value: new Vector3(0, 0, 1) };
  private readonly material = new ShaderMaterial({
    uniforms: { uFrame: this.uFrame, uAlpha: this.uAlpha, uPlace: this.uPlace },
    vertexShader: /* glsl */ `
      uniform vec3 uPlace; varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy * uPlace.z + uPlace.xy, 0., 1.); }`,
    // (the copy is what the screen showed: no conversion of any kind)
    fragmentShader: /* glsl */ `
      uniform sampler2D uFrame; uniform float uAlpha; varying vec2 vUv;
      void main() { gl_FragColor = vec4(texture2D(uFrame, vUv).rgb, uAlpha); }`,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  private readonly scene = new Scene();

  constructor() {
    const quad = new Mesh(new PlaneGeometry(2, 2), this.material);
    quad.frustumCulled = false;
    this.scene.add(quad);
  }

  /** A change is asked for, or the frame before it is still seen. */
  get going(): boolean {
    return this.fading || this.swaps.length > 0;
  }
  /**
   * After the frame being drawn now: copy it, then run swap: the mode, the store, the camera placed. swap should leave
   * view/screen.ts with the new camera; if it does not, the first frame after it is taken for the start, a frame's way off.
   * Asked twice before a frame: both are run, the later says how.
   */
  change(swap: () => void, how: LeftHow): void {
    this.swaps.push(swap);
    this.how = how;
  }
  /** The copy is no good any more: the context was lost. A change asked for is still made. */
  drop(): void {
    this.fading = false;
    this.copy?.dispose();
    this.copy = null;
  }

  /** The picture and the overlay are on the canvas (scene/picture/Picture): the frame left over them, then the change. */
  afterFrame(gl: WebGLRenderer): void {
    const now = performance.now();
    gl.getDrawingBufferSize(this.size);
    if (this.copy && (this.copy.image.width !== this.size.x || this.copy.image.height !== this.size.y)) this.drop();
    if (this.fading) this.draw(gl, now);
    else if (this.copy && now - this.at > this.how.ms + FREE_MS) this.drop();
    if (this.swaps.length > 0) this.swap(gl);
  }

  private draw(gl: WebGLRenderer, now: number): void {
    const alpha = leftAlpha((now - this.at) / this.how.ms, this.how.ease);
    if (alpha <= 0) {
      this.fading = false;
      return;
    }
    if (!this.placed) this.place();
    if (this.how.follow) leftPlace(this.was, screen, this.uPlace.value);
    else this.uPlace.value.set(0, 0, 1);
    this.uAlpha.value = alpha;
    this.uFrame.value = this.copy;
    drawOver(gl, this.scene);
  }
  private place(): void {
    this.was.x = screen.x;
    this.was.y = screen.y;
    this.was.z = screen.z;
    this.placed = true;
  }

  private swap(gl: WebGLRenderer): void {
    this.fading = this.how.ms > 0;
    if (this.fading) {
      if (!this.copy) {
        this.copy = new FramebufferTexture(this.size.x, this.size.y);
        this.copy.colorSpace = NoColorSpace;
        this.copy.minFilter = this.copy.magFilter = LinearFilter; // (it is scaled while the camera flies)
      }
      gl.setRenderTarget(null);
      gl.copyFramebufferToTexture(this.copy);
    }
    const version = screen.version;
    // (a swap may ask for the next change: that one waits for its own frame)
    for (const swap of this.swaps.splice(0)) swap();
    this.placed = false;
    if (screen.version !== version) this.place();
    this.at = performance.now();
  }
}
/** The page's own: there is one map. */
export const keeper = new Keeper();

/** restores: how many times the lost context came back: nothing copied before is there any more. */
export function FrameKeeper({ restores }: { restores: number }): null {
  useEffect(() => () => keeper.drop(), [restores]);
  return null;
}
