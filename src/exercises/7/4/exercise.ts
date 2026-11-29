import { ExerciseSource } from '../../../models/exercise';
import { random } from '../../utils';
import { minscanfOutput } from '../scanf-model';
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

const test = (format: string, stdin: string) => ({
  args: [format],
  stdin,
  expectedStdout: minscanfOutput(format, stdin),
});

/**
 * A random test of one conversion: eight values of the kind it reads, in
 * every form it accepts, with blanks, tabs and newlines between them.
 */
function stress(seed: number, format: string, values: () => string[]) {
  const r = random(seed);
  const pool = values();
  const stdin =
    Array.from({ length: 8 }, () => r.pick(pool))
      .map((value) => value + r.pick([' ', ' ', '\n', '\t ', '  ']))
      .join('') + r.pick(pool);

  return test(format, stdin);
}

const INTEGERS = () => [
  '0',
  '7',
  '-7',
  '+42',
  '2147483647',
  '-2147483648',
  '007',
];
const NUMBERS = () => [
  '1.5',
  '-2',
  '3e2',
  '.25',
  '1e-3',
  '100000',
  '1234567',
  '0.1',
  '+6.',
];

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Write a private version of scanf, like minprintf, handling the common conversions with field widths. K&R exercise 7-4, solved and tested in your browser.',
  description,
  solution,
  tests: [
    // Empty input.
    { id: '59403f33', args: ['%d'], expectedStdout: '' },
    // Integers.
    {
      id: '5f504138',
      args: ['%d'],
      stdin: '1 2 3\n',
      expectedStdout: '1\n2\n3\n',
    },
    // Signs, and white space between values.
    {
      id: '2133be4f',
      args: ['%d'],
      stdin: '-5\n\n\t+7   0\n',
      expectedStdout: '-5\n7\n0\n',
    },
    // Reading stops at something that isn't a number.
    {
      id: '32025029',
      args: ['%d'],
      stdin: '4 5 x 6\n',
      expectedStdout: '4\n5\n',
    },
    // Hexadecimal and octal.
    {
      id: '8391eae8',
      args: ['%x'],
      stdin: 'ff 10 0x1A\n',
      expectedStdout: '255\n16\n26\n',
    },
    {
      id: '58265a10',
      args: ['%o'],
      stdin: '17 10\n',
      expectedStdout: '15\n8\n',
    },
    // Floating point.
    {
      id: '8874808c',
      args: ['%f'],
      stdin: '1.5 -2 3e2 .25\n',
      expectedStdout: '1.5\n-2\n300\n0.25\n',
    },
    // Strings stop at white space.
    {
      id: '51983ed6',
      args: ['%s'],
      stdin: 'hello  world\n\tagain\n',
      expectedStdout: 'hello\nworld\nagain\n',
    },
    // %c reads every character, white space too.
    {
      id: '8e1ca2f6',
      args: ['%c'],
      stdin: 'ab c\n',
      expectedStdout: '[a]\n[b]\n[ ]\n[c]\n[\n]\n',
    },
    // A field width.
    {
      id: '43694131',
      args: ['%2d'],
      stdin: '12345\n',
      expectedStdout: '12\n34\n5\n',
    },
    // Other characters must match.
    {
      id: '74399be8',
      args: ['x=%d;'],
      stdin: 'x=1;x=2;\n',
      expectedStdout: '1\n2\n',
    },
    // A mismatch stops reading.
    {
      id: '5c084427',
      args: ['x=%d;'],
      stdin: 'x=1;y=2;\n',
      expectedStdout: '1\n',
    },
    // White space in the format matches any amount, including none.
    {
      id: '43574ece',
      args: [' %d ,'],
      stdin: '1,  2 ,\n3,\n',
      expectedStdout: '1\n2\n3\n',
    },
    // %% matches a percent sign.
    {
      id: '2e57d62b',
      args: ['%d%%'],
      stdin: '50%25%\n',
      expectedStdout: '50\n25\n',
    },
    // A last value with no newline after it.
    { id: '784937bb', args: ['%d'], stdin: '8 9', expectedStdout: '8\n9\n' },
    // A width counts the sign, and cuts a number wherever it falls.
    { id: '3c8e5a17', ...test('%3d', '1234567 -89 +5\n') },
    // Hexadecimal in both cases, with and without 0x, and negative.
    { id: 'a05d7f42', ...test('%x', 'FF 0x10 0Xab -1 7fffffff\n') },
    { id: 'e7b12c96', ...test('%2x', 'abcdef\n') },
    // Octal stops at a digit that isn't octal.
    { id: '51f4d0e8', ...test('%o', '777 -1 18\n') },
    // Exponents, and what a float can't hold.
    { id: 'c9306b5d', ...test('%f', '1e3 -.5e-1 100000 1234567 16777217\n') },
    // A width splits a string too.
    { id: '0e62a8f3', ...test('%5s', 'abcdefgh ij\n') },
    // %c with a width reads that many characters.
    { id: '84d9c1b7', ...test('%3c', 'ab cd\nxyz') },
    // White space before %c skips white space.
    { id: '6f25e0a4', ...test(' %c', 'a b\n\tc\n') },
    // Characters after the conversion have to match as well.
    { id: 'b71a94d2', ...test('(%d)', '(1)(2) (3)\n') },
    { id: '2a48f6c0', ...test('%d,%%', '5,%6,%7;%8,%\n') },
    // More to match after a %%.
    { id: '9e2d7c05', ...test('%d%%;', '5%;6%;7;\n') },
    // A %% before the conversion, with no width on the %s.
    { id: '3f8a1b6d', ...test('%%%s ', '%abc %de\n%f %') },
    // Random values of each kind.
    { id: 'd5e03b89', ...stress(7041, '%d', INTEGERS) },
    { id: '19c7a2f6', ...stress(7042, '%4d', INTEGERS) },
    { id: '73f0d5e1', ...stress(7043, '%f', NUMBERS) },
    {
      id: 'f8a16c34',
      ...stress(7044, '%x', () => [
        '0',
        'ff',
        'FF',
        '0x1A',
        'deadbeef',
        '-1',
        '10',
      ]),
    },
    {
      id: '40b9e7d5',
      ...stress(7045, '%3s', () => ['a', 'abc', 'abcd', 'x-y_z!', '%d', '12']),
    },
  ],
};
