import { beforeEach, describe, expect, it } from "vitest";
import { ROBOT_SIDES } from "../../config/robotFrames";
import { WEAR } from "../../config/wear";
import * as d from "./draft";

const s = d.draft,
  on = (): string => d.worn(s()).join();
beforeEach(() => {
  d.useDraft.setState({ liked: {} });
  d.begin(null);
});

describe("the wardrobe's draft", () => {
  it("dresses, steps back and forward, takes everything off", () => {
    d.toggle("tuxedo");
    expect(on()).toBe("tuxedo:black");
    d.toggle("jeans");
    d.toggle("hoodie");
    expect(on()).toBe("jeans:blue,hoodie:violet");
    d.paint("red");
    const red = d.nameOf(d.worn(s()));
    expect(red).toBe("Джинсы, синий; Худи, красный");
    d.step(-1);
    expect(d.nameOf(d.worn(s()))).not.toBe(red);
    d.step(1);
    expect(d.nameOf(d.worn(s()))).toBe(red);
    d.put([]);
    expect(d.nameOf(d.worn(s()))).toBe("без вещей");
    d.step(-1);
    d.toggle("headphones");
    expect(on()).toBe("jeans:blue,hoodie:red,headphones:black");
  });
  it("drops the steps ahead with a new choice, and makes none of the same", () => {
    d.toggle("tee");
    d.toggle("jeans");
    d.step(-1);
    expect(d.canRedo(s())).toBe(true);
    d.put(["tee:violet"]);
    expect(d.canRedo(s())).toBe(true); // (it is on already: nothing)
    d.toggle("cap");
    expect(d.canRedo(s())).toBe(false);
    expect(s().steps.map((l) => l.join())).toEqual(["", "tee:violet", "tee:violet,cap:red"]);
    d.step(-1);
    d.step(-1);
    d.step(-1);
    expect(s().at).toBe(0);
    expect(d.canUndo(s())).toBe(false);
  });
  it("shows the colours of the thing just put on, else the top's, else any", () => {
    d.toggle("hoodie");
    d.toggle("jeans");
    expect(s().painted).toBe("jeans");
    d.toggle("jeans");
    expect(s().painted).toBe("hoodie");
    d.toggle("jeans");
    d.toggle("cap");
    d.toggle("cap");
    expect(s().painted).toBe("hoodie");
    d.toggle("hoodie");
    expect(s().painted).toBe("jeans");
    d.toggle("jeans");
    expect(s().painted).toBe("");
    d.paint("red");
    expect(on()).toBe("");
  });
  it("remembers a thing's colour while the page lives", () => {
    d.toggle("hoodie");
    d.paint("sky");
    d.toggle("hoodie");
    d.toggle("hoodie");
    expect(on()).toBe("hoodie:sky");
    d.begin(null);
    d.toggle("hoodie");
    expect(on()).toBe("hoodie:sky");
    d.put(["hoodie:red"]);
    expect(d.colorOf(s(), WEAR.find((t) => t.id === "hoodie")!)).toBe("red");
  });
  it("turns round, either way", () => {
    const seen = [];
    for (let k = 0; k < 8; k++) {
      d.turn(-1);
      seen.push(ROBOT_SIDES[s().side]);
    }
    expect(seen).toEqual([...ROBOT_SIDES].reverse());
    d.turn(10);
    expect(ROBOT_SIDES[s().side]).toBe("right");
  });
  it("opens as the profile is kept, and shuts the names when the clothes change", () => {
    const kept = { first: "Арам", last: "Петросян", wear: ["jeans:grey"] };
    d.turn(3);
    d.openTab("head");
    d.begin(kept);
    expect([on(), s().side, s().tab, s().at, s().steps.length, s().painted]).toEqual(["jeans:grey", 0, "looks", 0, 1, "jeans"]);
    expect(s().liked.jeans).toBe("grey");
    d.nameIt(true);
    d.say({ last: "Только буквы" });
    d.put(["jeans:grey"]);
    expect(s().naming).toBe(true);
    d.toggle("tee");
    expect([s().naming, s().errors.last]).toEqual([false, ""]);
    d.forgetKept();
    expect([s().kept, on()]).toEqual([null, "jeans:grey,tee:violet"]);
  });
  it("has every thing on a shelf, once, and headings on the clothes only", () => {
    const all = d.TABS.flatMap(([id]) => d.shelfOf(id));
    expect(all.flatMap((p) => p.things.map((t) => t.id)).sort()).toEqual(WEAR.map((t) => t.id).sort());
    expect(all.map((p) => p.heading).filter(Boolean)).toEqual(["Верх", "Низ", "Обувь"]);
    expect(d.TABS.map((t) => t[1])).toEqual(["Образы", "Одежда", "Аксессуары", "Голова", "Украшения"]);
  });
});
