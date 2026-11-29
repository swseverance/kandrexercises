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

// A parameter that's a pointer to a function taking a parameter that's a
// pointer to a function taking ... 20 levels deep, and its description.
let param = 'int';
let words = 'int';
for (let i = 0; i < 20; i++) {
  param = `int (*)(${param})`;
  words = `pointer to function taking (${words}) returning int`;
}

/**
 * Random declarations with qualifiers and parameters: each function takes
 * up to two, named or not, which may themselves be pointers, arrays or
 * pointers to functions. The blanks between tokens vary.
 */
function stress(seed: number) {
  const r = random(seed);
  const declarations = Array.from({ length: 4 }, () => {
    const type = randomType(r, true);
    const name = randomName(r);
    const modifiers = randomModifiers(r, 3, {
      parameters: true,
      qualifiers: true,
    });

    return {
      line: respaced(r, `${type} ${declarator(name, modifiers)}`),
      output: described(name, modifiers, type),
    };
  });

  return {
    stdin: declarations.map(({ line }) => `${line}\n`).join(''),
    expectedStdout: declarations.map(({ output }) => output).join(''),
  };
}

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Expand dcl, which turns C declarations into words, to handle parameter types and const. K&R exercise 5-20, solved and tested in your browser.',
  description: `${description}\n${dcl}`,
  solution,
  tests: [
    // Empty input.
    { id: '172771c2', expectedStdout: '' },
    // Declarations dcl already handled.
    {
      id: '26494744',
      stdin: 'int x\nchar (*(*x())[])()\n',
      expectedStdout:
        'x:  int\n' +
        'x:  function returning pointer to array[] of pointer to function returning char\n',
    },
    // const before the data type.
    {
      id: '3081f93c',
      stdin: 'const char *s\n',
      expectedStdout: 's:  pointer to const char\n',
    },
    // volatile, and both qualifiers.
    {
      id: '5941fc55',
      stdin: 'volatile int v\nconst volatile int cv\n',
      expectedStdout: 'v:  volatile int\ncv:  const volatile int\n',
    },
    // One parameter.
    {
      id: 'f37ae445',
      stdin: 'int f(int)\n',
      expectedStdout: 'f:  function taking (int) returning int\n',
    },
    // Named parameters.
    {
      id: '402c7ddf',
      stdin: 'int f(char *s, int n)\n',
      expectedStdout:
        'f:  function taking (pointer to char, int) returning int\n',
    },
    // Unnamed parameters, with const.
    {
      id: 'db1485bd',
      stdin: 'char *strcpy(char *, const char *)\n',
      expectedStdout:
        'strcpy:  function taking (pointer to char, pointer to const char) returning pointer to char\n',
    },
    // An array parameter.
    {
      id: '327f30a3',
      stdin: 'int main(int argc, char *argv[])\n',
      expectedStdout:
        'main:  function taking (int, array[] of pointer to char) returning int\n',
    },
    // A pointer-to-function parameter with its own parameters.
    {
      id: '801934d5',
      stdin:
        'void qsort(void *v[], int left, int right, int (*comp)(void *, void *))\n',
      expectedStdout:
        'qsort:  function taking (array[] of pointer to void, int, int, pointer to function taking (pointer to void, pointer to void) returning int) returning void\n',
    },
    // An unnamed pointer-to-function parameter.
    {
      id: '748ba84f',
      stdin: 'void signal(int, void (*)(int))\n',
      expectedStdout:
        'signal:  function taking (int, pointer to function taking (int) returning void) returning void\n',
    },
    // A pointer to a function with parameters.
    {
      id: '2e0c1bbd',
      stdin: 'int *(*fp)(const char *)\n',
      expectedStdout:
        'fp:  pointer to function taking (pointer to const char) returning pointer to int\n',
    },
    // Empty parentheses.
    {
      id: '084f0698',
      stdin: 'int f()\n',
      expectedStdout: 'f:  function returning int\n',
    },
    // Arrays with sizes, in a declaration and in a parameter.
    {
      id: '5c2b90e7',
      stdin: 'int (*daytab)[13]\nvoid f(char buf[100], int m[2][3])\n',
      expectedStdout:
        'daytab:  pointer to array[13] of int\n' +
        'f:  function taking (array[100] of char, array[2] of array[3] of int) returning void\n',
    },
    // No blanks between the tokens.
    {
      id: 'f1a47d36',
      stdin: 'char**argv\nint(*f)(int,char*)\n',
      expectedStdout:
        'argv:  pointer to pointer to char\n' +
        'f:  pointer to function taking (int, pointer to char) returning int\n',
    },
    // A qualifier in a parameter, and on the type a function returns.
    {
      id: '08e3b6c9',
      stdin: 'const char *name(volatile int v, const volatile char *)\n',
      expectedStdout:
        'name:  function taking (volatile int, pointer to const volatile char) returning pointer to const char\n',
    },
    // A function with no parameters among ones that have them.
    {
      id: 'd6950a2f',
      stdin: 'int (*get(int))()\n',
      expectedStdout:
        'get:  function taking (int) returning pointer to function returning int\n',
    },
    // Random declarations.
    { id: '7e4c1b85', ...stress(5201) },
    { id: '2a90f6d3', ...stress(5202) },
    { id: 'c3d8e041', ...stress(5203) },
    // A last line with no newline.
    { id: '69f41de1', stdin: 'const int c', expectedStdout: 'c:  const int\n' },
    // Parameters nested 20 deep.
    {
      id: 'fb36fcbf',
      stdin: `void f(${param})\n`,
      expectedStdout: `f:  function taking (${words}) returning void\n`,
    },
  ],
};
