/** Helpers for building test data in the exercises' `exercise.ts` files. */

/**
 * A seeded random number generator (mulberry32). Each call of the function
 * it returns gives the next 32-bit unsigned value.
 *
 * Use this rather than Math.random, so a test is the same input on every
 * build: results are saved against a test's id.
 */
export function seededRandom(seed: number): () => number {
  let state = seed;

  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
}

/** Joins values into text, one per line, each line ending in a newline. */
export function lines(values: readonly (string | number)[]): string {
  return values.map((value) => `${value}\n`).join('');
}

/**
 * A seeded generator with the handful of draws test inputs are built from.
 * Give each generated test its own seed, so editing one doesn't shift the
 * others.
 */
export function random(seed: number) {
  const next = seededRandom(seed);
  /** A whole number from 0 up to, not including, n. */
  const below = (n: number): number => next() % n;
  /** A whole number from min to max, both included. */
  const between = (min: number, max: number): number =>
    min + below(max - min + 1);
  const pick = <T>(values: ArrayLike<T>): T => values[below(values.length)];

  return {
    next,
    below,
    between,
    pick,
    /** True one time in n. */
    oneIn: (n: number): boolean => below(n) === 0,
    /** `length` characters, each drawn from `alphabet`. */
    text: (alphabet: string, length: number): string =>
      Array.from({ length }, () => pick(alphabet)).join(''),
    /** The values in a random order. */
    shuffle: <T>(values: readonly T[]): T[] => {
      const shuffled = [...values];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = below(i + 1);
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      return shuffled;
    },
  };
}
