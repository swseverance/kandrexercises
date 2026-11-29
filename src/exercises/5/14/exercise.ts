import { ExerciseSource } from '../../../models/exercise';
import { randomLines, randomNumbers, sortTest } from '../sort-model';
import sort from '../sort.md' with { type: 'text' };
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Add a -r flag to the sort program to sort in reverse order, working with -n too. K&R exercise 5-14, solved and tested in your browser.',
  description: `${description}\n${sort}`,
  solution,
  tests: [
    // Empty input.
    { id: '0f0f5647', expectedStdout: '' },
    // No options: increasing order.
    { id: '0b3604af', stdin: 'b\na\nc\n', expectedStdout: 'a\nb\nc\n' },
    // -r: decreasing order.
    {
      id: '46918c62',
      args: ['-r'],
      stdin: 'b\na\nc\n',
      expectedStdout: 'c\nb\na\n',
    },
    // -n: numeric order.
    {
      id: 'a9eac1fb',
      args: ['-n'],
      stdin: '10\n9\n100\n',
      expectedStdout: '9\n10\n100\n',
    },
    // -n and -r as separate options.
    {
      id: '52fbb4ab',
      args: ['-n', '-r'],
      stdin: '10\n9\n100\n',
      expectedStdout: '100\n10\n9\n',
    },
    // -nr together.
    {
      id: 'a8f193d9',
      args: ['-nr'],
      stdin: '2\n30\n4\n',
      expectedStdout: '30\n4\n2\n',
    },
    // -rn, the other way round.
    {
      id: '61afc9aa',
      args: ['-rn'],
      stdin: '2\n30\n4\n',
      expectedStdout: '30\n4\n2\n',
    },
    // Negative numbers and fractions, both ways.
    {
      id: '466f822d',
      args: ['-n'],
      stdin: '-1\n2.5\n-10\n0\n',
      expectedStdout: '-10\n-1\n0\n2.5\n',
    },
    {
      id: '5cff4764',
      args: ['-nr'],
      stdin: '-1\n2.5\n-10\n0\n',
      expectedStdout: '2.5\n0\n-1\n-10\n',
    },
    // Repeated lines in reverse.
    {
      id: '2a7686a4',
      args: ['-r'],
      stdin: 'a\nb\na\n',
      expectedStdout: 'b\na\na\n',
    },
    // Lower case comes before upper case in reverse.
    {
      id: 'ad08d234',
      args: ['-r'],
      stdin: 'B\na\nA\nb\n',
      expectedStdout: 'b\na\nB\nA\n',
    },
    // A last line with no newline.
    { id: '7a1f0d91', args: ['-r'], stdin: 'a\nb', expectedStdout: 'b\na\n' },
    // Random lines: short, over a few characters, so many share a start.
    { id: '3e8b0d5f', ...sortTest(randomLines(5141, 'abAB '), []) },
    {
      id: 'c61f94a2',
      args: ['-r'],
      ...sortTest(randomLines(5142, 'abAB '), [{ reverse: true }]),
    },
    // Random numbers: negative, with fractions, with no integer part.
    {
      id: '75d2e8b9',
      args: ['-n'],
      ...sortTest(randomNumbers(5143), [{ numeric: true }]),
    },
    {
      id: '0a47c3e6',
      args: ['-r', '-n'],
      ...sortTest(randomNumbers(5144), [{ numeric: true, reverse: true }]),
    },
  ],
};
