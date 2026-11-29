import { ExerciseSource } from '../../../models/exercise';
import { random } from '../../utils';
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

// Word number i (a letter-only name) appears i times, for i from 1 to 40,
// all mixed together.
const name = (i: number) =>
  'w' +
  String.fromCharCode(97 + Math.floor(i / 26)) +
  String.fromCharCode(97 + (i % 26));
const MANY = Array.from({ length: 40 }, (_, i) => i + 1);
const MIXED = Array.from({ length: 40 }, (_, round) =>
  MANY.filter((i) => i > round).map(name),
).flat();

/** What the program prints: each word with its count, most frequent first. */
function frequencies(text: string): string {
  const counts = new Map<string, number>();

  for (const word of text.toLowerCase().match(/[a-z]+/g) ?? []) {
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }

  return [...counts]
    .sort(([a, m], [b, n]) => n - m || (a < b ? -1 : 1))
    .map(([word, count]) => `${count} ${word}\n`)
    .join('');
}

/**
 * About two dozen words drawn from eight, in mixed case, so several end
 * up with the same count; blanks, newlines, digits and punctuation part
 * them.
 */
function stress(seed: number) {
  const r = random(seed);
  const words = ['a', 'ab', 'abc', 'b', 'Ba', 'AB', 'c', 'cab'];
  const stdin =
    Array.from(
      { length: r.between(18, 26) },
      () => r.pick(words) + r.pick([' ', ' ', '\n', '-', '7', ', ']),
    ).join('') + (r.oneIn(2) ? '\n' : 'z');

  return { stdin, expectedStdout: frequencies(stdin) };
}

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Print the distinct words in the input, most frequent first, each preceded by its count. K&R exercise 6-4, solved and tested in your browser.',
  description,
  solution,
  tests: [
    // Empty input.
    { id: '71fb51e9', expectedStdout: '' },
    // The most frequent word first.
    { id: 'ba818d71', stdin: 'b a b\n', expectedStdout: '2 b\n1 a\n' },
    // Equal counts in alphabetical order.
    { id: '6686f4a9', stdin: 'c b a\n', expectedStdout: '1 a\n1 b\n1 c\n' },
    // Ties within ties.
    { id: '22f6ec62', stdin: 'b b a a c\n', expectedStdout: '2 a\n2 b\n1 c\n' },
    // Upper and lower case are the same word.
    {
      id: 'e181cc5a',
      stdin: 'The the THE cat\n',
      expectedStdout: '3 the\n1 cat\n',
    },
    // Words across lines.
    {
      id: 'd5b118a8',
      stdin: 'x y\ny\nz y x\n',
      expectedStdout: '3 y\n2 x\n1 z\n',
    },
    // Punctuation and digits separate words.
    {
      id: '15df805e',
      stdin: "don't stop, 2stop\n",
      expectedStdout: '2 stop\n1 don\n1 t\n',
    },
    // No words at all.
    { id: '8c32168c', stdin: '... 123 !!!\n', expectedStdout: '' },
    // A last line with no newline.
    { id: 'f9095aa1', stdin: 'a a', expectedStdout: '2 a\n' },
    // 40 words with 40 different counts, mixed together.
    {
      id: '05770531',
      stdin: MIXED.join(' ') + '\n',
      expectedStdout: [...MANY]
        .reverse()
        .map((i) => `${i} ${name(i)}\n`)
        .join(''),
    },
    // Counts of two digits sort as numbers, not as text.
    {
      id: '6b0e4d91',
      stdin: 'x '.repeat(10) + 'y '.repeat(9) + 'z '.repeat(100) + '\n',
      expectedStdout: '100 z\n10 x\n9 y\n',
    },
    // Random words.
    { id: 'c7a52f38', ...stress(6041) },
    { id: '1d93e6b0', ...stress(6042) },
    { id: '80f4c7a5', ...stress(6043) },
  ],
};
