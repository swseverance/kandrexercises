import { ExerciseSource } from '../../../models/exercise';
import { random } from '../../utils';
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

// Every printable ASCII character, from the blank to the tilde.
const PRINTABLE = Array.from({ length: 95 }, (_, i) =>
  String.fromCharCode(32 + i),
).join('');

/** What the program prints when it's run under this name. */
const convert = (program: string, input: string): string =>
  program === 'lower'
    ? input.replace(/[A-Z]/g, (c) => c.toLowerCase())
    : program === 'upper'
      ? input.replace(/[a-z]/g, (c) => c.toUpperCase())
      : input;

/** Three short lines of letters in both cases, digits and punctuation. */
function stress(seed: number, program: string) {
  const r = random(seed);
  const stdin = Array.from({ length: 3 }, () =>
    r.text('abzABZ09 @[`{', r.between(4, 12)),
  )
    .map((line) => `${line}\n`)
    .join('');

  return { program, stdin, expectedStdout: convert(program, stdin) };
}

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Convert the input to lower or upper case depending on the name the program is run as, found in argv[0]. K&R exercise 7-1, solved and tested in your browser.',
  description,
  solution,
  tests: [
    // Empty input.
    { id: 'ec9bf963', program: 'lower', expectedStdout: '' },
    // Run as lower.
    {
      id: 'bcf5f0b7',
      program: 'lower',
      stdin: 'Hello, World!\n',
      expectedStdout: 'hello, world!\n',
    },
    // Run as upper.
    {
      id: '1c245eac',
      program: 'upper',
      stdin: 'Hello, World!\n',
      expectedStdout: 'HELLO, WORLD!\n',
    },
    // A path before the name.
    {
      id: '20e55b65',
      program: '/usr/local/bin/upper',
      stdin: 'abc\n',
      expectedStdout: 'ABC\n',
    },
    {
      id: 'ffbb282d',
      program: './lower',
      stdin: 'ABC\n',
      expectedStdout: 'abc\n',
    },
    // Any other name copies the input.
    { id: '6d7a1a9c', stdin: 'MiXeD\n', expectedStdout: 'MiXeD\n' },
    // The whole name has to match.
    {
      id: '20534a56',
      program: 'uppercase',
      stdin: 'MiXeD\n',
      expectedStdout: 'MiXeD\n',
    },
    // A directory named upper doesn't count.
    {
      id: 'fb7c56f5',
      program: 'upper/lower',
      stdin: 'MiXeD\n',
      expectedStdout: 'mixed\n',
    },
    // Nor does the name in the middle of a path.
    {
      id: 'a94e0d37',
      program: '/opt/lower/bin/cat',
      stdin: 'MiXeD\n',
      expectedStdout: 'MiXeD\n',
    },
    // Digits and punctuation are unchanged.
    {
      id: 'cade7a9e',
      program: 'upper',
      stdin: 'a1!b z{\n',
      expectedStdout: 'A1!B Z{\n',
    },
    // Non-ASCII characters pass through.
    {
      id: '52d0863f',
      program: 'upper',
      stdin: 'été\n',
      expectedStdout: 'éTé\n',
    },
    // Several lines, as lower.
    {
      id: 'f5cb013e',
      program: 'lower',
      stdin: 'ONE\n\nTwo\n',
      expectedStdout: 'one\n\ntwo\n',
    },
    // A last line with no newline.
    { id: '2323358f', program: 'upper', stdin: 'end', expectedStdout: 'END' },
    // Names that are nearly right: a capital, an ending, nothing at all.
    {
      id: '4c8e17a3',
      program: 'Upper',
      stdin: 'MiXeD\n',
      expectedStdout: 'MiXeD\n',
    },
    {
      id: 'b2f60d95',
      program: 'lower.c',
      stdin: 'MiXeD\n',
      expectedStdout: 'MiXeD\n',
    },
    // The characters either side of the letters stay as they are.
    {
      id: 'e905a7c1',
      program: 'upper',
      stdin: '@AZ[`az{\n',
      expectedStdout: '@AZ[`AZ{\n',
    },
    {
      id: '7d1b3f48',
      program: 'lower',
      stdin: '@AZ[`az{\n',
      expectedStdout: '@az[`az{\n',
    },
    // Every printable ASCII character.
    {
      id: '1e949aab',
      program: 'upper',
      stdin: PRINTABLE + '\n',
      expectedStdout: convert('upper', PRINTABLE + '\n'),
    },
    // Random lines, under each name.
    { id: '36a0c5e2', ...stress(7011, 'lower') },
    { id: 'f84d92b7', ...stress(7012, 'upper') },
    { id: '0c57e6a9', ...stress(7013, 'main') },
  ],
};
