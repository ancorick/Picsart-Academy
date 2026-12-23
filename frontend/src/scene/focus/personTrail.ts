// The marks of the one followed (trail.ts) as two meshes over one buffer: on the floor in the map's scene, and faint
// over the finished picture.
import {
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  BufferAttribute,
  Mesh,
  type Camera,
  type Matrix4,
  type Vector3,
} from "three";
import { rgbOf, type FloorNo } from "../../config/types";
import { FLOOR2_AT, STOREY } from "../../office/storeys";
import type { FloorModel } from "../../office/types";
import type { Body, Person } from "../../sim/types";
import type { Turn } from "../../view/camera/projection";
import { screen } from "../../view/screen";
import { marksOf, MAX_MARKS } from "./trail";
import { trailMaterial, trailUniforms } from "./trailMaterial";

/** whoever has no colour of their own, and the staff */
const GREY = "#94a3b8";

function paler(from: readonly number[], t: number, out: Vector3): void {
  out.set(
    Math.round(from[0]! + (255 - from[0]!) * t) / 255,
    Math.round(from[1]! + (255 - from[1]!) * t) / 255,
    Math.round(from[2]! + (255 - from[2]!) * t) / 255,
  );
}

export class PersonTrail {
  readonly under: Mesh;
  readonly over: Mesh;
  private readonly geometry = new InstancedBufferGeometry();
  private readonly marks = new InstancedBufferAttribute(new Float32Array(MAX_MARKS * 4), 4);
  private readonly uEye: { value: Matrix4 };
  private readonly uLens: { value: Matrix4 };
  private colour = "";

  constructor(camera: Camera) {
    this.uEye = { value: camera.matrixWorldInverse };
    this.uLens = { value: camera.projectionMatrix };
    const { geometry, marks } = this;
    marks.setUsage(DynamicDrawUsage);
    geometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    geometry.setAttribute("aMark", marks);
    const eye = { uEye: this.uEye, uLens: this.uLens };
    this.under = new Mesh(geometry, trailMaterial(false, eye));
    this.over = new Mesh(geometry, trailMaterial(true, eye));
    this.under.name = this.over.name = "trail";
    this.under.renderOrder = 3;
    this.over.renderOrder = 4;
    for (const mesh of [this.under, this.over]) {
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = false;
      mesh.visible = false;
    }
  }

  hide(): void {
    this.under.visible = this.over.visible = false;
  }
  /** Somebody on the floor shown, at `body` now. */
  show(p: Person, body: Body, plan: FloorModel, turn: Turn): void {
    const { marks } = this,
      n = marksOf(p, body, turn, plan.heightAt, marks.array as Float32Array),
      colour = p.worker || !p.color ? GREY : p.color;
    this.under.visible = this.over.visible = n > 0;
    if (!n) return;
    this.geometry.instanceCount = n;
    marks.clearUpdateRanges();
    marks.addUpdateRange(0, n * 4);
    marks.needsUpdate = true;
    if (colour !== this.colour) {
      this.colour = colour;
      paler(rgbOf(colour), 0, trailUniforms.uHue.value);
      paler(rgbOf(colour), 0.25, trailUniforms.uLine.value);
    }
    placeOn(plan.n, trailUniforms.uAt.value);
    trailUniforms.uWide.value = Math.max(1.5 / screen.z, 2.2);
  }

  dispose(): void {
    for (const mesh of [this.under, this.over]) {
      mesh.removeFromParent();
      (mesh.material as ReturnType<typeof trailMaterial>).dispose();
    }
    this.geometry.dispose();
  }
}
/** (never floor 1 seen under floor 2, stretched: nobody is marked there) */
function placeOn(n: FloorNo, out: Vector3): void {
  if (n === 2) out.set(FLOOR2_AT[0], STOREY + screen.gap, FLOOR2_AT[1]);
  else out.set(0, 0, 0);
}
