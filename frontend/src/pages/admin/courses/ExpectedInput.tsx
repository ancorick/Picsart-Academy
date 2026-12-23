import { tr } from "../../../config/lang";
import { useEffect, useRef } from "react";
import type { Course } from "../../../events/api/types";
import { useNativeChange } from "../hooks";
import { api } from "../session";
import { told } from "../tell";

/** How many students a group has. The field keeps itself (saved when it is left, not at every key); a new answer is put
 *  into it unless the cursor is there. */
export function ExpectedInput({ course, onSaved }: { course: Course; onSaved(): Promise<void> }) {
  const field = useRef<HTMLInputElement>(null),
    /** left with what is no number */
    bad = useRef(false);
  useEffect(() => {
    const el = field.current;
    if (el && el !== document.activeElement) el.value = String(course.expected ?? "");
  }, [course]);
  function save(el: HTMLInputElement): void {
    // ("1e", "-": the browser gives "" for what is no number, and "" would take the number away)
    bad.current = el.validity.badInput;
    if (bad.current) el.reportValidity();
    else told(api.setExpected(course.key, el.value === "" ? null : +el.value).then(onSaved));
  }
  useNativeChange(field, save);
  return (
    <input
      ref={field}
      type="number"
      min={0}
      max={1000}
      defaultValue={course.expected ?? ""}
      placeholder={course.enrolled ? String(course.enrolled) : "—"}
      title={tr("Сколько студентов в группе (пусто: по списку)")}
      // (what is no number emptied after that: "" was and "" is, no "change" of the browser's)
      onBlur={e => {
        if (bad.current && !e.currentTarget.validity.badInput) save(e.currentTarget);
      }}
    />
  );
}
