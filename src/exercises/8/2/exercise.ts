import { ExerciseSource } from '../../../models/exercise';
import { random } from '../../utils';
import { stdioTest } from '../stdio-model';
import stdio from '../stdio.md' with { type: 'text' };
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

// n characters, "000|001|...": every position reads differently.
const numbered = (n: number) =>
  Array.from(
    { length: Math.ceil(n / 4) },
    (_, k) => String(k % 1000).padStart(3, '0') + '|',
  )
    .join('')
    .slice(0, n);

const FILES = [
  { name: 'empty.txt', content: '' },
  { name: 'one.txt', content: 'x' },
  { name: 'abc.txt', content: 'alpha\nbeta\n' },
  // A buffer and a bit: the library's buffer holds 1024.
  { name: 'big.txt', content: numbered(1030) },
];

/**
 * Fourteen random commands: files that exist and don't, opened in every
 * mode and a bad one, and read a little at a time in no order, so each
 * open file has to keep its own place and its own buffer.
 */
function stress(seed: number) {
  const r = random(seed);
  const exists = new Set(FILES.map((file) => file.name));
  const opened: number[] = [];
  let count = 0;
  const commands = Array.from({ length: 14 }, () => {
    if (opened.length === 0 || r.oneIn(3)) {
      const name = r.pick([...FILES.map((file) => file.name), 'new.txt']);
      const mode = r.pick(['r', 'r', 'r', 'r', 'w', 'a', 'x']);

      if (mode === 'w' || mode === 'a' || (mode === 'r' && exists.has(name))) {
        opened.push(count);
        exists.add(name);
      }
      count++;
      return `open ${name} ${mode}`;
    }
    return `read ${r.pick(opened)} ${r.pick([1, 2, 5, 1023, 1024, 1025, r.between(1, 9)])}`;
  });

  return stdioTest(commands, FILES);
}

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    "Rewrite fopen and _fillbuf from the book's standard I/O library with bit-fields instead of bit operations. K&R exercise 8-2, solved and tested in your browser.",
  description: `${description}\n${stdio}`,
  solution,
  tests: [
    // No commands.
    { id: 'f3a81c07', expectedStdout: '' },
    // A file read in one go, with room to spare: the end is found.
    {
      id: '5b0e92d4',
      ...stdioTest(['open abc.txt r', 'read 0 100'], FILES),
    },
    // Exactly as many characters as there are: the end isn't found until
    // the next read.
    {
      id: 'c2d47a1e',
      ...stdioTest(
        ['open abc.txt r', 'read 0 11', 'read 0 1', 'read 0 1'],
        FILES,
      ),
    },
    // A little at a time.
    {
      id: '8e61f0b3',
      ...stdioTest(
        ['open abc.txt r', 'read 0 1', 'read 0 4', 'read 0 3', 'read 0 9'],
        FILES,
      ),
    },
    // An empty file, and a file of one character.
    {
      id: '1d95c6a8',
      ...stdioTest(
        [
          'open empty.txt r',
          'open one.txt r',
          'read 0 5',
          'read 1 1',
          'read 1 1',
        ],
        FILES,
      ),
    },
    // A file that isn't there, and modes that aren't modes.
    {
      id: 'a70b3e52',
      ...stdioTest(
        [
          'open nope.txt r',
          'open abc.txt x',
          'open abc.txt',
          'open abc.txt R',
          'open abc.txt r',
          'read 4 5',
        ],
        FILES,
      ),
    },
    // The same file open twice: each has its own place in it.
    {
      id: '4f2c8d19',
      ...stdioTest(
        [
          'open abc.txt r',
          'open abc.txt r',
          'read 0 3',
          'read 1 6',
          'read 0 3',
          'read 1 99',
          'read 0 99',
        ],
        FILES,
      ),
    },
    // Two files read by turns: each has its own buffer.
    {
      id: 'e9d05b74',
      ...stdioTest(
        [
          'open abc.txt r',
          'open big.txt r',
          'read 0 2',
          'read 1 8',
          'read 0 4',
          'read 1 8',
          'read 0 99',
        ],
        FILES,
      ),
    },
    // Across the end of the first buffer, and on to the end of the file.
    {
      id: '36b7e0c5',
      ...stdioTest(
        ['open big.txt r', 'read 0 1020', 'read 0 8', 'read 0 1', 'read 0 99'],
        FILES,
      ),
    },
    // A file of exactly one buffer, read to its last character and past.
    {
      id: '07c1a9f6',
      ...stdioTest(
        ['open full.txt r', 'read 0 1024', 'read 0 1'],
        [{ name: 'full.txt', content: numbered(1024) }],
      ),
    },
    // A file opened for writing or appending can't be read, and isn't at
    // its end either.
    {
      id: 'd4e83b20',
      ...stdioTest(
        ['open out.txt w', 'open abc.txt a', 'read 0 5', 'read 1 5'],
        FILES,
      ),
    },
    // "w" empties a file that's there; "a" leaves it as it was.
    {
      id: '9a5f17c3',
      ...stdioTest(
        [
          'open abc.txt a',
          'open abc.txt r',
          'read 1 99',
          'open one.txt w',
          'open one.txt r',
          'read 3 99',
        ],
        FILES,
      ),
    },
    // "w" and "a" make a file that isn't there, which can then be read.
    {
      id: '62c0d8e7',
      ...stdioTest(
        [
          'open new.txt r',
          'open new.txt w',
          'open new.txt r',
          'read 2 5',
          'open other.txt a',
          'open other.txt r',
          'read 4 5',
        ],
        FILES,
      ),
    },
    // 17 files can be open at once, after stdin, stdout and stderr; a
    // file that failed to open takes no place.
    {
      id: 'b1479e0d',
      ...stdioTest(
        [
          'open nope.txt r',
          ...Array.from({ length: 19 }, () => 'open abc.txt r'),
          'read 17 5',
          'read 1 5',
        ],
        FILES,
      ),
    },
    // A last line with no newline.
    {
      id: '2e06f4b9',
      stdin: 'open abc.txt r\nread 0 5',
      files: FILES,
      expectedStdout: 'ok\nalpha\n',
    },
    // Random commands.
    { id: '7d3b62a0', ...stress(8021) },
    { id: 'f08e1c54', ...stress(8022) },
    { id: '15a9d7e3', ...stress(8023) },
  ],
};
