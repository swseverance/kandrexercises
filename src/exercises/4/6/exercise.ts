import { ExerciseSource } from '../../../models/exercise';
import { seededRandom } from '../../utils';
import { runCalculator } from '../calculator';
import calculator from '../calculator.md' with { type: 'text' };
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

// Set A to 1, B to 2, ... Z to 26, then add them all up.
const LETTERS = Array.from({ length: 26 }, (_, i) =>
  String.fromCharCode(65 + i),
);
const ALL_VARIABLES_IN =
  LETTERS.map((letter, i) => `${i + 1} ${letter} =\n`).join('') +
  LETTERS[0] +
  LETTERS.slice(1)
    .map((letter) => ` ${letter} +`)
    .join('') +
  '\n';
const ALL_VARIABLES_OUT =
  LETTERS.map((_, i) => `\t${i + 1}\n`).join('') + '\t351\n';

// Three small stress tests, each five lines, so a failure points at one short
// line instead of a wall of tokens. Every value comes from + - * / and
// assignment, which JS and C agree on bit-for-bit, so the expected output is
// computed here and checked against the real main.c by test-exercises.
const OPTS = { variables: true };
const BINOPS = ['+', '-', '*', '/'] as const;

// Each stress gets its own seeded generator, so editing one doesn't shift the
// others. `num` is a small integer so every line stays easy to check by hand.
function rng(seed: number) {
  const next = seededRandom(seed);
  return {
    next,
    pick: <T>(values: readonly T[]): T => values[next() % values.length],
    num: (): string => String(next() % 20),
  };
}
const fiveLines = (line: () => string): string =>
  Array.from({ length: 5 }, line).join('\n') + '\n';

// 1. Reverse-Polish arithmetic over + - * /. Each line is `n (n op)+`, which
// stays balanced; division makes the results exercise %.8g precision.
const ARITHMETIC_STRESS = ((r = rng(4061)) =>
  fiveLines(() => {
    const tokens = [r.num()];
    const steps = 1 + (r.next() % 3);
    for (let i = 0; i < steps; i++) tokens.push(r.num(), r.pick(BINOPS));
    return tokens.join(' ');
  }))();

// 2. Variables: set a fresh value into a letter (`n L =`), then on later lines
// recall an already-set one and compute with it, so storage and recall both
// run. `Z` is in the pool to reach the last variable.
const VARIABLE_STRESS = ((r = rng(4062)) => {
  const names = ['A', 'B', 'X', 'Y', 'Z'] as const;
  const assigned: string[] = [];
  return fiveLines(() => {
    if (assigned.length > 0 && r.next() % 2 === 0) {
      return `${r.pick(assigned)} ${r.num()} ${r.pick(BINOPS)}`; // recall and use
    }
    const name = r.pick(names);
    assigned.push(name);
    return `${r.num()} ${name} =`; // set
  });
})();

// 3. The v register carried across lines: each line pushes v (the value the
// previous line printed) and keeps computing, so a wrong or un-updated v shows.
const V_REGISTER_STRESS = ((r = rng(4063)) =>
  fiveLines(() => `v ${r.num()} ${r.pick(BINOPS)}`))();

// 4. Kitchen sink: four dense lines deliberately touching everything at once —
// a zero divisor and an unknown command, a variable pushed and then reassigned
// before it's used (so the pushed copy must keep its old value), `v` woven into
// the middle of an expression, a `=` whose preceding token isn't a variable,
// Z, and a stack underflow. Short, but it hits the awkward interactions.
const KITCHEN_SINK =
  '100 7 / 3 - 2 * 0 / ~ 4 +\n' +
  '5 A = A 8 A = * A + 3 -\n' +
  'v 2 + v * 9 5 = v - B =\n' +
  'Z v - Y + = 2 Q = Q B * +\n';

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Add 26 single-letter variables to the reverse Polish calculator, and one for the last value printed. K&R exercise 4-6, solved and tested in your browser.',
  description: `${description}\n${calculator}`,
  solution,
  tests: [
    // Empty input.
    { id: 'df6464de', expectedStdout: '' },
    // Setting a variable leaves its value on the stack.
    { id: 'cf7759fa', stdin: '3 A =\n', expectedStdout: '\t3\n' },
    // Using a variable.
    { id: 'dcaf74e0', stdin: '3 A =\nA A *\n', expectedStdout: '\t3\n\t9\n' },
    // A variable starts at 0.
    { id: '09096036', stdin: 'B 1 +\n', expectedStdout: '\t1\n' },
    // Two variables.
    {
      id: 'ae0e71aa',
      stdin: '2 X =\n5 Y =\nX Y -\n',
      expectedStdout: '\t2\n\t5\n\t-3\n',
    },
    // Setting a variable again.
    {
      id: 'a3acd41a',
      stdin: '1 A =\n2 A =\nA\n',
      expectedStdout: '\t1\n\t2\n\t2\n',
    },
    // Carrying on after = on the same line.
    { id: '0e9146cd', stdin: '4 C = 1 +\nC\n', expectedStdout: '\t5\n\t4\n' },
    // A pushed variable keeps the value it had when pushed. Here `A` (0) is
    // pushed, then A is set to 5; `+` must use the pushed 0, so 0 + 5 = 5 — not
    // 5 + 5. (Catches reading the variable late, after a later reassignment.)
    { id: 'b3a02619', stdin: 'A 5 A = +\n', expectedStdout: '\t5\n' },
    // `=` with nothing below the variable: popping "the value below" finds an
    // empty stack, so exactly one `error: stack empty`, then 0 is stored.
    {
      id: 'f103e535',
      stdin: 'A =\n',
      expectedStdout: 'error: stack empty\n\t0\n',
    },
    // A and Z, the first and last.
    {
      id: 'cb20cf2a',
      stdin: '1 A = 26 Z =\nA Z +\n',
      expectedStdout: '\t26\n\t27\n',
    },
    // v starts at 0.
    { id: 'a4d3a644', stdin: 'v 1 +\n', expectedStdout: '\t1\n' },
    // v is the value just printed.
    { id: '94f7c156', stdin: '2 3 +\nv 10 *\n', expectedStdout: '\t5\n\t50\n' },
    // v changes with each value printed.
    {
      id: 'ce4b6e9e',
      stdin: '1\n2\nv v +\n',
      expectedStdout: '\t1\n\t2\n\t4\n',
    },
    // A last line with no newline prints nothing.
    { id: '228943fe', stdin: '5 A =\nA', expectedStdout: '\t5\n' },
    // Variables and v together: assigning does not touch v, which stays the
    // last *printed* value (9), so `v` here pushes 9, not the just-set 5.
    {
      id: '03d4ef71',
      stdin: '9\n5 A = v +\n',
      expectedStdout: '\t9\n\t14\n',
    },
    // `=` after a non-variable token reports it, having popped the top first.
    {
      id: 'd81382bb',
      stdin: '3 5 =\n',
      expectedStdout: 'error: no variable name\n\t3\n',
    },
    // Only capitals are variables: a lower-case word is an unknown command.
    {
      id: '21993da3',
      stdin: '1 w\n',
      expectedStdout: 'error: unknown command w\n\t1\n',
    },
    // Stress: five lines of reverse-Polish arithmetic over + - * /.
    {
      id: 'd6ca149f',
      stdin: ARITHMETIC_STRESS,
      expectedStdout: runCalculator(ARITHMETIC_STRESS, OPTS),
    },
    // Stress: five lines setting, recalling and reusing variables.
    {
      id: '2a7f340f',
      stdin: VARIABLE_STRESS,
      expectedStdout: runCalculator(VARIABLE_STRESS, OPTS),
    },
    // Stress: five lines carrying the v register across newlines.
    {
      id: '7e8e0e02',
      stdin: V_REGISTER_STRESS,
      expectedStdout: runCalculator(V_REGISTER_STRESS, OPTS),
    },
    // Stress: four dense lines throwing every feature at once (kitchen sink).
    {
      id: 'f9ea64d1',
      stdin: KITCHEN_SINK,
      expectedStdout: runCalculator(KITCHEN_SINK, OPTS),
    },
    // All 26 variables.
    {
      id: '071cf2c9',
      stdin: ALL_VARIABLES_IN,
      expectedStdout: ALL_VARIABLES_OUT,
    },
  ],
};
