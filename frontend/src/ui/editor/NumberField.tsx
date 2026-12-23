import { useEffect, useLayoutEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { editor, type EditorField } from "../../view/editor";

interface NumberFieldProps {
  label: string;
  field: EditorField;
  /** undefined: not set, the type's own number stands in the placeholder */
  value: number | undefined;
  step?: number;
  placeholder?: number;
}

/**
 * A number of the item chosen. It is taken when the field is done with (the browser's own "change": Enter, the focus
 * gone, the field's arrows), not at every key: each time makes the floor anew. A wrong one: the field goes back.
 */
export function NumberField({ label, field, value, step = 0.05, placeholder }: NumberFieldProps) {
  const input = useRef<HTMLInputElement>(null),
    text = value === undefined ? "" : String(value),
    shown = useRef(text);
  useLayoutEffect(() => {
    const el = input.current;
    shown.current = text;
    // (the default too, React leaves a focused number's alone: what differs from it is typed and not taken, useEditorKeys)
    if (el) el.value = el.defaultValue = text;
  }, [text]);
  useEffect(() => {
    const el = input.current;
    if (!el) return;
    const done = (): void => {
      flushSync(() => editor.setField(field, el.value));
      el.value = shown.current;
    };
    el.addEventListener("change", done);
    return () => el.removeEventListener("change", done);
  }, [field]);
  return (
    <label>
      <span>{label}</span>
      <input
        ref={input}
        type="number"
        step={step}
        defaultValue={text}
        placeholder={placeholder === undefined ? "" : String(placeholder)}
        aria-label={label}
      />
    </label>
  );
}
