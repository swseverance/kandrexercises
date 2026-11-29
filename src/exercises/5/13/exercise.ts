import { ExerciseSource } from '../../../models/exercise';
import { random } from '../../utils';
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

// "1\n" up to "<n>\n".
const numbered = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => `${from + i}\n`).join('');

const LONG_LINES = ['a', 'b', 'c'].map((ch) => ch.repeat(1000) + '\n');

/** What tail prints: the last n lines, each just as it was. */
const tail = (input: string, n: number): string =>
  n <= 0 ? '' : (input.match(/[^\n]*\n|[^\n]+$/g) ?? []).slice(-n).join('');

/**
 * A random test: up to nine short lines, some of them blank, the last
 * with or without its newline, and an n from 0 to a little past the count.
 */
function stress(seed: number) {
  const r = random(seed);
  const count = r.between(1, 9);
  const stdin =
    Array.from({ length: count }, () =>
      r.oneIn(4) ? '' : r.text('ab ', r.between(1, 4)),
    ).join('\n') + (r.oneIn(2) ? '\n' : 'z');
  const n = r.between(0, count + 2);

  return { args: [`-${n}`], stdin, expectedStdout: tail(stdin, n) };
}

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Write tail, which prints the last n lines of its input: 10 by default, or n with tail -n. K&R exercise 5-13, solved and tested in your browser.',
  description,
  solution,
  tests: [
    // Empty input.
    { id: 'a4175131', expectedStdout: '' },
    // The last 10 lines by default.
    { id: '409e5a54', stdin: numbered(1, 15), expectedStdout: numbered(6, 15) },
    // Fewer than 10 lines: all of them.
    { id: 'b3b229d0', stdin: numbered(1, 3), expectedStdout: numbered(1, 3) },
    // -n chooses how many.
    {
      id: 'f6b01392',
      args: ['-3'],
      stdin: numbered(1, 5),
      expectedStdout: numbered(3, 5),
    },
    // -1: just the last line.
    {
      id: '3559bac3',
      args: ['-1'],
      stdin: numbered(1, 5),
      expectedStdout: '5\n',
    },
    // n far larger than the input.
    {
      id: '4d2da458',
      args: ['-1000000'],
      stdin: numbered(1, 3),
      expectedStdout: numbered(1, 3),
    },
    // Exactly n lines, and one more than n.
    {
      id: '8e3f71a0',
      args: ['-3'],
      stdin: numbered(1, 3),
      expectedStdout: numbered(1, 3),
    },
    {
      id: '2b96c4d5',
      args: ['-3'],
      stdin: numbered(1, 4),
      expectedStdout: numbered(2, 4),
    },
    // A line count that's a multiple of n.
    {
      id: 'd47a0e83',
      args: ['-3'],
      stdin: numbered(1, 9),
      expectedStdout: numbered(7, 9),
    },
    // -0: nothing.
    { id: '50ad075e', args: ['-0'], stdin: numbered(1, 5), expectedStdout: '' },
    // Blank lines count as lines.
    {
      id: 'f3699a75',
      args: ['-2'],
      stdin: 'a\n\n\nb\n\n',
      expectedStdout: 'b\n\n',
    },
    // A last line with no newline is printed without one.
    { id: '24fbeff6', args: ['-2'], stdin: 'x\ny\nz', expectedStdout: 'y\nz' },
    // A single line with no newline.
    { id: '036a7de5', args: ['-1'], stdin: 'only', expectedStdout: 'only' },
    // Random lines and counts.
    { id: '50c8e2b9', ...stress(5131) },
    { id: 'b3176fa4', ...stress(5132) },
    { id: '9ad45c20', ...stress(5133) },
    { id: '6e02b817', ...stress(5134) },
    // 1000-character lines.
    {
      id: '9b0da18c',
      args: ['-2'],
      stdin: LONG_LINES.join(''),
      expectedStdout: LONG_LINES.slice(1).join(''),
    },
    // The last 1000 of 5000 lines.
    {
      id: 'fccbd698',
      args: ['-1000'],
      stdin: numbered(1, 5000),
      expectedStdout: numbered(4001, 5000),
    },
  ],
};
