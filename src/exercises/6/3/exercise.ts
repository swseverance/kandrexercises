import { ExerciseSource } from '../../../models/exercise';
import { random } from '../../utils';
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

// 800 different three-letter words from "aaa" on, in alphabetical order,
// avoiding noise words.
const NOISE = new Set(['and', 'the']);
const WORDS = Array.from({ length: 900 }, (_, i) =>
  [26 * 26, 26, 1]
    .map((place) => String.fromCharCode(97 + (Math.floor(i / place) % 26)))
    .join(''),
)
  .filter((word) => !NOISE.has(word))
  .slice(0, 800);

const NOISE_WORDS = 'a an and in is it of or the to'.split(' ');

/** What the program prints: each word, and the lines it's on. */
function crossReference(text: string): string {
  const lines = new Map<string, number[]>();

  text.split('\n').forEach((line, i) => {
    for (const word of line.toLowerCase().match(/[a-z]+/g) ?? []) {
      const seen = lines.get(word) ?? [];
      if (seen.at(-1) !== i + 1) lines.set(word, [...seen, i + 1]);
    }
  });

  return [...lines.keys()]
    .filter((word) => !NOISE_WORDS.includes(word))
    .sort()
    .map((word) => `${word} ${lines.get(word)!.join(' ')}\n`)
    .join('');
}

/**
 * Seven short lines from a handful of words in mixed case, half of them
 * noise words or words that start like one, split by blanks, digits and
 * punctuation. Some lines are blank, and words end lines as often as not.
 */
function stress(seed: number) {
  const r = random(seed);
  const words = ['an', 'ant', 'The', 'then', 'to', 'toe', 'IT', 'item', 'ox'];
  const stdin =
    Array.from({ length: 7 }, () =>
      r.oneIn(5)
        ? ''
        : Array.from(
            { length: r.between(1, 5) },
            () => r.pick(words) + r.pick([' ', ' ', '-', '2', ', ', '']),
          ).join(''),
    ).join('\n') + (r.oneIn(2) ? '\n' : '');

  return { stdin, expectedStdout: crossReference(stdin) };
}

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Print each word in a document with the numbers of the lines it is on, leaving out noise words. K&R exercise 6-3, solved and tested in your browser.',
  description,
  solution,
  tests: [
    // Empty input.
    { id: '7110f74d', expectedStdout: '' },
    // One line.
    {
      id: '8ed9c7af',
      stdin: 'hello world\n',
      expectedStdout: 'hello 1\nworld 1\n',
    },
    // Several lines.
    {
      id: '7d1b7c9c',
      stdin: 'apple banana\nbanana cherry\napple\n',
      expectedStdout: 'apple 1 3\nbanana 1 2\ncherry 2\n',
    },
    // A word twice on one line is listed once.
    {
      id: '2318f88b',
      stdin: 'go go go\nstop go\n',
      expectedStdout: 'go 1 2\nstop 2\n',
    },
    // Upper and lower case are the same word.
    {
      id: '08dcc211',
      stdin: 'Apple apple\nAPPLE\n',
      expectedStdout: 'apple 1 2\n',
    },
    // Noise words are left out, in any case.
    {
      id: 'ecfa5002',
      stdin: 'The cat and the hat\nA an IN of Or to Is it\n',
      expectedStdout: 'cat 1\nhat 1\n',
    },
    // Words that start like noise words aren't noise.
    {
      id: 'e0f9dd56',
      stdin: 'then andes there\n',
      expectedStdout: 'andes 1\nthen 1\nthere 1\n',
    },
    // Punctuation and digits separate words.
    {
      id: '4bafc6c2',
      stdin: 'end-of-line, 42nd!\n',
      expectedStdout: 'end 1\nline 1\nnd 1\n',
    },
    // Blank lines still count.
    { id: 'e65759b7', stdin: 'x\n\n\ny\n', expectedStdout: 'x 1\ny 4\n' },
    // A word comes after its prefixes.
    {
      id: 'ec8ef92b',
      stdin: 'card car cart\n',
      expectedStdout: 'car 1\ncard 1\ncart 1\n',
    },
    // A noise word at the end of a line still ends the line.
    {
      id: '5d2c8e07',
      stdin: 'cat the\nhat and\n\nbat\n',
      expectedStdout: 'bat 4\ncat 1\nhat 2\n',
    },
    // Lines that end in punctuation, a digit and a blank.
    {
      id: 'b81f4a63',
      stdin: 'one.\ntwo2\nthree \none\n',
      expectedStdout: 'one 1 4\nthree 3\ntwo 2\n',
    },
    // Random lines.
    { id: '3e70c9d4', ...stress(6031) },
    { id: 'f6a15b28', ...stress(6032) },
    { id: '49d83e1c', ...stress(6033) },
    // A last line with no newline.
    { id: 'eca65fb1', stdin: 'a b\nc d', expectedStdout: 'b 1\nc 2\nd 2\n' },
    // One word on 1000 lines.
    {
      id: '1e49a394',
      stdin: 'word\n'.repeat(1000),
      expectedStdout:
        'word ' +
        Array.from({ length: 1000 }, (_, i) => i + 1).join(' ') +
        '\n',
    },
    // 800 words, one per line, in reverse order.
    {
      id: '3315fa7d',
      stdin: [...WORDS]
        .reverse()
        .map((word) => `${word}\n`)
        .join(''),
      expectedStdout: WORDS.map((word, i) => `${word} ${800 - i}\n`).join(''),
    },
  ],
};
