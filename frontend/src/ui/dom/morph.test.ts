import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMorph, IN, OUT, smallLook } from "./morph";

describe("the window the size of the button", () => {
  const pane = { left: 100, top: 100, width: 300, height: 400 };
  it("lies in the panel where the button is over it", () => {
    expect(smallLook({ left: 150, top: 450, width: 80, height: 40 }, pane, 99)).toEqual({
      translate: "0px 0px",
      clipPath: "inset(350px 170px 10px 50px round 20px)",
    });
  });
  it("is at the panel's nearest edge, and the panel moved, when the button is beside it", () => {
    expect(smallLook({ left: 20, top: 560, width: 80, height: 40 }, pane, 12)).toEqual({
      translate: "-80px 100px",
      clipPath: "inset(360px 220px 0px 0px round 12px)",
    });
  });
  it("is no larger than the panel", () => {
    expect(smallLook({ left: 90, top: 100, width: 500, height: 40 }, pane, 8)).toEqual({
      translate: "-10px 0px",
      clipPath: "inset(0px 0px 360px 0px round 8px)",
    });
  });
});

// As much of an element as createMorph asks of one.
class Play {
  playState = "running";
  onfinish: (() => void) | null = null;
  reversed = 0;
  constructor(readonly timing: KeyframeAnimationOptions) {}
  cancel(): void {
    this.playState = "idle";
  }
  reverse(): void {
    this.reversed++;
  }
  finish(): void {
    this.playState = "finished";
    this.onfinish?.();
  }
}
function element(width: number) {
  const plays: Play[] = [];
  return {
    plays,
    style: { display: "", animation: "" },
    inert: false,
    dataset: {} as DOMStringMap,
    children: [],
    getClientRects: () => (width ? [0] : []),
    getBoundingClientRect: () => ({ left: 0, top: 0, width, height: width }),
    animate(_: Keyframe[], timing: KeyframeAnimationOptions): Play {
      const p = new Play(timing);
      plays.push(p);
      return p;
    },
  };
}
const asElement = (e: ReturnType<typeof element>): HTMLElement => e as unknown as HTMLElement;

describe("a panel shown and hidden", () => {
  beforeEach(() => {
    vi.stubGlobal("getComputedStyle", () => ({ display: "flex", borderTopLeftRadius: "10px", backgroundColor: "" }));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  const make = (button = element(40)) => {
    const panel = element(200),
      gone = vi.fn(),
      m = createMorph(asElement(panel), false, { from: () => asElement(button), gone });
    return { panel, gone, m };
  };

  it("grows, goes back still on the screen and out of reach, and is gone at the end", () => {
    const { panel, gone, m } = make();
    m.set(true);
    expect(panel.plays[0]?.timing).toMatchObject(IN);
    expect(panel.style.animation).toBe("none");
    panel.plays[0]?.finish();
    expect(panel.inert).toBe(false);
    m.set(false);
    expect(panel.plays[1]?.timing).toMatchObject(OUT);
    expect(panel).toMatchObject({ inert: true, style: { display: "flex" } });
    expect(gone).not.toHaveBeenCalled();
    panel.plays[1]?.finish();
    expect(panel).toMatchObject({ inert: false, style: { display: "", animation: "" } });
    expect(gone).toHaveBeenCalledTimes(1);
  });
  it("turns round where it is", () => {
    const { panel, gone, m } = make();
    m.set(true);
    m.set(false);
    expect(panel.plays).toHaveLength(1);
    expect(panel).toMatchObject({ inert: true, style: { display: "flex" } });
    m.set(true);
    expect(panel.plays[0]?.reversed).toBe(2);
    expect(panel).toMatchObject({ inert: false, style: { display: "" } });
    panel.plays[0]?.finish();
    expect(gone).not.toHaveBeenCalled();
  });
  it("opened again when its way back has ended and nobody has said so yet, is within reach", () => {
    const { panel, m } = make();
    m.set(true);
    panel.plays[0]?.finish();
    m.set(false);
    const back = panel.plays[1];
    if (back) back.playState = "finished";
    m.set(true);
    expect(panel.inert).toBe(false);
    expect(panel.plays).toHaveLength(3);
    expect(back?.onfinish).toBeNull();
  });
  it("is gone at once when it was thrown down, or its button is not on the screen", () => {
    const thrown = make();
    thrown.m.set(true);
    thrown.panel.plays[0]?.finish();
    thrown.panel.dataset.flung = "";
    thrown.m.set(false);
    expect(thrown.panel.plays).toHaveLength(1);
    expect(thrown.gone).toHaveBeenCalledTimes(1);

    const hidden = make(element(0));
    hidden.m.set(true);
    hidden.m.set(false);
    expect(hidden.panel.plays).toHaveLength(0);
    expect(hidden.panel).toMatchObject({ inert: false, style: { display: "", animation: "" } });
    expect(hidden.gone).toHaveBeenCalledTimes(1);
  });
});
