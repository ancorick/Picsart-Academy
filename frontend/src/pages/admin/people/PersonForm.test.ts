import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Meta, Person } from "../../../events/api/types";
import { PersonForm } from "./PersonForm";
import { draftOf, ofSchedule } from "./person";

const meta: Meta = {
  kinds: { staff: "Персонал", teacher: "Учитель", student: "Студент" },
  roles: { hr: "HR" },
  demo: false,
};
const from = (source: string): Person => ({
  id: "p",
  name: "Ани",
  kind: "teacher",
  role: "teacher",
  floor: 1,
  email: "",
  note: "",
  active: true,
  source,
  externalId: null,
  updatedAt: "",
});
const nothing = (): void => {};
const form = (p: Person | null): string =>
  renderToStaticMarkup(
    createElement(PersonForm, {
      hidden: false,
      title: "",
      fixed: ofSchedule(p),
      draft: draftOf(p, "staff", meta),
      meta,
      error: "",
      opening: 1,
      onChange: nothing,
      onSave: nothing,
      onCancel: nothing,
    }),
  );
const disabled = (html: string): string[] =>
  (html.match(/<(input|select)[^>]*>/g) ?? [])
    .filter(tag => tag.includes("disabled"))
    .map(tag => /name="(\w+)"/.exec(tag)?.[1] ?? "");
const HINT = "Имя и тип берутся из расписания Академии";

describe("the person's form", () => {
  it("a teacher of the schedule: the name and the kind are not to be changed, and it says why", () => {
    const html = form(from("classrooms"));
    expect(disabled(html)).toEqual(["name", "kind"]);
    expect(html).toContain(HINT);
  });
  it("everybody else, somebody new: all of it is", () => {
    for (const p of [from("manual"), from("api"), null]) {
      expect(disabled(form(p))).toEqual([]);
      expect(form(p)).not.toContain(HINT);
    }
  });
});
