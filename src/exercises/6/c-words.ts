import { random } from '../utils';

/**
 * A model of the chapter 6 exercises' better getword, and a generator of
 * C-like text to try it on. The suite checks each main.c agrees with it.
 */

export const KEYWORDS = [
  'auto', 'break', 'case', 'char', 'const', 'continue', 'default', 'do',
  'double', 'else', 'enum', 'extern', 'float', 'for', 'goto', 'if', 'int',
  'long', 'register', 'return', 'short', 'signed', 'sizeof', 'static',
  'struct', 'switch', 'typedef', 'union', 'unsigned', 'void', 'volatile',
  'while',
]; // prettier-ignore

/**
 * The words in a C program, in order: a letter or underscore, then any
 * letters, digits and underscores. Those inside string and character
 * constants, comments and preprocessor control lines aren't words, nor are
 * the letters in a number.
 */
export function wordsIn(source: string): string[] {
  const found: string[] = [];
  const end = source.length;
  let lineStart = true; // only blanks so far on this line
  let i = 0;

  while (i < end) {
    const c = source[i];

    if (c === '\n') {
      lineStart = true;
      i++;
    } else if (/\s/.test(c)) {
      i++;
    } else if (c === '#' && lineStart) {
      while (i < end && source[i] !== '\n') i++;
    } else if (c === '"' || c === "'") {
      lineStart = false;
      for (i++; i < end && source[i] !== c; i++) {
        if (source[i] === '\\') i++; // the escaped character
      }
      i++;
    } else if (c === '/' && source[i + 1] === '*') {
      lineStart = false;
      const close = source.indexOf('*/', i + 2);
      i = close < 0 ? end : close + 2;
    } else if (/[0-9]/.test(c)) {
      lineStart = false;
      while (i < end && /[A-Za-z0-9_.]/.test(source[i])) i++;
    } else if (/[A-Za-z_]/.test(c)) {
      lineStart = false;
      const start = i;
      while (i < end && /[A-Za-z0-9_]/.test(source[i])) i++;
      found.push(source.slice(start, i));
    } else {
      lineStart = false;
      i++;
    }
  }

  return found;
}

/**
 * Six lines of C-like text built from `names` and everything getword has
 * to see past: strings (with escaped quotes), character constants,
 * comments (with stars, slashes and quotes inside, some over two lines),
 * numbers with letters in them, and control lines. Tokens are sometimes
 * packed together with no blank between, so a word ends at a quote, a
 * slash or a digit as often as at a blank.
 */
export function randomC(seed: number, names: readonly string[]): string {
  const r = random(seed);
  const name = () => r.pick(names);
  const token = (): string =>
    r.pick([
      name,
      name,
      name,
      () => `"${name()} \\" ${name()}"`,
      () => `"/* ${name()} */"`,
      () => r.pick(["'\"'", "'\\''", "'a'", "'/'"]),
      () =>
        `/* ${name()} * / ${name()} "${r.oneIn(3) ? '\n' : ' '}${name()} **/`,
      () => r.pick(['0x1F', '1e5', '42', '3.5f']) + (r.oneIn(3) ? name() : ''),
      () => r.pick([';', '=', '(', ')', '+', '/', '{', ',', '# ']),
    ])();

  return (
    Array.from({ length: 6 }, () =>
      r.oneIn(4)
        ? `${r.pick(['', '  '])}#${r.pick(['define', 'if', 'include'])} ${name()} ${name()}`
        : Array.from({ length: r.between(4, 8) }, token)
            .map((text) => text + r.pick(['', ' ', ' ']))
            .join(''),
    ).join('\n') + (r.oneIn(2) ? '\n' : '')
  );
}
