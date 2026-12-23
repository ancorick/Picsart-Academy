import { afterEach, describe, expect, it, vi } from "vitest";
import { shareOrCopy } from "./share";

const LINK = "https://x.test/?room=Hall";
/** A phone or a computer, what its Share and its clipboard answer. */
function device(phone: boolean, share: (() => Promise<void>) | undefined, write: () => Promise<void> = async () => {}) {
  const shared = share && vi.fn(share),
    writeText = vi.fn(write);
  vi.stubGlobal("matchMedia", () => ({ matches: phone }));
  vi.stubGlobal("navigator", { share: shared, clipboard: { writeText } });
  vi.stubGlobal("document", { title: "Карта" });
  return { shared, writeText };
}
afterEach(() => vi.unstubAllGlobals());

describe("the link button", () => {
  it("gives a phone's Share the link, under the page's name where no other is given", async () => {
    const { shared, writeText } = device(true, async () => {});
    expect(await shareOrCopy(LINK)).toBe("shared");
    expect(shared).toHaveBeenCalledWith({ title: "Карта", url: LINK });
    expect(await shareOrCopy(LINK, "Hall · Picsart Academy")).toBe("shared");
    expect(shared).toHaveBeenLastCalledWith({ title: "Hall · Picsart Academy", url: LINK });
    expect(writeText).not.toHaveBeenCalled();
  });
  it("copies nothing when the Share was shut, copies when it would not open", async () => {
    const shut = device(true, () => Promise.reject(new DOMException("", "AbortError")));
    expect(await shareOrCopy(LINK)).toBe("cancelled");
    expect(shut.writeText).not.toHaveBeenCalled();
    const broken = device(true, () => Promise.reject(new DOMException("", "NotAllowedError")));
    expect(await shareOrCopy(LINK)).toBe("copied");
    expect(broken.writeText).toHaveBeenCalledWith(LINK);
  });
  it("copies on a computer and where there is no Share, and says so when it could not", async () => {
    const computer = device(false, async () => {});
    expect(await shareOrCopy(LINK)).toBe("copied");
    expect(computer.shared).not.toHaveBeenCalled();
    device(true, undefined);
    expect(await shareOrCopy(LINK)).toBe("copied");
    device(false, undefined, () => Promise.reject(new Error("blocked")));
    expect(await shareOrCopy(LINK)).toBe("failed");
  });
});
