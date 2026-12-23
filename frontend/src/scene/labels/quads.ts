// The one mesh all the labels are: a quad for each, its place on the screen and in the atlas. The shader writes the
// screen's own coordinates; the numbers of the picture go through untouched (the overlay scene: raw sRGB).
import {
  BufferAttribute,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
  Vector2,
  type Texture,
} from "three";
import type { Sprite } from "./atlas";

/** renderOrder in the overlay scene (picture/overlay.ts) */
const ORDER = 5;
const FIRST_ROOM = 128;

export class LabelQuads {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly screen = { value: new Vector2(1, 1) };
  private dpr = 1;
  private side = 1;
  private n = 0;
  private room = 0;
  private rect!: InstancedBufferAttribute;
  private uv!: InstancedBufferAttribute;
  private alpha!: InstancedBufferAttribute;

  constructor(map: Texture) {
    const material = new ShaderMaterial({
      uniforms: { uMap: { value: map }, uScreen: this.screen },
      vertexShader: /* glsl */ `
        attribute vec4 aRect, aUv; attribute float aAlpha;
        uniform vec2 uScreen; varying vec2 vUv; varying float vAlpha;
        void main() {
          vUv = mix(aUv.xy, aUv.zw, position.xy); vAlpha = aAlpha;
          vec2 p = (aRect.xy + position.xy * aRect.zw) / uScreen;
          gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0., 1.);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap; varying vec2 vUv; varying float vAlpha;
        void main() { gl_FragColor = texture2D(uMap, vUv) * vAlpha; }`,
      transparent: true,
      premultipliedAlpha: true,
      depthTest: false,
      depthWrite: false,
    });
    const quad = new InstancedBufferGeometry();
    quad.setAttribute("position", new BufferAttribute(new Float32Array([0, 0, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0]), 3));
    quad.setIndex([0, 1, 2, 0, 2, 3]);
    this.mesh = new Mesh(quad, material);
    this.mesh.name = "labels";
    this.mesh.renderOrder = ORDER;
    this.mesh.frustumCulled = false;
    this.mesh.matrixAutoUpdate = false;
    this.grow(FIRST_ROOM);
  }
  get count(): number {
    return this.n;
  }
  private grow(room: number): void {
    const g = this.mesh.geometry,
      make = (name: string, size: number, old?: InstancedBufferAttribute): InstancedBufferAttribute => {
        const a = new InstancedBufferAttribute(new Float32Array(room * size), size);
        if (old) a.array.set(old.array);
        a.setUsage(DynamicDrawUsage);
        g.setAttribute(name, a);
        return a;
      };
    // (the old buffers go with the geometry's; it is made anew at the next draw)
    g.dispose();
    this.rect = make("aRect", 4, this.rect);
    this.uv = make("aUv", 4, this.uv);
    this.alpha = make("aAlpha", 1, this.alpha);
    this.room = room;
  }
  /** W, H: of the picture, CSS px; side: the atlas's. */
  begin(W: number, H: number, dpr: number, side: number): void {
    this.screen.value.set(W * dpr, H * dpr);
    this.dpr = dpr;
    this.side = side;
    this.n = 0;
  }
  /**
   * One label over those before it. (x, y): the shape's corner, CSS px; k: how many times larger than it was painted.
   * whole: its corner on a whole px of the screen, so that its letters are as sharp as they were painted.
   */
  add(s: Sprite, x: number, y: number, k: number, alpha: number, whole: boolean): void {
    if (this.n >= this.room) this.grow(this.room * 2);
    const at = this.n++,
      { dpr, side } = this,
      q = (dpr / s.scale) * k;
    let left = x * dpr,
      top = y * dpr;
    if (whole) {
      left = Math.round(left);
      top = Math.round(top);
    }
    this.rect.setXYZW(at, left - s.ox * q, top - s.oy * q, s.pw * q, s.ph * q);
    this.uv.setXYZW(at, s.x / side, s.y / side, (s.x + s.pw) / side, (s.y + s.ph) / side);
    this.alpha.setX(at, alpha);
  }
  /** The same, `pop` times larger about its own middle. */
  addPopped(s: Sprite, x: number, y: number, k: number, alpha: number, whole: boolean, pop: number): void {
    if (pop === 1) this.add(s, x, y, k, alpha, whole);
    else this.add(s, x + (s.w * k * (1 - pop)) / 2, y + (s.h * k * (1 - pop)) / 2, k * pop, alpha, false);
  }
  end(): void {
    this.mesh.geometry.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    if (!this.n) return;
    this.send(this.rect);
    this.send(this.uv);
    this.send(this.alpha);
  }
  private send(a: InstancedBufferAttribute): void {
    a.clearUpdateRanges();
    a.addUpdateRange(0, this.n * a.itemSize);
    a.needsUpdate = true;
  }
  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
