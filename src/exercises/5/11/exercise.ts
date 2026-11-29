import { ExerciseSource } from '../../../models/exercise';
import { random } from '../../utils';
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

// 100 tab stops, every 5 columns from 5 to 500.
const STOPS = Array.from({ length: 100 }, (_, i) => `${5 * (i + 1)}`);

/**
 * What detab prints: each tab becomes the blanks that reach the next tab
 * stop, or one blank past the last stop. No stops means one every 8 columns.
 */
function detab(input: string, stops: number[]): string {
  let output = '';
  let col = 0;

  for (const c of input) {
    if (c === '\t') {
      const next =
        stops.length === 0
          ? (Math.floor(col / 8) + 1) * 8
          : (stops.find((stop) => stop > col) ?? col + 1);
      output += ' '.repeat(next - col);
      col = next;
    } else {
      output += c;
      col = c === '\n' ? 0 : col + 1;
    }
  }

  return output;
}

/**
 * A random test: three to five tab stops somewhere in the first 20
 * columns (or none, for the default), and four lines of letters and tabs
 * that run on past the last stop.
 */
function stress(seed: number, withStops: boolean) {
  const r = random(seed);
  const stops = withStops
    ? r
        .shuffle(Array.from({ length: 19 }, (_, i) => i + 1))
        .slice(0, r.between(3, 5))
        .sort((a, b) => a - b)
    : [];
  const stdin = Array.from({ length: 4 }, () =>
    r.text('ab\t\t', r.between(4, 12)),
  )
    .map((line) => `${line}\n`)
    .join('');

  return {
    args: stops.map(String),
    stdin,
    expectedStdout: detab(stdin, stops),
  };
}

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Extend detab to take a list of tab stops as arguments, using tab stops every 8 columns without them. K&R exercise 5-11, solved and tested in your browser.',
  description,
  solution,
  tests: [
    // Empty input.
    { id: '16647b61', args: ['4'], expectedStdout: '' },
    // No arguments: a tab stop every 8 columns.
    { id: '81230216', stdin: 'a\tb\n', expectedStdout: 'a       b\n' },
    // No arguments: tabs at and past the first tab stop.
    {
      id: '5e2a8c07',
      stdin: 'abcdefgh\tx\nabcdefghi\ty\n\t\tz\n',
      expectedStdout: detab('abcdefgh\tx\nabcdefghi\ty\n\t\tz\n', []),
    },
    // A tab at the start of a line.
    {
      id: '92fde208',
      args: ['4', '10', '20'],
      stdin: '\tx\n',
      expectedStdout: '    x\n',
    },
    // A tab after some text.
    {
      id: 'b2d009ac',
      args: ['4', '10', '20'],
      stdin: 'ab\tc\n',
      expectedStdout: 'ab  c\n',
    },
    // A tab right at a tab stop moves to the next one.
    {
      id: 'b157c691',
      args: ['4', '10', '20'],
      stdin: 'abcd\tx\n',
      expectedStdout: 'abcd      x\n',
    },
    // Several tabs in a row.
    {
      id: '9d1724aa',
      args: ['4', '10', '20'],
      stdin: '\t\t\tx\n',
      expectedStdout: ' '.repeat(20) + 'x\n',
    },
    // Past the last tab stop, a tab is a single blank.
    {
      id: 'e341dbbc',
      args: ['4', '10', '20'],
      stdin: '\t\t\t\tx\n' + 'a'.repeat(22) + '\tz\n',
      expectedStdout: ' '.repeat(21) + 'x\n' + 'a'.repeat(22) + ' z\n',
    },
    // A single tab stop.
    {
      id: 'ec848d21',
      args: ['3'],
      stdin: '\ta\tb\n',
      expectedStdout: '   a b\n',
    },
    // Each line starts again at column 0.
    {
      id: '6fe7d4e0',
      args: ['4'],
      stdin: 'ab\tc\n\td\n',
      expectedStdout: 'ab  c\n    d\n',
    },
    // No tabs: nothing changes.
    {
      id: '8474494e',
      args: ['4'],
      stdin: 'hello world\n',
      expectedStdout: 'hello world\n',
    },
    // A tab right at the last tab stop is a single blank.
    {
      id: 'c9461fb3',
      args: ['4', '10'],
      stdin: 'abcdefghij\tx\n',
      expectedStdout: 'abcdefghij x\n',
    },
    // Tab stops next to each other.
    {
      id: '03d7b5e8',
      args: ['1', '2', '3'],
      stdin: '\t\t\ta\tb\n',
      expectedStdout: '   a b\n',
    },
    // Random lines and tab stops.
    { id: '7b0c93e4', ...stress(5111, true) },
    { id: 'e14a6d59', ...stress(5112, true) },
    // Random lines with the default tab stops.
    { id: '2f85d0a6', ...stress(5113, false) },
    // A last line with no newline.
    { id: 'e696fdd4', args: ['4'], stdin: 'a\tb', expectedStdout: 'a   b' },
    // 100 tab stops, and one tab past them.
    {
      id: 'a2106563',
      args: STOPS,
      stdin: '\t'.repeat(101) + 'x\n',
      expectedStdout: ' '.repeat(501) + 'x\n',
    },
  ],
};
