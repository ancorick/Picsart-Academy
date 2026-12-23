/** The generator of all the models: the same numbers for the same seed. The order of the calls is a part of a model. */
export function seeded(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
