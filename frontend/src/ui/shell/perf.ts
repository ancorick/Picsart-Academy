// The words of the frames' counter (?perf): the last second's frames as the browser gives them.
import { tr } from "../../config/lang";
export interface PerfFacts {
  /** ms between the frames of the last second, in their order */
  gaps: readonly number[];
  /** ms from the first of them to now, its own gap in it */
  span: number;
  level: "high" | "medium" | "low";
  auto: boolean;
  /** the canvas, its own pixels; 0: no map */
  width: number;
  height: number;
  dpr: number;
  /** the page's work on a frame and the graphics card's, ms (view/frameStats.ts); cpu 0: not measured yet */
  cpu: number;
  gpu: number | null;
}
const LEVEL = { high: tr("высокое"), medium: tr("среднее"), low: tr("низкое") } as const;

export function perfText(f: PerfFacts): string {
  const ms = [...f.gaps].sort((a, b) => a - b),
    one = (v: number | undefined): string => (v ?? 0).toFixed(1);
  return [
    tr("{0} кадров/с", Math.round((ms.length * 1000) / f.span)),
    tr("кадр {0} мс, худший {1} мс", one(ms[ms.length >> 1]), one(ms.at(-1))),
    tr("{0} качество ({1})", LEVEL[f.level], f.auto ? tr("авто") : tr("выбрано")),
    tr("холст {0}×{1}, экран ×{2}", f.width, f.height, f.dpr.toFixed(2).replace(/\.?0+$/, "")),
    ...(f.cpu > 0 ? [tr("работа {0} мс{1}", one(f.cpu), f.gpu === null ? "" : `, ${tr("видеокарта {0} мс", one(f.gpu))}`)] : []),
  ].join("\n");
}
