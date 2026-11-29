import { ExerciseSource } from '../../../models/exercise';
import { random } from '../../utils';
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

const AB = ['a.txt', 'b.txt'];
const files = (a: string, b: string) => [
  { name: 'a.txt', content: a },
  { name: 'b.txt', content: b },
];

/** What the program prints for two files' contents. */
function compare(a: string, b: string): string {
  // A last line with no newline is still a line.
  const linesOf = (text: string) =>
    text === '' ? [] : text.replace(/\n$/, '').split('\n');
  const [x, y] = [linesOf(a), linesOf(b)];

  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if (x[i] !== y[i]) {
      return `a.txt:${i + 1}: ${x[i] ?? 'EOF'}\nb.txt:${i + 1}: ${y[i] ?? 'EOF'}\n`;
    }
  }
  return '';
}

/**
 * A random test: a file of three to six short lines over two letters, and
 * a second that's the same but for one change somewhere: a line altered,
 * dropped or repeated, the end cut off, or just the final newline gone.
 */
function stress(seed: number) {
  const r = random(seed);
  const lines = Array.from({ length: r.between(3, 6) }, () =>
    r.oneIn(5) ? '' : r.text('ab ', r.between(1, 3)),
  );
  const at = r.below(lines.length);
  const other = r.pick([
    () => lines.map((line, i) => (i === at ? `${line}b` : line)),
    () => lines.filter((_, i) => i !== at),
    () => [...lines.slice(0, at), lines[at], ...lines.slice(at)],
    () => lines.slice(0, at),
    () => lines,
  ])();
  const a = lines.map((line) => `${line}\n`).join('');
  const b = other.join('\n') + (other.length > 0 && r.oneIn(2) ? '\n' : '');

  return { args: AB, files: files(a, b), expectedStdout: compare(a, b) };
}

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Compare two files named on the command line, printing the first line where they differ. K&R exercise 7-6, solved and tested in your browser.',
  description,
  solution,
  tests: [
    // The same files.
    {
      id: 'b05be4b5',
      args: AB,
      files: files('one\ntwo\n', 'one\ntwo\n'),
      expectedStdout: '',
    },
    // Different first lines.
    {
      id: '4e3ca9f2',
      args: AB,
      files: files('x\n', 'y\n'),
      expectedStdout: 'a.txt:1: x\nb.txt:1: y\n',
    },
    // Only the first difference is printed.
    {
      id: '063971c0',
      args: AB,
      files: files('1\n2\n3\n4\n', '1\n2\nthree\nfour\n'),
      expectedStdout: 'a.txt:3: 3\nb.txt:3: three\n',
    },
    // The first file ends first.
    {
      id: 'bc3ea64a',
      args: AB,
      files: files('1\n2\n', '1\n2\n3\n'),
      expectedStdout: 'a.txt:3: EOF\nb.txt:3: 3\n',
    },
    // The second file ends first.
    {
      id: '1ad5c8fa',
      args: AB,
      files: files('1\n2\n3\n', '1\n'),
      expectedStdout: 'a.txt:2: 2\nb.txt:2: EOF\n',
    },
    // Two empty files.
    { id: '83be190a', args: AB, files: files('', ''), expectedStdout: '' },
    // One empty file.
    {
      id: '20fc4078',
      args: AB,
      files: files('', 'x\n'),
      expectedStdout: 'a.txt:1: EOF\nb.txt:1: x\n',
    },
    // A trailing blank is a difference.
    {
      id: '59599103',
      args: AB,
      files: files('x \n', 'x\n'),
      expectedStdout: 'a.txt:1: x \nb.txt:1: x\n',
    },
    // A blank line against a line of text.
    {
      id: 'f69ba04c',
      args: AB,
      files: files('a\n\nc\n', 'a\nb\nc\n'),
      expectedStdout: 'a.txt:2: \nb.txt:2: b\n',
    },
    // A missing final newline isn't a difference.
    {
      id: '06cd745d',
      args: AB,
      files: files('a\nb', 'a\nb\n'),
      expectedStdout: '',
    },
    // The names come from the arguments.
    {
      id: 'efb60430',
      args: ['new.c', 'old.c'],
      files: [
        { name: 'old.c', content: 'int x;\n' },
        { name: 'new.c', content: 'long x;\n' },
      ],
      expectedStdout: 'new.c:1: long x;\nold.c:1: int x;\n',
    },
    // 1000-character lines differing only in their last character.
    {
      id: '69e52f26',
      args: AB,
      files: files(
        'same\n' + 'x'.repeat(999) + 'a\n',
        'same\n' + 'x'.repeat(999) + 'b\n',
      ),
      expectedStdout:
        'a.txt:2: ' +
        'x'.repeat(999) +
        'a\nb.txt:2: ' +
        'x'.repeat(999) +
        'b\n',
    },
    // The longer file goes on with the very line the shorter one ended on.
    {
      id: '2e8f41c7',
      args: AB,
      files: files('x\n', 'x\nx\n'),
      expectedStdout: 'a.txt:2: EOF\nb.txt:2: x\n',
    },
    {
      id: 'd60a3b95',
      args: AB,
      files: files('x\ny\ny\n', 'x\ny\n'),
      expectedStdout: 'a.txt:3: y\nb.txt:3: EOF\n',
    },
    // A file that ends with a blank line is a line longer.
    {
      id: '7b14c9e0',
      args: AB,
      files: files('a\n\n', 'a\n'),
      expectedStdout: 'a.txt:2: \nb.txt:2: EOF\n',
    },
    // The same file twice.
    {
      id: 'f3c57a28',
      args: ['a.txt', 'a.txt'],
      files: [{ name: 'a.txt', content: 'one\ntwo\n' }],
      expectedStdout: '',
    },
    // Random pairs of files.
    { id: '0a96e4d3', ...stress(7061) },
    { id: 'c82d5f17', ...stress(7062) },
    { id: '4f7b0e69', ...stress(7063) },
    { id: 'b15c3a84', ...stress(7064) },
    { id: '69e0d7f2', ...stress(7065) },
  ],
};
