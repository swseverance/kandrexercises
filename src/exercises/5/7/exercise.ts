import { ExerciseSource } from '../../../models/exercise';
import { random } from '../../utils';
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

// 999 down to 000, which sort into 000 up to 999.
const COUNTDOWN = Array.from({ length: 1000 }, (_, i) =>
  String(999 - i).padStart(3, '0'),
);

// 5000 lines of 9 characters, each different, in a scrambled order: 7919
// shares no factor with 5000.
const FULL = Array.from({ length: 5000 }, (_, k) =>
  String((k * 7919) % 5000).padStart(9, 'x'),
);
// Five 1000-character lines, e down to a.
const LONG_LINES = ['e', 'd', 'c', 'b', 'a'].map((ch) => ch.repeat(1000));

// Fourteen short lines over four characters, so there are repeats, lines
// that are the start of others, and blanks and capitals in every position.
// JavaScript's default sort orders strings as strcmp does.
const STRESS_LINES = ((r = random(5071)) =>
  Array.from({ length: 14 }, () =>
    r.oneIn(7) ? '' : r.text('ab B', r.between(1, 3)),
  ))();

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    "Rewrite the sort program's readlines to store lines in an array supplied by main instead of calling alloc. K&R exercise 5-7, solved and tested in your browser.",
  description,
  solution,
  tests: [
    // Empty input.
    { id: '01c43531', expectedStdout: '' },
    // A few words.
    {
      id: '28ae6679',
      stdin: 'banana\napple\ncherry\n',
      expectedStdout: 'apple\nbanana\ncherry\n',
    },
    // Reverse order.
    { id: 'b9e5cc9e', stdin: 'c\nb\na\n', expectedStdout: 'a\nb\nc\n' },
    // Repeated lines.
    { id: '8c2d69a3', stdin: 'b\na\nb\na\n', expectedStdout: 'a\na\nb\nb\n' },
    // Upper case comes before lower case.
    { id: 'e0ac6b63', stdin: 'b\nB\na\nA\n', expectedStdout: 'A\nB\na\nb\n' },
    // A line comes after its prefixes.
    {
      id: '71b13ea2',
      stdin: 'abc\nab\nabcd\na\n',
      expectedStdout: 'a\nab\nabc\nabcd\n',
    },
    // A blank line comes first.
    { id: 'cc9092a0', stdin: 'x\n\ny\n', expectedStdout: '\nx\ny\n' },
    // A leading blank counts.
    { id: 'df7f9d5a', stdin: 'a\n z\n', expectedStdout: ' z\na\n' },
    // Numbers sort as text.
    { id: '3169e4fb', stdin: '10\n9\n100\n', expectedStdout: '10\n100\n9\n' },
    // A last line with no newline keeps its last character.
    { id: '4fbad5c9', stdin: 'b\na', expectedStdout: 'a\nb\n' },
    // Short random lines.
    {
      id: 'ae5f3d10',
      stdin: STRESS_LINES.map((line) => `${line}\n`).join(''),
      expectedStdout: [...STRESS_LINES]
        .sort()
        .map((line) => `${line}\n`)
        .join(''),
    },
    // A shorter last line with no newline, after a longer one: it mustn't
    // pick up the longer one's ending.
    { id: '0b8e4c7d', stdin: 'abcdef\nxy', expectedStdout: 'abcdef\nxy\n' },
    // As much as the input may hold: 5000 lines and 50,000 characters,
    // counting the newlines.
    {
      id: 'd27f61a9',
      stdin: FULL.map((line) => `${line}\n`).join(''),
      expectedStdout: [...FULL]
        .sort()
        .map((line) => `${line}\n`)
        .join(''),
    },
    // 1000 lines.
    {
      id: 'bbb1e442',
      stdin: COUNTDOWN.map((line) => `${line}\n`).join(''),
      expectedStdout: [...COUNTDOWN]
        .reverse()
        .map((line) => `${line}\n`)
        .join(''),
    },
    // 1000-character lines.
    {
      id: 'd0ff5def',
      stdin: LONG_LINES.map((line) => `${line}\n`).join(''),
      expectedStdout: [...LONG_LINES]
        .reverse()
        .map((line) => `${line}\n`)
        .join(''),
    },
  ],
};
