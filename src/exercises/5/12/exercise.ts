import { ExerciseSource } from '../../../models/exercise';
import { random } from '../../utils';
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

/**
 * What entab prints, with a tab stop every n columns from column m: blanks
 * that run up to a tab stop become a tab (one blank stays a blank), and a
 * tab in the input is copied, covering any blanks waiting before it.
 */
function entab(input: string, m: number, n: number): string {
  const isTab = (col: number) => col >= m && (col - m) % n === 0;
  let output = '';
  let col = 0;
  let blanks = 0;

  for (const c of input) {
    if (c === ' ') {
      blanks++;
      col++;
      if (isTab(col)) {
        output += blanks === 1 ? ' ' : '\t';
        blanks = 0;
      }
      continue;
    }

    output += c === '\t' ? c : ' '.repeat(blanks) + c;
    blanks = 0;
    if (c === '\n') col = 0;
    else if (c === '\t')
      do col++;
      while (!isTab(col));
    else col++;
  }

  return output + ' '.repeat(blanks);
}

/**
 * A random test: four lines of letters, tabs and (mostly) blanks, entabbed
 * with the given -m and +n.
 */
function stress(seed: number, m: number, n: number) {
  const r = random(seed);
  const stdin = Array.from({ length: 4 }, () =>
    r.text('ab\t     ', r.between(8, 18)),
  )
    .map((line) => `${line}\n`)
    .join('');

  return {
    args: [`-${m}`, `+${n}`],
    stdin,
    expectedStdout: entab(stdin, m, n),
  };
}

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Extend entab to take tab stops every n columns starting at column m, written entab -m +n. K&R exercise 5-12, solved and tested in your browser.',
  description,
  solution,
  tests: [
    // Empty input.
    { id: 'fbc6759a', args: ['+4'], expectedStdout: '' },
    // No arguments: a tab stop every 8 columns.
    { id: '3f77aba4', stdin: '        x\n', expectedStdout: '\tx\n' },
    // +n alone: every n columns from column 0.
    {
      id: 'd3c76eee',
      args: ['+4'],
      stdin: '    x\n        y\n',
      expectedStdout: '\tx\n\t\ty\n',
    },
    // -m alone: every 8 columns from column m.
    {
      id: 'b6170327',
      args: ['-4'],
      stdin: '    x\n            y\n',
      expectedStdout: '\tx\n\t\ty\n',
    },
    // -m and +n together.
    {
      id: 'e13dfc91',
      args: ['-2', '+3'],
      stdin: '  a\n     b\n        c\n',
      expectedStdout: '\ta\n\t\tb\n\t\t\tc\n',
    },
    // No tab stops before column m.
    {
      id: 'aceeba70',
      args: ['-10', '+4'],
      stdin: '        x\n          y\n',
      expectedStdout: '        x\n\ty\n',
    },
    // One blank reaching a tab stop stays a blank; two become a tab.
    {
      id: 'bf61d4ae',
      args: ['+4'],
      stdin: 'abc d\nab  c\n',
      expectedStdout: 'abc d\nab\tc\n',
    },
    // Blanks that don't reach a tab stop stay.
    { id: '19189d78', args: ['+4'], stdin: 'a  b\n', expectedStdout: 'a  b\n' },
    // Tabs in the input are copied, and move to the next tab stop.
    {
      id: 'baa3f6b6',
      args: ['+4'],
      stdin: 'a\t  b\na\t    x\n',
      expectedStdout: 'a\t  b\na\t\tx\n',
    },
    // As in Exercise 1-21, blanks just before a tab are dropped: the tab
    // covers them. Blanks that already reached a tab stop are not.
    {
      id: '6c0e4b72',
      args: ['+4'],
      stdin: 'a  \tb\n      \tc\n',
      expectedStdout: 'a\tb\n\t\tc\n',
    },
    // A tab before column m moves to column m.
    {
      id: 'd5f19a38',
      args: ['-6', '+4'],
      stdin: 'a\t    b\n',
      expectedStdout: 'a\t\tb\n',
    },
    // Blanks that cross column m: only those from m on can become tabs.
    {
      id: '48b27e9c',
      args: ['-3', '+4'],
      stdin: '       x\n  y\n',
      expectedStdout: entab('       x\n  y\n', 3, 4),
    },
    // Random lines.
    { id: 'a7d30f61', ...stress(5121, 0, 4) },
    { id: '195ec8b4', ...stress(5122, 5, 3) },
    { id: 'f08b62d7', ...stress(5123, 2, 8) },
    // Each line starts again at column 0.
    {
      id: 'c0e9667b',
      args: ['+4'],
      stdin: '  ab  \n    c\n',
      expectedStdout: '  ab  \n\tc\n',
    },
    // Blanks at the end of the input that reach no tab stop.
    { id: '8b2e61f4', args: ['+4'], stdin: 'ab ', expectedStdout: 'ab ' },
    { id: 'd7049c3a', stdin: 'ab   ', expectedStdout: 'ab   ' },
    // A tab stop at every column: each blank reaches one, so each stays.
    {
      id: '41c8f5e9',
      args: ['+1'],
      stdin: '        x  y\n',
      expectedStdout: '        x  y\n',
    },
    // No tab stops before column m, however far that is.
    {
      id: 'a65d0b17',
      args: ['-10', '+4'],
      stdin: 'a       b\n',
      expectedStdout: 'a       b\n',
    },
    // A last line with no newline.
    { id: '30fe6a41', args: ['+4'], stdin: '    x', expectedStdout: '\tx' },
    // 101 tab stops on one line.
    {
      id: '2a90ff3e',
      args: ['-3', '+5'],
      stdin: ' '.repeat(503) + 'x\n',
      expectedStdout: '\t'.repeat(101) + 'x\n',
    },
  ],
};
