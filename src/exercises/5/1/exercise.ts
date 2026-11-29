import { ExerciseSource } from '../../../models/exercise';
import { random } from '../../utils';
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

/**
 * What the program prints: an integer is an optional sign straight before
 * digits, and everything else is skipped a character at a time.
 */
const integersIn = (input: string): string =>
  (input.match(/[+-]?\d+/g) ?? []).map((text) => `${Number(text)}\n`).join('');

// Four dense lines: short integers with signs, letters and blanks packed
// around them, so signs meet other signs, letters and the end of a line.
const STRESS = ((r = random(5011)) =>
  Array.from({ length: 4 }, () => {
    let line = '';
    for (let i = 0; i < 12; i++) {
      line += r.oneIn(3)
        ? // Never two numbers in a row: their digits would run together.
          `${r.below(1000)}${r.pick('+- x')}`
        : r.pick('+-+- x\t');
    }
    return line;
  }).join('\n'))();

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Fix getint so a + or - not followed by a digit is pushed back instead of read as zero. K&R exercise 5-1, solved and tested in your browser.',
  description,
  solution,
  tests: [
    // Empty input.
    { id: 'bce42672', expectedStdout: '' },
    // Plain integers.
    { id: '26ce28db', stdin: '1 2 3\n', expectedStdout: '1\n2\n3\n' },
    // Signed integers.
    { id: '62742cea', stdin: '-5 +7\n', expectedStdout: '-5\n7\n' },
    // A sign followed by a blank isn't zero.
    { id: '6043855b', stdin: '- 5\n+ x 3\n', expectedStdout: '5\n3\n' },
    // Signs on their own.
    { id: 'aa5896e2', stdin: '-\n+\n', expectedStdout: '' },
    // A sign followed by another sign.
    { id: 'cfc0d481', stdin: '--5 +-6\n', expectedStdout: '-5\n-6\n' },
    // Other characters around integers are skipped.
    { id: '35974683', stdin: 'a1b22c\n', expectedStdout: '1\n22\n' },
    // Blanks, tabs and blank lines between integers.
    { id: 'df1e72d6', stdin: '\t 10\n\n  20 \n', expectedStdout: '10\n20\n' },
    // Zero, with and without a sign.
    { id: '5b1e4db1', stdin: '0 -0\n', expectedStdout: '0\n0\n' },
    // An integer right at the end of the input.
    { id: '83d66957', stdin: '4 2', expectedStdout: '4\n2\n' },
    // A sign right at the end of the input.
    { id: 'eb1d5899', stdin: '7 -', expectedStdout: '7\n' },
    // A sign between two integers belongs to the second.
    { id: '5d1c7e0a', stdin: '1-2+3\n', expectedStdout: '1\n-2\n3\n' },
    // A sign and its digits on different lines don't make a number.
    { id: 'b93f20c6', stdin: '-\n4 +\t6\n', expectedStdout: '4\n6\n' },
    // Leading zeros.
    { id: '18e6a5d4', stdin: '007 -010\n', expectedStdout: '7\n-10\n' },
    // Dense random lines; the last ends the input with no newline.
    { id: '6a02f9b7', stdin: STRESS, expectedStdout: integersIn(STRESS) },
  ],
};
