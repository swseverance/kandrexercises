import { ExerciseSource } from '../../../models/exercise';
import { random } from '../../utils';
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

/** The book's hash function, as the table uses it. */
function hash(name: string): number {
  let value = 0;
  for (const c of name) value = (c.charCodeAt(0) + 31 * value) >>> 0;
  return value % 101;
}

// Four two-letter names that hash to the same bucket, so they share a
// chain: undef has to unlink from its start, its middle and its end.
const CHAIN = ((): string[] => {
  const letters = 'abcdefghijklmnopqrstuvwxyz';
  const buckets = new Map<number, string[]>();

  for (const a of letters) {
    for (const b of letters) {
      const names = buckets.get(hash(a + b)) ?? [];
      names.push(a + b);
      buckets.set(hash(a + b), names);
      if (names.length === 4) return names;
    }
  }
  return [];
})();

/** What the program prints for these command lines. */
function run(commands: string[]): string {
  const table = new Map<string, string>();
  let output = '';

  for (const line of commands) {
    const [command, name = '', ...rest] = line.split(' ');
    if (command === 'define') table.set(name, rest.join(' '));
    else if (command === 'undef') table.delete(name);
    else if (command === 'lookup')
      output += `${table.get(name) ?? 'undefined'}\n`;
  }

  return output;
}

const test = (commands: string[]) => ({
  stdin: commands.map((line) => `${line}\n`).join(''),
  expectedStdout: run(commands),
});

const lookups = CHAIN.map((name) => `lookup ${name}`);
const defines = CHAIN.map((name, i) => `define ${name} ${i}`);

/**
 * Twenty random commands over the four names that share a chain and two
 * that don't, so names are removed, put back and replaced in every order.
 */
function stress(seed: number) {
  const r = random(seed);
  const names = [...CHAIN, 'x', 'longer_name'];

  return test(
    Array.from({ length: 20 }, (_, i) =>
      r.pick([
        () => `define ${r.pick(names)} t${i}`,
        () => `undef ${r.pick(names)}`,
        () => `lookup ${r.pick(names)}`,
        () => `lookup ${r.pick(names)}`,
      ])(),
    ),
  );
}

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Write undef, which removes a name and its definition from the hash table kept by lookup and install. K&R exercise 6-5, solved and tested in your browser.',
  description,
  solution,
  tests: [
    // Empty input.
    { id: '77ed3040', expectedStdout: '' },
    // Define, then look up.
    { id: '7c04efb0', stdin: 'define x 1\nlookup x\n', expectedStdout: '1\n' },
    // A name that was never defined.
    { id: 'aa4a5fd7', stdin: 'lookup y\n', expectedStdout: 'undefined\n' },
    // undef removes a name.
    {
      id: '38fa6486',
      stdin: 'define x 1\nundef x\nlookup x\n',
      expectedStdout: 'undefined\n',
    },
    // undef leaves other names alone.
    {
      id: 'd6ac6b00',
      stdin:
        'define a 1\ndefine b 2\ndefine c 3\nundef b\nlookup a\nlookup b\nlookup c\n',
      expectedStdout: '1\nundefined\n3\n',
    },
    // A name can be defined again after undef.
    {
      id: 'd2d1fd5f',
      stdin: 'define x 1\nundef x\ndefine x 3\nlookup x\n',
      expectedStdout: '3\n',
    },
    // A second define replaces the first; one undef removes it.
    {
      id: 'd3c6f7bc',
      stdin: 'define x 1\ndefine x 2\nlookup x\nundef x\nlookup x\n',
      expectedStdout: '2\nundefined\n',
    },
    // undef of a name that isn't there does nothing.
    {
      id: '71786f6c',
      stdin: 'define x 1\nundef nothing\nundef x\nundef x\nlookup x\n',
      expectedStdout: 'undefined\n',
    },
    // Text with blanks in it.
    {
      id: 'daeff98d',
      stdin: 'define msg hello, world\nlookup msg\n',
      expectedStdout: 'hello, world\n',
    },
    // A last line with no newline.
    { id: '8fed1ff4', stdin: 'define x 5\nlookup x', expectedStdout: '5\n' },
    // The text starts after one blank: any more are part of it. It may be
    // empty.
    {
      id: '4e7c1a05',
      stdin: 'define a  two  blanks\ndefine b\nlookup a\nlookup b\n',
      expectedStdout: ' two  blanks\n\n',
    },
    // A blank line does nothing, and doesn't end the input.
    {
      id: 'd3b85f62',
      stdin: 'define x 1\n\nlookup x\n',
      expectedStdout: '1\n',
    },
    // Four names in one hash chain: remove the first, the last and one
    // in the middle, looking them all up each time.
    {
      id: '97a0e4c3',
      ...test([
        ...defines,
        `undef ${CHAIN[0]}`,
        ...lookups,
        `undef ${CHAIN[3]}`,
        ...lookups,
        `undef ${CHAIN[1]}`,
        ...lookups,
      ]),
    },
    // Remove every name in a chain, then define them again.
    {
      id: '2f6d9b18',
      ...test([
        ...defines,
        ...[2, 0, 3, 1].map((i) => `undef ${CHAIN[i]}`),
        ...lookups,
        ...[...defines].reverse(),
        ...lookups,
      ]),
    },
    // Random commands.
    { id: 'b05e73d4', ...stress(6051) },
    { id: '6c1a8f09', ...stress(6052) },
  ],
};
