// The words of the frames' counter (?perf): the last second's frames as the browser gives them.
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
const LEVEL = { high: "высокое", medium: "среднее", low: "низкое" } as const;

export function perfText(f: PerfFacts): string {
  const ms = [...f.gaps].sort((a, b) => a - b),
    one = (v: number | undefined): string => (v ?? 0).toFixed(1);
  return [
    `${Math.round((ms.length * 1000) / f.span)} кадров/с`,
    `кадр ${one(ms[ms.length >> 1])} мс, худший ${one(ms.at(-1))} мс`,
    `${LEVEL[f.level]} качество (${f.auto ? "авто" : "выбрано"})`,
    `холст ${f.width}×${f.height}, экран ×${f.dpr.toFixed(2).replace(/\.?0+$/, "")}`,
    ...(f.cpu > 0 ? [`работа ${one(f.cpu)} мс${f.gpu === null ? "" : `, видеокарта ${one(f.gpu)} мс`}`] : []),
  ].join("\n");
}
