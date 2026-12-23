import type { ComponentProps } from "react";

export const ICONS = {
  turnLeft: "M4 4.5v4h4M4.6 8.5A6.2 6.2 0 1 1 4 12",
  turnRight: "M16 4.5v4h-4M15.4 8.5A6.2 6.2 0 1 0 16 12",
  strip: "M8.2 5.2A1.8 1.8 0 1 1 10 7v1.2l6.9 4.9c.9.6.4 1.9-.6 1.9H3.7c-1 0-1.5-1.3-.6-1.9L10 8.2",
  undo: "M7 4 3.5 7.5 7 11M4 7.5h8a4 4 0 0 1 0 8H8",
  redo: "M13 4l3.5 3.5L13 11M16 7.5H8a4 4 0 0 0 0 8h4",
  shut: "m5 5 10 10M15 5 5 15",
  plus: "M10 4.5v11M4.5 10h11",
  pencil: "m12.5 4.5 3 3L7 16H4v-3z",
} as const;

export function Icon({ d, size = 20 }: { d: string; size?: number }) {
  return (
    <svg
      viewBox="0 0 20 20"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}
/** A round button that is its icon alone; its name is said and shown when it is pointed at. */
export function IconButton({ name, d, className = "", ...rest }: { name: string; d: string } & Omit<ComponentProps<"button">, "name" | "type">) {
  return (
    <button type="button" className={`wd-icon ${className}`.trim()} aria-label={name} title={name} {...rest}>
      <Icon d={d} />
    </button>
  );
}
