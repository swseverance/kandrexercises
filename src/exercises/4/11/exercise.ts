import { ExerciseSource } from '../../../models/exercise';
import { baseCalculatorStress, runCalculator } from '../calculator';
import calculator from '../calculator.md' with { type: 'text' };
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

// Five dense lines; the expected output comes from the TypeScript model of
// the calculator, and the suite checks main.c agrees with it.
const STRESS = baseCalculatorStress(4111);

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    "Rewrite the calculator's getop to work without ungetch, using an internal static variable. K&R exercise 4-11, solved and tested in your browser.",
  description: `${description}\n${calculator}`,
  solution,
  tests: [
    // Empty input.
    { id: '0cded0fa', expectedStdout: '' },
    // The book's example.
    { id: '49a04b5f', stdin: '1 2 - 4 5 + *\n', expectedStdout: '\t-9\n' },
    // Operators straight after numbers.
    { id: '2906607a', stdin: '3 4*5+\n', expectedStdout: '\t17\n' },
    // A newline straight after a number.
    { id: '0336677b', stdin: '42\n', expectedStdout: '\t42\n' },
    // Numbers with a decimal point, with and without an integer part.
    { id: 'e702c986', stdin: '1.5 .25 +\n', expectedStdout: '\t1.75\n' },
    // Several lines.
    { id: '477e668f', stdin: '1 2 +\n3 4 *\n', expectedStdout: '\t3\n\t12\n' },
    // Blanks and tabs between operands.
    { id: 'a3fbf493', stdin: ' \t1  2\t+ \n', expectedStdout: '\t3\n' },
    // Eight significant digits.
    { id: '1f931114', stdin: '1 3 /\n', expectedStdout: '\t0.33333333\n' },
    // A zero divisor leaves the left operand on the stack.
    {
      id: '95f8a95d',
      stdin: '1 0 /\n',
      expectedStdout: 'error: zero divisor\n\t1\n',
    },
    // An unknown command.
    {
      id: '01f5af91',
      stdin: '1 2 ^\n',
      expectedStdout: 'error: unknown command ^\n\t2\n',
    },
    // A blank line: there is nothing to print.
    {
      id: '7f20c4ae',
      stdin: '\n',
      expectedStdout: runCalculator('\n'),
    },
    // An operator with nothing to work on, then a value left over.
    {
      id: 'e6b3915d',
      stdin: '+\n1 2\n',
      expectedStdout: runCalculator('+\n1 2\n'),
    },
    // Dense random lines.
    { id: '29ad8c70', stdin: STRESS, expectedStdout: runCalculator(STRESS) },
    // The input ends straight after a number; nothing prints without a
    // newline.
    { id: 'fc2fa473', stdin: '1 2 +\n3 4', expectedStdout: '\t3\n' },
    // 2000 additions, each operator straight after a number.
    {
      id: '50a05919',
      stdin: '1 ' + '1+'.repeat(2000) + '\n',
      expectedStdout: '\t2001\n',
    },
  ],
};
