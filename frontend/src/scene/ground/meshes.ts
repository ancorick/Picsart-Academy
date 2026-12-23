// The ground's meshes put onto their storey. Each function gives its undo. What never changes with the editor (the light
// line) is apart from what it lays anew.
import { BufferAttribute, BufferGeometry, Mesh, type ShaderMaterial, type Texture } from "three";
import type { FloorNo } from "../../config/types";
import { marksMesh } from "../../office/ground/contact";
import { rimLines, roomRects } from "../../office/ground/rim";
import { groundBlocks, rugsOf } from "../../office/ground/surfaces";
import type { RimSet } from "../../office/ground/types";
import type { FloorModel } from "../../office/types";
import { followMode, modeNow, storeyGroups } from "../place";
import { SHARED } from "../shared";
import { groundArrays, rimArrays, type Arrays, type Attributes } from "./arrays";
import { groundMaterial, uOak } from "./groundMaterial";
import { rimMaterial } from "./rimMaterial";
import { RUG_PICTURES, rugArrays, type RugKind } from "./rugs";
import { marksMaterial, rugMaterial } from "./smallMaterials";
import { picture } from "./textures";

type Undo = () => void;
type Ground = Pick<FloorModel, "n" | "rooms" | "flats" | "objects" | "things">;
/** renderOrder: 90-gaps-contradictions.md 4.10 */
const ORDER = { rim: -100, ground: 0, rugs: 1, marks: 2 } as const;

/** One set of programs a storey, kept while the floors are laid anew. */
export interface GroundMaterials {
  ground: ShaderMaterial;
  rim: ShaderMaterial;
  marks: ShaderMaterial;
}
export const groundMaterials = (n: FloorNo): GroundMaterials => ({
  ground: groundMaterial(n),
  rim: rimMaterial(n),
  marks: marksMaterial(n),
});
let asked = false;
/** The boards: once for both storeys, kept for the page's life. */
export function loadOak(): void {
  if (asked) return;
  asked = true;
  picture("tex-floor-oak.webp", true, (t) => {
    uOak.value.dispose();
    uOak.value = t;
  });
}

function geometryOf(attributes: Attributes, index: Uint16Array): BufferGeometry {
  const g = new BufferGeometry();
  for (const [name, [size, data, normalized]] of Object.entries(attributes)) g.setAttribute(name, new BufferAttribute(data, size, normalized));
  g.setIndex(new BufferAttribute(index, 1));
  return g;
}
/** Stands still on its storey, never culled: it is in the picture whenever the storey is. */
function put(n: FloorNo, name: string, g: BufferGeometry, m: ShaderMaterial, order: number): Mesh {
  const mesh = new Mesh(g, m);
  mesh.name = `${name}-${n}`;
  mesh.renderOrder = order;
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.matrixWorldNeedsUpdate = true;
  storeyGroups[n].add(mesh);
  return mesh;
}
function lay(n: FloorNo, name: string, a: Arrays, m: ShaderMaterial, order: number): Undo {
  if (a.index.length === 0) return () => {};
  const mesh = put(n, name, geometryOf(a.attributes, a.index), m, order);
  mesh.receiveShadow = order < ORDER.marks;
  const free = followMode(n, mesh, { a: a.a, b: a.b, c: 0 });
  return () => {
    free();
    mesh.removeFromParent();
    mesh.geometry.dispose();
  };
}

/** The light line. upper: floor 2, whose edge hides some of floor 1's. */
export function standingGround(floor: Ground, upper: Pick<FloorModel, "rooms">, m: GroundMaterials): Undo {
  const n = floor.n, rim = rimArrays(rimLines(n, roomRects(floor), roomRects(upper)));
  const line = put(n, "rim", geometryOf(rim.attributes, rim.index), m.rim, ORDER.rim);
  const show = ({ from, count }: RimSet): void => line.geometry.setDrawRange(from, count);
  // (read by three after this and before the draw: the nearest quarter of the turn, whoever has turned the camera)
  line.onBeforeRender = () => {
    const { x, y } = SHARED.uTurn.value, q = Math.abs(x) >= Math.abs(y) ? (x >= 0 ? 0 : 2) : y >= 0 ? 1 : 3, mode = modeNow();
    show(mode === "both" ? rim.both : n === 1 && mode === "two" && rim.part ? rim.part[q]! : rim.own[q]!);
  };
  return () => {
    line.removeFromParent();
    line.geometry.dispose();
  };
}

/** The floors, what lies on them, the strip of light. spots: dark spots under things too, where no shadow map is. */
export function laidGround(floor: Ground, spots: boolean, m: GroundMaterials): Undo {
  const n = floor.n, marks = marksMesh(floor, spots), rugs = rugsOf(floor);
  const undo = [
    lay(n, "ground", groundArrays(groundBlocks(floor), n), m.ground, ORDER.ground),
    lay(
      n,
      "marks",
      {
        attributes: { position: [3, marks.position, false], aColour: [4, marks.color, true], aSpot: [1, marks.spot, false], aAcross: [1, marks.across, false] },
        index: marks.index,
        a: marks.a,
        b: marks.b,
      },
      m.marks,
      ORDER.marks,
    ),
  ];
  let gone = false;
  for (const kind of new Set(rugs.flatMap((r) => (r.rug ? [r.rug] : [])))) rug(kind);
  // (a rug is drawn from the moment its picture is here, as on the old map)
  function rug(kind: RugKind): void {
    picture(RUG_PICTURES[kind].file, false, (map: Texture) => {
      if (gone) return map.dispose();
      const material = rugMaterial(n, map), off = lay(n, `rugs-${kind}`, rugArrays(rugs, kind, n), material, ORDER.rugs);
      undo.push(() => {
        off();
        material.dispose();
        map.dispose();
      });
    });
  }
  return () => {
    gone = true;
    undo.forEach((f) => f());
  };
}
