import { ExerciseSource } from '../../../models/exercise';
import { formatG } from '../../4/calculator';
import { random } from '../../utils';
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

/**
 * What the program prints: a number is an optional sign straight before
 * digits holding at most one point, and everything else is skipped a
 * character at a time. Each is printed as `%g` prints it.
 */
const numbersIn = (input: string): string =>
  (input.match(/[+-]?(?:\d+\.?\d*|\.\d+)/g) ?? [])
    .map((text) => `${formatG(Number(text), 6)}\n`)
    .join('');

// Four dense lines: short numbers of every shape with signs, points, letters
// and blanks packed around them. No zeros, so there's no -0 to argue about,
// and at most six digits, so %g prints every one in full.
const STRESS = ((r = random(5021)) =>
  Array.from({ length: 4 }, () => {
    let line = '';
    for (let i = 0; i < 10; i++) {
      line += r.oneIn(3)
        ? r.pick([
            () => `${r.between(1, 999)}`,
            () => `${r.between(1, 99)}.${r.between(1, 9)}`,
            () => `.${r.between(1, 99)}`,
            () => `${r.between(1, 99)}.`,
          ])() + r.pick('+- x.')
        : r.pick('+-. x\t');
    }
    return line;
  }).join('\n'))();

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Write getfloat, the floating-point analog of getint, and print each number it finds. K&R exercise 5-2, solved and tested in your browser.',
  description,
  solution,
  tests: [
    // Empty input.
    { id: 'a336f405', expectedStdout: '' },
    // Numbers with fractions.
    { id: 'a4f17e6a', stdin: '1.5 2.25\n', expectedStdout: '1.5\n2.25\n' },
    // Whole numbers, signed and not.
    { id: '39da8c5b', stdin: '3 -4 +5\n', expectedStdout: '3\n-4\n5\n' },
    // A point with no digits before or after it.
    {
      id: 'c6014795',
      stdin: '.5 5. -.25\n',
      expectedStdout: '0.5\n5\n-0.25\n',
    },
    // Signs and points on their own aren't numbers.
    { id: '920dd081', stdin: '- 1.5 + . -.\n', expectedStdout: '1.5\n' },
    // Other characters around numbers are skipped.
    { id: 'a9e98d0c', stdin: 'x3.5y-2z\n', expectedStdout: '3.5\n-2\n' },
    // A second point starts a new number.
    { id: '90ce5d0c', stdin: '1.2.3\n', expectedStdout: '1.2\n0.3\n' },
    // %g switches to an exponent for large numbers.
    {
      id: '27737d58',
      stdin: '0.0001 123456789\n',
      expectedStdout: '0.0001\n1.23457e+08\n',
    },
    // Blanks, tabs and blank lines between numbers.
    {
      id: 'ce417044',
      stdin: '\t 10.5\n\n  20 \n',
      expectedStdout: '10.5\n20\n',
    },
    // A number right at the end of the input.
    { id: '7300a3cd', stdin: '1\n2.5', expectedStdout: '1\n2.5\n' },
    // Where %g changes form, and the zeros it drops.
    {
      id: '2c8b6f13',
      stdin: '100000 1000000 0.0001 0.00001 2.50 10.0\n',
      expectedStdout: '100000\n1e+06\n0.0001\n1e-05\n2.5\n10\n',
    },
    // A sign, then a point, then digits.
    {
      id: 'e7f4a920',
      stdin: '+.5-.25 1.-2\n',
      expectedStdout: '0.5\n-0.25\n1\n-2\n',
    },
    // Two points in a row.
    { id: '0d5b83ce', stdin: '5..5 ..\n', expectedStdout: '5\n0.5\n' },
    // Dense random lines; the last ends the input with no newline.
    { id: '71a3d6e8', stdin: STRESS, expectedStdout: numbersIn(STRESS) },
  ],
};
