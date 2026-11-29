import { random } from '../utils';

/**
 * A TypeScript model of the sort program as Exercises 5-14 to 5-17 extend
 * it, used to work out the expected output of generated tests. The suite
 * checks each main.c agrees with it.
 */

/** One sort key: the options, and the field they apply to (none: the whole line). */
export type SortKey = {
  /** Fields are runs of non-blanks, numbered from 1. */
  field?: number;
  /** -n: compare as numbers. */
  numeric?: boolean;
  /** -r: decreasing order. */
  reverse?: boolean;
  /** -f: upper and lower case compare equal. */
  fold?: boolean;
  /** -d: only letters, digits and blanks count. */
  dir?: boolean;
};

/** C's atof on the kind of text these tests use: a number at the start, else 0. */
const atof = (text: string): number =>
  Number(/^[ \t]*[+-]?(?:\d+\.?\d*|\.\d+)/.exec(text)?.[0] ?? 0);

/** Field n of a line, or all of it; empty if the line has fewer fields. */
const fieldOf = (line: string, n: number | undefined): string =>
  n === undefined ? line : (line.split(/[ \t]+/).filter(Boolean)[n - 1] ?? '');

function compareBy(a: string, b: string, key: SortKey): number {
  let x = fieldOf(a, key.field);
  let y = fieldOf(b, key.field);
  let order: number;

  if (key.numeric) {
    order = atof(x) - atof(y);
  } else {
    if (key.dir) {
      x = x.replace(/[^A-Za-z0-9 \t]/g, '');
      y = y.replace(/[^A-Za-z0-9 \t]/g, '');
    }
    if (key.fold) {
      x = x.toLowerCase();
      y = y.toLowerCase();
    }
    // As strcmp: character by character, by character code.
    order = x < y ? -1 : x > y ? 1 : 0;
  }

  return key.reverse ? -order : order;
}

/** Compares two lines key by key, or whole, as strcmp does, with no keys. */
export function compareLines(a: string, b: string, keys: SortKey[]): number {
  for (const key of keys.length ? keys : [{}]) {
    const order = compareBy(a, b, key);
    if (order !== 0) return order;
  }
  return 0;
}

/**
 * The lines with any left out that compare equal to an earlier, different
 * line. Quicksort may leave such lines in either order, so a test mustn't
 * hold two of them.
 */
export function withoutTies(lines: string[], keys: SortKey[]): string[] {
  const kept: string[] = [];

  for (const line of lines) {
    if (kept.every((k) => k === line || compareLines(k, line, keys) !== 0)) {
      kept.push(line);
    }
  }

  return kept;
}

/** The program's input and output for these lines and keys. */
export function sortTest(lines: string[], keys: SortKey[]) {
  const input = withoutTies(lines, keys);

  return {
    stdin: input.map((line) => `${line}\n`).join(''),
    expectedStdout: [...input]
      .sort((a, b) => compareLines(a, b, keys))
      .map((line) => `${line}\n`)
      .join(''),
  };
}

/** `count` random lines, each up to `maxLength` characters of `alphabet`. */
export function randomLines(
  seed: number,
  alphabet: string,
  count = 12,
  maxLength = 4,
): string[] {
  const r = random(seed);

  return Array.from({ length: count }, () =>
    r.text(alphabet, r.between(1, maxLength)),
  );
}

/** `count` random numbers as text: whole, negative, with fractions. */
export function randomNumbers(seed: number, count = 12): string[] {
  const r = random(seed);

  return Array.from({ length: count }, () =>
    r.pick([
      () => `${r.below(200)}`,
      () => `-${r.below(50)}`,
      () => `${r.below(20)}.${r.between(1, 9)}`,
      () => `-${r.below(5)}.${r.between(1, 99)}`,
      () => `.${r.between(1, 9)}`,
    ])(),
  );
}
