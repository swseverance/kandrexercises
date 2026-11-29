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

const FILES = [{ name: 'abc.txt', content: 'alpha\nbeta\n' }];

/** A test whose program prints through a buffer. */
const test = (commands: string[], files = FILES) =>
  stdioTest(commands, files, true);

/**
 * Sixteen random commands on three files: written a little or a lot at a
 * time, flushed or not, closed, opened again to append or to read back,
 * with marks to show what has reached the standard output so far.
 */
function stress(seed: number): ReturnType<typeof test> {
  const r = random(seed);
  const exists = new Set(['abc.txt']);
  const readers: number[] = [];
  const writers: number[] = [];
  let count = 0;
  const commands = Array.from({ length: 16 }, () => {
    const which = count === 0 ? 0 : r.below(10);

    if (which <= 2) {
      const name = r.pick(['abc.txt', 'p.txt', 'q.txt']);
      const mode = r.pick(['r', 'r', 'w', 'a', 'a']);

      if (mode !== 'r') {
        writers.push(count);
        exists.add(name);
      } else if (exists.has(name)) {
        readers.push(count);
      }
      count++;
      return `open ${name} ${mode}`;
    }
    if (which <= 4 && writers.length > 0) {
      const text = r.oneIn(4)
        ? numbered(r.pick([1000, 1021, 1030]))
        : r.text('ab ', r.between(0, 6));
      return `write ${r.pick(writers)} ${text}`;
    }
    if (which === 5 && readers.length > 0) {
      return `read ${r.pick(readers)} ${r.pick([3, 8, 2000])}`;
    }
    if (which === 6 && writers.length > 0) {
      return r.oneIn(3) ? 'flush' : `flush ${r.pick(writers)}`;
    }
    if (which === 7 && readers.length + writers.length > 0) {
      const from = r.oneIn(2) && readers.length > 0 ? readers : writers;
      const list = from.length > 0 ? from : readers;
      return `close ${list.splice(r.below(list.length), 1)[0]}`;
    }
    return 'mark';
  });

  try {
    return test(commands);
  } catch {
    // It came to depend on when a full buffer is written: try another.
    return stress(seed + 1000);
  }
}

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    "Write _flushbuf, fflush and fclose for the book's standard I/O library, so output is buffered correctly. K&R exercise 8-3, solved and tested in your browser.",
  description: `${description}\n${stdio}`,
  solution,
  tests: [
    // No commands.
    { id: 'a4c07e13', expectedStdout: '' },
    // Written, closed, read back.
    {
      id: '6e18b5d2',
      ...test([
        'open out.txt w',
        'write 0 hello',
        'close 0',
        'open out.txt r',
        'read 1 99',
      ]),
    },
    // What's printed waits in a buffer: a mark comes out before it.
    { id: 'd93f20a7', ...test(['open abc.txt r', 'read 0 99', 'mark']) },
    // fflush(NULL) flushes the standard output too.
    {
      id: '0b7e4c86',
      ...test([
        'open abc.txt r',
        'read 0 5',
        'flush',
        'mark',
        'read 0 99',
        'mark',
      ]),
    },
    // What's written to a file waits too: it isn't there to read until
    // the file is flushed.
    {
      id: 'f5a1d39c',
      ...test([
        'open out.txt w',
        'write 0 one',
        'open out.txt r',
        'read 1 99',
        'flush 0',
        'open out.txt r',
        'read 2 99',
      ]),
    },
    // Or closed.
    {
      id: '3c82e6f0',
      ...test([
        'open out.txt w',
        'write 0 one',
        'write 0 two',
        'close 0',
        'open out.txt r',
        'read 1 99',
      ]),
    },
    // Flushing one file leaves the others' buffers alone.
    {
      id: '97d0b41e',
      ...test([
        'open p.txt w',
        'open q.txt w',
        'write 0 in p',
        'write 1 in q',
        'flush 0',
        'open p.txt r',
        'open q.txt r',
        'read 2 99',
        'read 3 99',
      ]),
    },
    // fflush(NULL) flushes them all.
    {
      id: 'e26c9a53',
      ...test([
        'open p.txt w',
        'open q.txt a',
        'write 0 in p',
        'write 1 in q',
        'flush',
        'open p.txt r',
        'open q.txt r',
        'read 2 99',
        'read 3 99',
      ]),
    },
    // A file can go on being written after a flush.
    {
      id: '48f7c1b5',
      ...test([
        'open out.txt w',
        'write 0 one',
        'flush 0',
        'write 0 two',
        'flush 0',
        'flush 0',
        'write 0 three',
        'close 0',
        'open out.txt r',
        'read 1 99',
      ]),
    },
    // Appending adds to what's there; writing replaces it.
    {
      id: 'b0d35e92',
      ...test([
        'open abc.txt a',
        'write 0 gamma',
        'close 0',
        'open abc.txt r',
        'read 1 99',
        'open abc.txt w',
        'write 2 new',
        'close 2',
        'open abc.txt r',
        'read 3 99',
      ]),
    },
    // An empty line, and a line with blanks at its start and end.
    {
      id: '1e69a8c4',
      ...test([
        'open out.txt w',
        'write 0',
        'write 0   a  b  ',
        'close 0',
        'open out.txt r',
        'read 1 99',
      ]),
    },
    // A buffer holding a single character is flushed like any other.
    {
      id: 'b6e3920f',
      ...test([
        'open out.txt w',
        'write 0',
        'close 0',
        'open out.txt r',
        'read 1 99',
      ]),
    },
    // Closing a file twice.
    {
      id: '7a4d0f38',
      ...test([
        'open abc.txt r',
        'close 0',
        'close 0',
        'open out.txt w',
        'close 1',
        'close 1',
      ]),
    },
    // A closed file's place can be used again: 17 at once, any number
    // over time.
    {
      id: 'c8b216d7',
      ...test([
        ...Array.from({ length: 18 }, () => 'open abc.txt r'),
        'close 3',
        'open abc.txt r',
        'open abc.txt r',
        'read 18 5',
      ]),
    },
    {
      id: '53e9f7a1',
      ...test(
        Array.from({ length: 30 }, (_, i) => [
          `open f${i % 3}.txt a`,
          `write ${i} ${i}`,
          `close ${i}`,
        ])
          .flat()
          .concat(['open f0.txt r', 'read 30 99']),
      ),
    },
    // More than a buffer written to a file: the first 1024 characters are
    // there before any flush, and the rest after it.
    {
      id: '2f0c6b8d',
      ...test([
        'open out.txt w',
        `write 0 ${numbered(1100)}`,
        'open out.txt r',
        'read 1 2000',
        'close 0',
        'open out.txt r',
        'read 2 2000',
      ]),
    },
    // More than a buffer printed: the first 1024 characters come out
    // before the mark.
    {
      id: '9d47a3e6',
      ...test(
        ['open big.txt r', 'read 0 1500', 'mark', 'read 0 1500', 'mark'],
        [{ name: 'big.txt', content: numbered(2500) }],
      ),
    },
    // Three buffers and a bit through one file, a line at a time.
    {
      id: 'e1b85c02',
      ...test([
        'open out.txt w',
        ...Array.from({ length: 35 }, () => `write 0 ${numbered(99)}`),
        'close 0',
        'open out.txt r',
        'read 1 5000',
      ]),
    },
    // A file open for reading isn't written to, and stays readable.
    {
      id: '64a2d9f5',
      ...test(['open abc.txt r', 'write 0 lost', 'flush 0', 'read 0 99']),
    },
    // A last line with no newline.
    {
      id: '0f93c7b4',
      stdin: 'open abc.txt r\nread 0 5\nmark',
      files: FILES,
      expectedStdout: '[mark]\nok\nalpha\n',
    },
    // Random commands.
    { id: 'a7e20d61', ...stress(8031) },
    { id: '3b5c94f8', ...stress(8032) },
    { id: 'd06f1a27', ...stress(8033) },
    { id: '8c41e7b9', ...stress(8034) },
  ],
};
