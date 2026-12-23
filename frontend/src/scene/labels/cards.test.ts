import { afterEach, describe, expect, it } from "vitest";
import { cardSlots } from "../../view/cards";
import { focusBox, focusRoom, unfocus } from "../../view/focus";
import { screen } from "../../view/screen";
import { CARD_TIME, cardOf, dropCards, placeCard, tickCards } from "./cards";

const HALF = CARD_TIME / 2,
  HUE = "#ff0000";
/** ui/ has laid it out */
const laid = (room: string): void => void Object.assign(cardOf(room)!, { w: 240, h: 160 });
afterEach(() => {
  dropCards();
  unfocus();
  focusBox.on = false;
});

describe("the rooms' cards", () => {
  it("waits for its size, opens, shuts and is gone", () => {
    expect(tickCards("A", HUE, HALF, false)).toBe(true);
    expect(tickCards("A", HUE, HALF, false)).toBe(false);
    expect(cardOf("A")).toMatchObject({ room: "A", hue: HUE, e: 0 });
    laid("A");
    tickCards("A", HUE, HALF, false);
    expect(cardOf("A")!.e).toBeCloseTo(0.5);
    tickCards("A", HUE, 1, false);
    expect(cardOf("A")!.e).toBe(1);
    expect(tickCards(null, "", HALF, false)).toBe(false);
    expect(cardOf("A")!.e).toBeCloseTo(0.5);
    expect(tickCards(null, "", HALF, false)).toBe(true);
    expect(cardOf("A")).toBeNull();
  });
  it("one shuts while another opens; motion reduced: at once", () => {
    tickCards("A", HUE, 0, false);
    laid("A");
    tickCards("A", HUE, 1, false);
    tickCards("B", HUE, HALF, false);
    expect(cardOf("A")!.e).toBeCloseTo(0.5);
    laid("B");
    tickCards("B", HUE, 0.001, true);
    expect(cardOf("A")).toBeNull();
    expect(cardOf("B")!.e).toBe(1);
  });
  it("more at once than there are slots: the one most shut gives way", () => {
    for (const room of ["A", "B", "C", "D"]) {
      tickCards(room, HUE, 0, false);
      laid(room);
      tickCards(room, HUE, 1, false);
      if (room !== "D") tickCards(null, "", 0.001, false);
      if (cardOf(room)) laid(room);
    }
    tickCards("E", HUE, 0, false);
    expect(cardOf("E")).not.toBeNull();
    expect(cardSlots.filter((c) => c.room).length).toBeLessThanOrEqual(4);
  });
  it("not in the picture: off; the room looked at: beside it", () => {
    Object.assign(screen, { W: 1600, H: 900, hud: 76 });
    tickCards("A", HUE, 0, false);
    laid("A");
    tickCards("A", HUE, 1, false);
    const c = cardOf("A")!;
    expect(c.on).toBe(false);
    placeCard(c, 750, 300, 100, 20, 800);
    expect(c).toMatchObject({ on: true, px: 750, py: 300, pw: 100, ph: 20, x: 680, y: 296 });
    focusRoom("A", 1);
    Object.assign(focusBox, { on: true, x0: 400, y0: 200, x1: 600, y1: 400 });
    placeCard(c, 750, 300, 100, 20, 800);
    expect(c).toMatchObject({ x: 618, y: 220 });
  });
});
