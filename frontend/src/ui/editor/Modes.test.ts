import { expect, it, vi } from "vitest";
import { useEditor } from "../../view/editor";
import { chooseType } from "./Modes";

it("a type chosen: the list lets the focus go, the keys are the item's again", () => {
  const list = { value: "bench", blur: vi.fn() };
  chooseType(list);
  expect(useEditor.getState().floors[1].type).toBe("bench");
  expect(list.blur).toHaveBeenCalledOnce();
});
