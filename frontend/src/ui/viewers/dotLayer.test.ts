import { describe, expect, it } from "vitest";
import type { Dot } from "../../events/live";
import { DotLayer, type DotFrame, type Mark } from "./dotLayer";

function stage() {
  const log: string[] = [],
    dots = new Map<number, Dot>(),
    layer = new DotLayer((id): Mark => {
      log.push(`+${id}`);
      return {
        move: (x, y) => log.push(`${id}@${x.toFixed(2)},${y.toFixed(2)}`),
        still: (on) => log.push(`${id} ${on ? "still" : "awake"}`),
        leave: () => log.push(`${id} leaves`),
        remove: () => log.push(`-${id}`),
      };
    }),
    f: DotFrame = {
      now: 1000,
      shown: true,
      calm: false,
      version: 1,
      project: (i, j, out) => {
        out[0] = i * 10;
        out[1] = j * 10;
        return true;
      },
    };
  const put = (id: number, x: number, y: number, at = f.now): void => {
    const d = dots.get(id);
    if (d) Object.assign(d, { tx: x, ty: y, at });
    else dots.set(id, { id, x, y, tx: x, ty: y, at });
  };
  const frame = (o: Partial<DotFrame> = {}): string[] => {
    log.length = 0;
    layer.frame(dots, Object.assign(f, o));
    return [...log];
  };
  return { dots, layer, put, frame };
}

describe("the others' dots", () => {
  it("come where they were heard of and are not written again while nothing moves", () => {
    const s = stage();
    s.put(7, 3, 4);
    expect(s.frame()).toEqual(["+7", "7@30.00,40.00"]);
    expect(s.frame({ now: 1016 })).toEqual([]);
  });

  it("glide to a new point, and are there in three seconds", () => {
    const s = stage();
    s.put(7, 0, 0);
    s.frame();
    s.put(7, 10, 0);
    s.frame({ now: 1016 });
    const d = s.dots.get(7)!;
    expect(d.x).toBeCloseTo(10 * (1 - Math.exp(-0.016 / 0.5)), 5);
    for (let t = 1032; t < 4000; t += 16) s.frame({ now: t });
    expect(d.x).toBeCloseTo(10, 1);
  });

  it("jump at once when less motion is wanted", () => {
    const s = stage();
    s.put(7, 0, 0);
    s.frame();
    s.put(7, 10, 2);
    expect(s.frame({ now: 1016, calm: true })).toEqual(["7@100.00,20.00"]);
  });

  it("go with the camera", () => {
    const s = stage();
    s.put(7, 1, 1);
    s.frame();
    expect(s.frame({ version: 2 })).toEqual(["7@10.00,10.00"]);
  });

  it("grow faint after a minute and a half in one place and wake with the next move", () => {
    const s = stage();
    s.put(7, 1, 1);
    s.frame();
    expect(s.frame({ now: 90_900 })).toEqual([]);
    expect(s.frame({ now: 91_100 })).toEqual(["7 still"]);
    s.put(7, 1, 1, 91_200);
    expect(s.frame({ now: 91_216 })).toEqual(["7 awake"]);
  });

  it("fade when their owner leaves, but vanish at once with the floor", () => {
    const s = stage();
    s.put(7, 1, 1);
    s.put(8, 2, 2);
    s.frame();
    s.dots.delete(7);
    expect(s.frame()).toEqual(["7 leaves"]);
    expect(s.frame({ shown: false })).toEqual(["-8"]);
    expect(s.frame({ shown: false })).toEqual([]);
    expect(s.frame({ shown: true })).toEqual(["+8", "8@20.00,20.00"]);
  });

  it("wait for a floor that is not drawn yet", () => {
    const s = stage();
    s.put(7, 1, 1);
    const project = s.frame({ project: () => false });
    expect(project).toEqual(["+7"]);
    expect(
      s.frame({
        project: (_i, _j, out) => {
          out[0] = out[1] = 5;
          return true;
        },
      }),
    ).toEqual(["7@5.00,5.00"]);
  });
});
