import { formatG } from '../4/calculator';

/**
 * A model of the minscanf exercise (7-4): what the program prints when it
 * calls scanf with one format over and over until a call doesn't assign
 * exactly one value. The suite checks main.c, which hands each conversion
 * to the C library, agrees with it.
 *
 * It models the well-behaved cases only: the tests keep away from input
 * the C library handles in its own way, such as a sign with no digits.
 */

const isSpace = (c: string | undefined): boolean =>
  c !== undefined && /\s/.test(c);

/** The longest thing at the start of `text` that a conversion accepts. */
const PATTERNS: Record<string, RegExp> = {
  d: /^[+-]?\d+/,
  o: /^[+-]?[0-7]+/,
  x: /^[+-]?(?:0[xX])?[0-9a-fA-F]+/,
  f: /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/,
  s: /^\S+/,
};

/** One call: the line printed for the value it assigned, if it did. */
function scanOnce(
  format: string,
  input: string,
  start: number,
): { printed: string | null; pos: number } {
  let pos = start;
  let printed: string | null = null;

  for (let i = 0; i < format.length; i++) {
    const f = format[i];

    if (isSpace(f)) {
      while (isSpace(input[pos])) pos++;
      continue;
    }

    if (f !== '%' || format[i + 1] === '%') {
      if (f === '%') i++;
      // Any other character has to be there, itself.
      if (input[pos] !== format[i]) break;
      pos++;
      continue;
    }

    const [, digits, conversion] = /^%(\d*)(.)/.exec(format.slice(i))!;
    const width = digits ? Number(digits) : Infinity;
    i += digits.length + 1;

    if (conversion === 'c') {
      const count = digits ? Number(digits) : 1;
      if (pos + count > input.length) break;
      printed = `[${input.slice(pos, pos + count)}]`;
      pos += count;
      continue;
    }

    while (isSpace(input[pos])) pos++;
    const match = PATTERNS[conversion].exec(input.slice(pos, pos + width));
    if (!match) break;
    pos += match[0].length;

    printed =
      conversion === 's'
        ? match[0]
        : conversion === 'd'
          ? String(Number(match[0]) | 0)
          : conversion === 'f'
            ? // Into a float, so only single precision survives.
              formatG(Math.fround(Number(match[0])), 6)
            : String(
                parseInt(
                  match[0].replace(/0[xX]/, ''),
                  conversion === 'x' ? 16 : 8,
                ) >>> 0,
              );
  }

  return { printed, pos };
}

/** Everything the program prints for this format and input. */
export function minscanfOutput(format: string, input: string): string {
  let output = '';
  let pos = 0;

  for (;;) {
    const { printed, pos: next } = scanOnce(format, input, pos);
    // Not exactly one value, or (so the model always stops) no progress.
    if (printed === null || next === pos) return output;
    output += `${printed}\n`;
    pos = next;
  }
}
