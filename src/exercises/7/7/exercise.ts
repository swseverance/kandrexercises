import { ExerciseSource } from '../../../models/exercise';
import { random } from '../../utils';
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

const POEM =
  'Ah Love! could you and I with Fate conspire\n' +
  'To grasp this sorry Scheme of Things entire,\n' +
  'Would not we shatter it to bits -- and then\n' +
  "Re-mould it nearer to the Heart's Desire!\n";

type File = { name: string; content: string };

/** What find prints for these options, pattern and files. */
function find(options: string, pattern: string, files: File[]): string {
  const except = options.includes('x');
  const number = options.includes('n');

  return files
    .flatMap(({ name, content }) =>
      (content === '' ? [] : content.replace(/\n$/, '').split('\n'))
        .map((line, i) => ({ line, n: i + 1 }))
        .filter(({ line }) => line.includes(pattern) !== except)
        .map(({ line, n }) => `${name}:${number ? `${n}:` : ''}${line}\n`),
    )
    .join('');
}

/**
 * A random test: two files of five short lines over two letters and a
 * blank, some of them empty, searched for a two-character pattern with a
 * random choice of options.
 */
function stress(seed: number) {
  const r = random(seed);
  const files = ['one.txt', 'two.txt'].map((name) => ({
    name,
    content:
      Array.from({ length: 5 }, () =>
        r.oneIn(5) ? '' : r.text('ab ', r.between(1, 5)),
      ).join('\n') + (r.oneIn(2) ? '\n' : 'b'),
  }));
  const options = r.pick(['', 'n', 'x', 'xn', 'nx']);
  const pattern = r.pick(['ab', 'a ', 'ba', 'bb']);

  return {
    args: [
      ...(options ? [`-${options}`] : []),
      pattern,
      ...files.map((f) => f.name),
    ],
    files,
    expectedStdout: find(options, pattern, files),
  };
}

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Make the pattern-finding program read the files named as arguments, or the standard input. K&R exercise 7-7, solved and tested in your browser.',
  description,
  solution,
  tests: [
    // The standard input, without file names.
    {
      id: '48ce5957',
      args: ['ould'],
      stdin: POEM,
      expectedStdout:
        'Ah Love! could you and I with Fate conspire\n' +
        'Would not we shatter it to bits -- and then\n' +
        "Re-mould it nearer to the Heart's Desire!\n",
    },
    // The standard input, numbered.
    {
      id: '97edb7ac',
      args: ['-n', 'ould'],
      stdin: POEM,
      expectedStdout:
        '1:Ah Love! could you and I with Fate conspire\n' +
        '3:Would not we shatter it to bits -- and then\n' +
        "4:Re-mould it nearer to the Heart's Desire!\n",
    },
    // One named file.
    {
      id: 'b7c6be58',
      args: ['Scheme', 'poem.txt'],
      files: [{ name: 'poem.txt', content: POEM }],
      expectedStdout: 'poem.txt:To grasp this sorry Scheme of Things entire,\n',
    },
    // Two files, in the order named.
    {
      id: '69dffd3b',
      args: ['cat', 'b.txt', 'a.txt'],
      files: [
        { name: 'a.txt', content: 'a cat\nno\n' },
        { name: 'b.txt', content: 'no\nb cat\n' },
      ],
      expectedStdout: 'b.txt:b cat\na.txt:a cat\n',
    },
    // Line numbers start again for each file.
    {
      id: 'fd618a47',
      args: ['-n', 'x', 'a.txt', 'b.txt'],
      files: [
        { name: 'a.txt', content: 'x1\ny\nx3\n' },
        { name: 'b.txt', content: 'y\nx2\n' },
      ],
      expectedStdout: 'a.txt:1:x1\na.txt:3:x3\nb.txt:2:x2\n',
    },
    // -x: the lines that don't match.
    {
      id: '3bea2714',
      args: ['-x', 'ould', 'poem.txt'],
      files: [{ name: 'poem.txt', content: POEM }],
      expectedStdout: 'poem.txt:To grasp this sorry Scheme of Things entire,\n',
    },
    // -xn together.
    {
      id: 'f4be54aa',
      args: ['-xn', 'a', 'f.txt'],
      files: [{ name: 'f.txt', content: 'a\nb\na\nc\n' }],
      expectedStdout: 'f.txt:2:b\nf.txt:4:c\n',
    },
    // No matches.
    {
      id: 'd0a619ec',
      args: ['zzz', 'poem.txt'],
      files: [{ name: 'poem.txt', content: POEM }],
      expectedStdout: '',
    },
    // A last line with no newline still ends with one.
    {
      id: '92fdf9c0',
      args: ['x', 'a.txt', 'b.txt'],
      files: [
        { name: 'a.txt', content: 'x1\nx2' },
        { name: 'b.txt', content: 'x3\n' },
      ],
      expectedStdout: 'a.txt:x1\na.txt:x2\nb.txt:x3\n',
    },
    // An empty file.
    {
      id: '9ffd8b8f',
      args: ['x', 'empty.txt', 'a.txt'],
      files: [
        { name: 'empty.txt', content: '' },
        { name: 'a.txt', content: 'x\n' },
      ],
      expectedStdout: 'a.txt:x\n',
    },
    // A blank line doesn't match, so -x prints it, as a line of its own.
    {
      id: '5c0e8a73',
      args: ['-x', 'a', 'f.txt'],
      files: [{ name: 'f.txt', content: 'a\n\nb\n\n' }],
      expectedStdout: 'f.txt:\nf.txt:b\nf.txt:\n',
    },
    // The pattern at the start, at the end, and as the whole line; a
    // capital doesn't match.
    {
      id: 'e17d42b6',
      args: ['-n', 'cat', 'f.txt'],
      files: [{ name: 'f.txt', content: 'cat one\ntwo cat\ncat\nCat\nca t\n' }],
      expectedStdout: 'f.txt:1:cat one\nf.txt:2:two cat\nf.txt:3:cat\n',
    },
    // -x and -n as separate options, reading the standard input.
    {
      id: '938b6fd0',
      args: ['-x', '-n', 'a'],
      stdin: 'a\nb\nab\nc',
      expectedStdout: '2:b\n4:c\n',
    },
    // Random files, patterns and options.
    { id: '2d4a7c91', ...stress(7071) },
    { id: 'f60b1e35', ...stress(7072) },
    { id: '87c3d9a4', ...stress(7073) },
    { id: '1b95e06f', ...stress(7074) },
  ],
};
