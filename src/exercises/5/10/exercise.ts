import { ExerciseSource } from '../../../models/exercise';
import { formatG } from '../../4/calculator';
import { random } from '../../utils';
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

// 1 to 100 fill the stack exactly; 99 additions sum them.
const FULL_STACK = [
  ...Array.from({ length: 100 }, (_, i) => `${i + 1}`),
  ...Array<string>(99).fill('+'),
];

/**
 * What expr prints for these arguments: the value, or `error` for an
 * expression that isn't valid.
 */
function expr(args: string[]): string {
  const stack: number[] = [];

  for (const arg of args) {
    if (/^-?(?:\d+\.?\d*|\.\d+)$/.test(arg)) {
      stack.push(Number(arg));
      continue;
    }

    const op2 = stack.pop();
    const op1 = stack.pop();

    if (op1 === undefined || op2 === undefined) return 'error\n';
    if (arg === '+') stack.push(op1 + op2);
    else if (arg === '-') stack.push(op1 - op2);
    else if (arg === '*') stack.push(op1 * op2);
    else if (arg === '/' && op2 !== 0) stack.push(op1 / op2);
    else return 'error\n';
  }

  return stack.length === 1 ? `${formatG(stack[0], 8)}\n` : 'error\n';
}

/**
 * A random expression of about a dozen arguments: numbers of every shape
 * (whole, negative, with a fraction, with no integer part) and all four
 * operators, which leave exactly one value. One in five divisors is zero.
 */
function randomExpression(seed: number): string[] {
  const r = random(seed);
  const number = (): string =>
    r.pick([
      () => `${r.between(1, 20)}`,
      () => `-${r.between(1, 9)}`,
      () => `${r.below(10)}.${r.between(1, 99)}`,
      () => `.${r.between(1, 9)}`,
      () => `-${r.below(3)}.5`,
    ])();
  const args: string[] = [];
  let depth = 0;

  while (args.length < 12 || depth > 1) {
    if (depth < 2 || (args.length < 12 && depth < 5 && r.oneIn(2))) {
      args.push(number());
      depth++;
    } else {
      const operator = r.pick('+-*/');
      if (operator === '/' && r.oneIn(5)) args[args.length - 1] = '0';
      args.push(operator);
      depth--;
    }
  }

  return args;
}

const RANDOM = [5101, 5102, 5103, 5104, 5105, 5106].map(randomExpression);

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Write expr, which evaluates a reverse Polish expression from the command line, such as expr 2 3 4 + *. K&R exercise 5-10, solved and tested in your browser.',
  description,
  solution,
  tests: [
    // The book's example.
    { id: '0574ac0d', args: ['2', '3', '4', '+', '*'], expectedStdout: '14\n' },
    // A single number.
    { id: 'cbbf4025', args: ['5'], expectedStdout: '5\n' },
    // - and / take their operands in order.
    {
      id: '30ab1e30',
      args: ['10', '4', '-', '1', '4', '/', '*'],
      expectedStdout: '1.5\n',
    },
    // Negative numbers and fractions.
    {
      id: '3cb0fa1b',
      args: ['2.5', '-1.5', '*', '.5', '+'],
      expectedStdout: '-3.25\n',
    },
    // Eight significant digits.
    { id: '77899967', args: ['1', '3', '/'], expectedStdout: '0.33333333\n' },
    // A longer expression.
    {
      id: '2222bea3',
      args: ['1', '2', '+', '3', '4', '+', '*', '5', '-'],
      expectedStdout: '16\n',
    },
    // No arguments.
    { id: '7b8be719', expectedStdout: 'error\n' },
    // An operator with too few operands.
    { id: 'deadb3a1', args: ['1', '+'], expectedStdout: 'error\n' },
    // More than one value left.
    { id: '98a1ee1b', args: ['1', '2'], expectedStdout: 'error\n' },
    // An unknown operator, and something that isn't a number.
    { id: '5e886dbb', args: ['2', '3', 'x'], expectedStdout: 'error\n' },
    { id: 'db764e1c', args: ['2', '3x', '+'], expectedStdout: 'error\n' },
    // Division by zero.
    { id: 'a5351dbc', args: ['1', '0', '/'], expectedStdout: 'error\n' },
    // 100 values on the stack at once.
    { id: '2cf4ea99', args: FULL_STACK, expectedStdout: '5050\n' },
    // An unknown operator with values to spare: one is left, but it's
    // still an error.
    { id: '3b7e19d0', args: ['1', '2', '3', 'x'], expectedStdout: 'error\n' },
    // Something that isn't a number, last, after one value.
    { id: '84c5a2f6', args: ['2', '3x'], expectedStdout: 'error\n' },
    // An operator with too few operands, then a lone value.
    { id: 'd10f6b3e', args: ['1', '+', '5'], expectedStdout: 'error\n' },
    // Division by zero with another value underneath.
    { id: '5c98e047', args: ['5', '1', '0', '/'], expectedStdout: 'error\n' },
    // Signs and points on their own aren't numbers.
    { id: 'f6a3d28b', args: ['1', '2', '.'], expectedStdout: 'error\n' },
    { id: '09e47c15', args: ['1', '-.'], expectedStdout: 'error\n' },
    // A number may end with its point.
    { id: 'b2d85f6a', args: ['5.', '-2.', '*'], expectedStdout: '-10\n' },
    // Random expressions.
    ...RANDOM.map((args, i) => ({
      id: [
        '7a1c4e90',
        'c83f05b2',
        '2e6d91a7',
        '9f04b3c8',
        '41d7e26f',
        'e5a09c13',
      ][i],
      args,
      expectedStdout: expr(args),
    })),
  ],
};
