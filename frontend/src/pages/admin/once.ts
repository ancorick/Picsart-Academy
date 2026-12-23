/** Work that must not be sent twice by a double press: asked for again under the same key while it runs, it is dropped. */
export function makeOnce(): (key: string, work: () => Promise<void>) => Promise<void> {
  const running = new Set<string>();
  return async (key, work) => {
    if (running.has(key)) return;
    running.add(key);
    try {
      await work();
    } finally {
      running.delete(key);
    }
  };
}
