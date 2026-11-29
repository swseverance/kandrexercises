import { ExerciseSource } from '../../../models/exercise';
import { random } from '../../utils';
import { sprintf } from '../printf-model';
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

/**
 * Ten random lines: a conversion of each kind with a random choice of the
 * flags that mean something for it, a width and a precision, and a value
 * from the awkward ones (zero, negative, the largest there is). Brackets
 * round each show where the padding went.
 *
 * The floating-point values never sit exactly halfway between two
 * roundings, where C and this model's arithmetic could differ.
 */
function stress(seed: number) {
  const r = random(seed);
  const some = (flags: string) => [...flags].filter(() => r.oneIn(3)).join('');
  const width = (max: number) => (r.oneIn(3) ? '' : `${r.between(1, max)}`);
  const precision = (max: number) => (r.oneIn(2) ? '' : `.${r.below(max + 1)}`);

  const kinds = [
    () => ({
      spec: `%${some('-+ 0')}${width(8)}${precision(4)}${r.pick('di')}`,
      value: r.pick([
        '0',
        '7',
        '-7',
        '42',
        '-1234',
        '2147483647',
        '-2147483648',
      ]),
    }),
    () => {
      const conversion = r.pick('ouxX');
      return {
        spec: `%${some(conversion === 'u' ? '-0' : '-0#')}${width(10)}${precision(4)}${conversion}`,
        value: r.pick(['0', '8', '255', '4096', '4294967295']),
      };
    },
    () => ({
      spec: `%${some('-+ 0#')}${width(12)}${precision(5)}${r.pick('feEgG')}`,
      value: r.pick([
        ...['0', '3.14159', '-2.71828', '0.1', '12345.6789', '-99999.9'],
        ...['0.000123457', '100000.1', '-0.00001234', '7'],
      ]),
    }),
    () => ({
      spec: `%${some('-')}${width(4)}c`,
      value: r.pick(['A', 'z', '%', '7']),
    }),
    () => ({
      spec: `%${some('-')}${width(8)}${precision(4)}s`,
      value: r.pick(['hello world', 'hi', 'x', '']),
    }),
  ];
  const lines = Array.from({ length: 10 }, (_, i) => {
    const { spec, value } = kinds[i % kinds.length]();
    return { format: `[${spec}]`, value };
  });

  return {
    stdin: lines.map(({ format, value }) => `${format}\t${value}\n`).join(''),
    expectedStdout: lines
      .map(({ format, value }) => `${sprintf(format, value)}\n`)
      .join(''),
  };
}

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Extend minprintf with more of printf: flags, field widths, precisions and more conversions. K&R exercise 7-3, solved and tested in your browser.',
  description,
  solution,
  tests: [
    // Empty input.
    { id: 'f1104a86', expectedStdout: '' },
    // Plain conversions, with text around them.
    {
      id: '81eb9c20',
      stdin: 'n=%d!\t42\n%i\t-9\n%s\thello world\n',
      expectedStdout: 'n=42!\n-9\nhello world\n',
    },
    // Field widths, right and left justified.
    {
      id: '4f6a31c6',
      stdin: '[%5d]\t42\n[%-5d]\t42\n[%-8s]\thi\n',
      expectedStdout: '[   42]\n[42   ]\n[hi      ]\n',
    },
    // Zero padding, signs and blanks.
    {
      id: 'c19443df',
      stdin: '[%05d]\t-42\n[%+d]\t7\n[% d]\t7\n[%+05d]\t7\n',
      expectedStdout: '[-0042]\n[+7]\n[ 7]\n[+0007]\n',
    },
    // Octal, hexadecimal and unsigned.
    {
      id: '837de5e4',
      stdin: '%o\t8\n%x\t255\n%X\t255\n%u\t4294967295\n',
      expectedStdout: '10\nff\nFF\n4294967295\n',
    },
    // The # flag.
    {
      id: '327ff1db',
      stdin: '%#o\t8\n%#x\t255\n%#X\t255\n',
      expectedStdout: '010\n0xff\n0XFF\n',
    },
    // Characters.
    {
      id: 'ea4ff20b',
      stdin: '[%c]\tA\n[%3c]\tz\n',
      expectedStdout: '[A]\n[  z]\n',
    },
    // A precision on a string and an integer.
    {
      id: 'd8020955',
      stdin: '[%.3s]\thello\n[%6.2s]\thello\n[%.4d]\t7\n',
      expectedStdout: '[hel]\n[    he]\n[0007]\n',
    },
    // Floating point.
    {
      id: '1e05ae8f',
      stdin:
        '%f\t3.14159\n%.2f\t3.14159\n[%10.3f]\t-1.5\n%e\t12345.678\n%E\t0.000123\n%g\t0.0001\n%G\t1e-10\n%g\t100000\n%g\t1000000\n',
      expectedStdout:
        '3.141590\n3.14\n[    -1.500]\n1.234568e+04\n1.230000E-04\n0.0001\n1E-10\n100000\n1e+06\n',
    },
    // %% alone and with a conversion.
    {
      id: '5aac57b1',
      stdin: '100%%\t\n%d%%\t50\n',
      expectedStdout: '100%\n50%\n',
    },
    // A last line with no newline.
    { id: 'd61d6669', stdin: '%d\t1', expectedStdout: '1\n' },
    // A 300-character field.
    {
      id: '9ad6ae9e',
      stdin: '[%300d]\t1\n[%-300s]\tx\n',
      expectedStdout:
        '[' + ' '.repeat(299) + '1]\n[x' + ' '.repeat(299) + ']\n',
    },
    // A precision of 0: nothing at all for an integer 0, no point for a
    // number, unless # asks for one.
    {
      id: '6a3f9d02',
      stdin: '[%.0d]\t0\n[%.0f]\t2.7\n[%#.0f]\t2.7\n[%#.0e]\t2.7\n',
      expectedStdout: '[]\n[3]\n[3.]\n[3.e+00]\n',
    },
    // %g keeps trailing zeros only with #.
    {
      id: 'e1c84b57',
      stdin: '[%g]\t2.50\n[%#g]\t2.50\n[%.3g]\t1234.5678\n[%.10g]\t0.1\n',
      expectedStdout: '[2.5]\n[2.50000]\n[1.23e+03]\n[0.1]\n',
    },
    // - beats 0, + beats a blank, and a precision turns 0 off for integers.
    {
      id: '0d72a6e4',
      stdin: '[%-05d]\t42\n[%+ d]\t42\n[%08.3d]\t42\n[%#010x]\t255\n',
      expectedStdout: '[42   ]\n[+42]\n[     042]\n[0x000000ff]\n',
    },
    // The largest and smallest values.
    {
      id: 'b95e3c18',
      stdin:
        '%d\t-2147483648\n%d\t2147483647\n%x\t4294967295\n%o\t4294967295\n',
      expectedStdout: '-2147483648\n2147483647\nffffffff\n37777777777\n',
    },
    // An empty string, and a character in a wide field.
    {
      id: '48f1d7c3',
      stdin: '[%s]\t\n[%5s]\t\n[%-3c]\tq\n',
      expectedStdout: '[]\n[     ]\n[q  ]\n',
    },
    // Random conversions.
    { id: 'c26a0f95', ...stress(7031) },
    { id: '75b8e4d1', ...stress(7032) },
    { id: 'f309c7a6', ...stress(7033) },
    { id: '1e64d2b8', ...stress(7034) },
  ],
};
