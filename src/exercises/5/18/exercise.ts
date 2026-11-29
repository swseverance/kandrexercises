import { ExerciseSource } from '../../../models/exercise';
import { random } from '../../utils';
import {
  declarator,
  described,
  randomModifiers,
  randomName,
  randomType,
  respaced,
} from '../dcl-model';
import dcl from '../dcl.md' with { type: 'text' };
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

/**
 * Ten random declarations, every other one spoiled in a way that has to be
 * reported as an error, without upsetting the good line after it. The good
 * ones have their blanks varied and, now and then, parentheses they don't
 * need.
 */
const STRESS = ((r = random(5181)) =>
  Array.from({ length: 10 }, (_, i) => {
    const type = randomType(r);
    const name = randomName(r);
    const modifiers = randomModifiers(r, 4);
    let text = declarator(name, modifiers);

    if (i % 2 === 0) {
      if (r.oneIn(3)) text = `(${text})`;
      return {
        line: respaced(r, `${type} ${text}`),
        output: described(name, modifiers, type),
      };
    }

    const spoiled = r.pick([
      // An unmatched parenthesis or bracket.
      () => `${type} (${text}`,
      () => `${type} ${text})`,
      () => `${type} ${text}[5`,
      // No name, or two.
      () => `${type} ${declarator('', modifiers) || '*'}`,
      () => `${type} ${text} ${name}`,
      // Something that isn't a data type.
      () => `7 ${text}`,
      () => `* ${text}`,
    ])();

    return { line: spoiled, output: 'syntax error\n' };
  }))();

// x wrapped in 40 levels of (* ... ).
const DEEP = 'int ' + '(*'.repeat(40) + 'x' + ')'.repeat(40) + '\n';

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Make dcl, which turns C declarations into words, recover from input errors and carry on. K&R exercise 5-18, solved and tested in your browser.',
  description: `${description}\n${dcl}`,
  solution,
  tests: [
    // Empty input.
    { id: 'd47b7ffb', expectedStdout: '' },
    // A simple declaration.
    { id: '02b76e0a', stdin: 'int x\n', expectedStdout: 'x:  int\n' },
    // The book's examples.
    {
      id: '5b132ca9',
      stdin:
        'char **argv\nint (*daytab)[13]\nvoid (*comp)()\nchar (*(*x())[])()\n',
      expectedStdout:
        'argv:  pointer to pointer to char\n' +
        'daytab:  pointer to array[13] of int\n' +
        'comp:  pointer to function returning void\n' +
        'x:  function returning pointer to array[] of pointer to function returning char\n',
    },
    // A missing ).
    {
      id: '45daaace',
      stdin: 'int (*x\nint y\n',
      expectedStdout: 'syntax error\ny:  int\n',
    },
    // An extra ).
    {
      id: '5c64f62d',
      stdin: 'int x)\nint (x))\nint y\n',
      expectedStdout: 'syntax error\nsyntax error\ny:  int\n',
    },
    // No name.
    {
      id: '68e6b99c',
      stdin: 'int *\nint\nint y\n',
      expectedStdout: 'syntax error\nsyntax error\ny:  int\n',
    },
    // Extra tokens at the end of a line.
    {
      id: 'e176af26',
      stdin: 'int x y\nchar c\n',
      expectedStdout: 'syntax error\nc:  char\n',
    },
    // A missing ] doesn't swallow the next line.
    {
      id: 'bd94e597',
      stdin: 'int a[10\nchar c\n',
      expectedStdout: 'syntax error\nc:  char\n',
    },
    // Something other than a name where one is needed.
    {
      id: 'ab7ecba6',
      stdin: 'int 3x\n* x\nint y\n',
      expectedStdout: 'syntax error\nsyntax error\ny:  int\n',
    },
    // A blank line.
    {
      id: '0b7ef733',
      stdin: '\nint z\n',
      expectedStdout: 'syntax error\nz:  int\n',
    },
    // A last line with no newline.
    {
      id: '2294abf3',
      stdin: 'int x\nchar *p',
      expectedStdout: 'x:  int\np:  pointer to char\n',
    },
    // A last line with an error and no newline.
    {
      id: '82bb5e19',
      stdin: 'int x\nint (',
      expectedStdout: 'x:  int\nsyntax error\n',
    },
    // No blanks between the tokens.
    {
      id: '6f3a1d70',
      stdin: 'char**argv\nint(*daytab)[13]\n',
      expectedStdout:
        'argv:  pointer to pointer to char\n' +
        'daytab:  pointer to array[13] of int\n',
    },
    // Parentheses that aren't needed are still correct.
    {
      id: 'b05c82e9',
      stdin: 'int (x)\nchar (*(p))\nint ((f))()\n',
      expectedStdout:
        'x:  int\np:  pointer to char\nf:  function returning int\n',
    },
    // An error on every line but the last.
    {
      id: '42d96e1b',
      stdin: 'int (\n)\nint x[\nint ()\nint *q\n',
      expectedStdout:
        'syntax error\nsyntax error\nsyntax error\nsyntax error\n' +
        'q:  pointer to int\n',
    },
    // Random declarations, every other one with an error.
    {
      id: 'e7102c5a',
      stdin: STRESS.map(({ line }) => `${line}\n`).join(''),
      expectedStdout: STRESS.map(({ output }) => output).join(''),
    },
    // 40 levels of parentheses.
    {
      id: '189f86b7',
      stdin: DEEP,
      expectedStdout: 'x: ' + ' pointer to'.repeat(40) + ' int\n',
    },
  ],
};
