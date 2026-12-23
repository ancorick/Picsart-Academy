// So many times in so long from one place, and no more till the time is over. Kept in this process only: where the
// service is started many times over, each has a count of its own.
export interface Limit {
  over(key: string): boolean;
  count(key: string): void;
  forget(key: string): void;
}
export function limit(most: number, ms: number): Limit {
  const came = new Map<string, { n: number; until: number }>();
  const now = (key: string) => {
    const t = came.get(key);
    return t && t.until > Date.now() ? t : null;
  };
  return {
    over: key => (now(key)?.n ?? 0) >= most,
    count(key) {
      const t = now(key);
      if (t) t.n++;
      else came.set(key, { n: 1, until: Date.now() + ms });
      // (the list does not grow for good)
      if (came.size > 5000) for (const [k, v] of came) if (v.until <= Date.now()) came.delete(k);
    },
    forget: key => void came.delete(key),
  };
}
