import { ExerciseSource } from '../../../models/exercise';
import { random } from '../../utils';
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

// Where the number of digits changes: 9 and 10, 99 and 100, and so on up to
// a billion, each of them negated too.
const DIGIT_BOUNDARIES = Array.from({ length: 9 }, (_, k) => 10 ** (k + 1))
  .flatMap((power) => [power - 1, power, -(power - 1), -power])
  .map((n) => `${n}\n`)
  .join('');

// A dozen numbers from anywhere an int can reach.
const ANYWHERE = ((r = random(4121)) =>
  Array.from({ length: 12 }, () => `${(r.next() | 0) >> r.below(31)}\n`).join(
    '',
  ))();

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Convert an integer to a string with a recursive routine, adapting the ideas of printd. K&R exercise 4-12, solved and tested in your browser.',
  description,
  solution,
  tests: [
    // Empty input.
    { id: '270b8a64', expectedStdout: '' },
    // Zero still needs one digit.
    { id: '19222d45', stdin: '0\n', expectedStdout: '0\n' },
    // Single digits.
    { id: 'cdd1d051', stdin: '7\n-7\n', expectedStdout: '7\n-7\n' },
    // Several digits.
    { id: '6ddb1219', stdin: '123\n-4567\n', expectedStdout: '123\n-4567\n' },
    // Zeros inside and at the end.
    {
      id: '3dc61e94',
      stdin: '10\n1005\n-1000\n1000000000\n',
      expectedStdout: '10\n1005\n-1000\n1000000000\n',
    },
    // The largest int.
    { id: '8f282901', stdin: '2147483647\n', expectedStdout: '2147483647\n' },
    // The largest negative int.
    { id: '72aae8ff', stdin: '-2147483648\n', expectedStdout: '-2147483648\n' },
    // A last line with no newline.
    { id: 'ed0ba2fe', stdin: '1\n-25', expectedStdout: '1\n-25\n' },
    // Each change in the number of digits.
    {
      id: '4b6e02d9',
      stdin: DIGIT_BOUNDARIES,
      expectedStdout: DIGIT_BOUNDARIES,
    },
    // Numbers of every size.
    { id: 'c07a51f3', stdin: ANYWHERE, expectedStdout: ANYWHERE },
  ],
};
