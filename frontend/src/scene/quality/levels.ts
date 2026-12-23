// What the levels of quality differ in: this table and nothing else, the scene reads its fields.
import type { QualityLevel } from "../../view/quality";

export interface QualityProfile {
  /** device px for one CSS px at most */
  readonly maxDpr: number;
  /** the glow and the pass it is made in: whole size, half size, none (then the scene is drawn straight to the canvas) */
  readonly glow: "full" | "half" | "off";
  /** the side of the shadow map; 0: no shadows but the painted ones */
  readonly shadowMap: number;
  /** how soft their edge is, points of that map */
  readonly shadowRadius: number;
  /** the share of the snowflakes */
  readonly snow: number;
  /** MSAA in the pass's buffer; without the pass the canvas smooths by itself */
  readonly samples: number;
}
export const QUALITY: Readonly<Record<QualityLevel, QualityProfile>> = {
  high: { maxDpr: 2, glow: "full", shadowMap: 4096, shadowRadius: 2.2, snow: 1, samples: 4 },
  medium: { maxDpr: 2, glow: "half", shadowMap: 2048, shadowRadius: 1.2, snow: 1, samples: 4 },
  low: { maxDpr: 1.5, glow: "off", shadowMap: 0, shadowRadius: 1, snow: 0, samples: 0 },
};

/** Auto goes a step at a time. */
export const lowerLevel = (level: QualityLevel): QualityLevel => (level === "high" ? "medium" : "low");
export const higherLevel = (level: QualityLevel): QualityLevel => (level === "low" ? "medium" : "high");
