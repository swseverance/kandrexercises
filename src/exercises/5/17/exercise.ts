import { ExerciseSource } from '../../../models/exercise';
import { random } from '../../utils';
import { sortTest } from '../sort-model';
import sort from '../sort.md' with { type: 'text' };
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

/**
 * Twelve lines of three fields: a short word in mixed case with some
 * punctuation, a small number, and a letter. The blanks and tabs between
 * them vary, and a few lines stop short of the third field.
 */
function rows(seed: number): string[] {
  const r = random(seed);

  return Array.from({ length: 12 }, () => {
    const fields = [
      r.text('abAB-', r.between(1, 3)),
      r.pick(['7', '10', '-2', '3.5', '08', '100']),
      r.pick('xyz'),
    ].slice(0, r.oneIn(5) ? 2 : 3);

    return (
      r.pick(['', '', ' ']) + fields.join(r.pick([' ', '  ', '\t', ' \t']))
    );
  });
}

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Add fields to the sort program, so lines can be sorted on fields within them, each with its own options. K&R exercise 5-17, solved and tested in your browser.',
  description: `${description}\n${sort}`,
  solution,
  tests: [
    // Empty input.
    { id: 'bf9c5125', args: ['+1'], expectedStdout: '' },
    // No keys: whole lines.
    { id: '79a9ebb8', stdin: 'b 1\na 2\n', expectedStdout: 'a 2\nb 1\n' },
    // A second field, as text.
    {
      id: 'df636806',
      args: ['+2'],
      stdin: 'x b\ny a\n',
      expectedStdout: 'y a\nx b\n',
    },
    // A second field, numerically.
    {
      id: 'bef7a111',
      args: ['+2n'],
      stdin: 'a 10\nb 9\nc 100\n',
      expectedStdout: 'b 9\na 10\nc 100\n',
    },
    // A second field, numerically and in reverse.
    {
      id: '61abe17b',
      args: ['+2nr'],
      stdin: 'a 10\nb 9\nc 100\n',
      expectedStdout: 'c 100\na 10\nb 9\n',
    },
    // Two keys: the second breaks ties in the first.
    {
      id: 'f643f645',
      args: ['+1', '+2n'],
      stdin: 'b 2\na 10\na 9\nb 1\n',
      expectedStdout: 'a 9\na 10\nb 1\nb 2\n',
    },
    // Each key has its own options.
    {
      id: '7560b306',
      args: ['+1r', '+2n'],
      stdin: 'b 2\na 10\na 9\nb 1\n',
      expectedStdout: 'b 1\nb 2\na 9\na 10\n',
    },
    // The book's index: -df for the entries, -n for the page numbers.
    {
      id: 'c13276ef',
      args: ['+1df', '+2n'],
      stdin: 'Pointers 99\n(pointer) 12\npointer 3\nArrays 5\n',
      expectedStdout: 'Arrays 5\npointer 3\n(pointer) 12\nPointers 99\n',
    },
    // Fields separated by several blanks and tabs.
    {
      id: 'c70ea6bc',
      args: ['+2n'],
      stdin: 'a   3\nb\t1\nc  \t 2\n',
      expectedStdout: 'b\t1\nc  \t 2\na   3\n',
    },
    // A missing field is empty.
    {
      id: '90368821',
      args: ['+2'],
      stdin: 'a x\nb\nc w\n',
      expectedStdout: 'b\nc w\na x\n',
    },
    // Blanks before the first field.
    {
      id: 'f023ebc2',
      args: ['+1'],
      stdin: ' b\na\n',
      expectedStdout: 'a\n b\n',
    },
    // A last line with no newline.
    {
      id: 'e4eb8c37',
      args: ['+2n'],
      stdin: 'a 2\nb 1',
      expectedStdout: 'b 1\na 2\n',
    },
    // The same field as two keys: numerically, then as text to settle
    // numbers that are equal but written differently.
    {
      id: '5b0d7e24',
      args: ['+2n', '+2'],
      stdin: 'a 10\nb 010\nc 9\nd 10.0\n',
      expectedStdout: 'c 9\nb 010\na 10\nd 10.0\n',
    },
    // A field number of two digits.
    {
      id: '7c0e35a9',
      args: ['+12n'],
      ...sortTest(
        ['3 z', '1 y', '2 x'].map((end) => `a b c d e f g h i j k ${end}`),
        [{ field: 12, numeric: true }],
      ),
    },
    // A line as long as a line may be.
    {
      id: 'e58b1d42',
      stdin: 'b'.repeat(1000) + '\na\n',
      expectedStdout: 'a\n' + 'b'.repeat(1000) + '\n',
    },
    // A key on a field most lines don't have: they come first, in the
    // order the next key gives.
    {
      id: 'e3a8f601',
      args: ['+3', '+1'],
      ...sortTest(
        ['d', 'a x', 'c y z', 'b', 'e y a'],
        [{ field: 3 }, { field: 1 }],
      ),
    },
    // Random lines of three fields, on keys of every kind.
    {
      id: '9c41b7d8',
      args: ['+2n', '+1'],
      ...sortTest(rows(5171), [{ field: 2, numeric: true }, { field: 1 }]),
    },
    {
      id: '27f5a3e0',
      args: ['+3r', '+1df', '+2nr'],
      ...sortTest(rows(5172), [
        { field: 3, reverse: true },
        { field: 1, dir: true, fold: true },
        { field: 2, numeric: true, reverse: true },
      ]),
    },
    {
      id: 'b6e902c5',
      args: ['+1f', '+3', '+2n'],
      ...sortTest(rows(5173), [
        { field: 1, fold: true },
        { field: 3 },
        { field: 2, numeric: true },
      ]),
    },
  ],
};
