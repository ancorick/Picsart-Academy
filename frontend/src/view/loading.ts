// What the loading card waits for: plain counters. Whoever loads or builds something for the first picture counts it here,
// ui/boot.ts reads them every frame.
export const loading = {
  asked: 0,
  done: 0,
  /** whole frames the map has drawn (scene/picture/Picture) */
  frames: 0,
};
/** Counts it in; what failed is done too: the map opens without it. Gives the same promise back. */
export function counted<T>(promise: Promise<T>): Promise<T> {
  loading.asked++;
  const done = (): void => void loading.done++;
  promise.then(done, done);
  return promise;
}
