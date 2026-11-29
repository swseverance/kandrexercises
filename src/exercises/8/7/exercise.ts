import { ExerciseSource } from '../../../models/exercise';
import { random } from '../../utils';
import allocator from '../allocator.md' with { type: 'text' };
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

const BAD = 'kr_free: bad pointer\n';

// 1000 blocks of 1 to 1000 bytes, all freed newest first, then one freed
// again.
const COUNT = Array.from({ length: 1000 }, (_, i) => i);
const MANY_IN =
  COUNT.map((i) => `malloc ${i + 1}\n`).join('') +
  [...COUNT]
    .reverse()
    .map((i) => `free ${i}\n`)
    .join('') +
  'free 500\n';
const MANY_OUT = COUNT.map((i) => `${i}\n`).join('') + BAD;

/** What the program prints for these commands, by the description. */
function run(commands: string[]): string {
  // Each malloc command's block: live, freed, or never there (NULL).
  const blocks: ('live' | 'freed' | 'null')[] = [];
  let output = '';

  for (const command of commands) {
    const [verb, a, b] = command.split(' ');

    if (verb === 'malloc') {
      const n = Number(a);
      const ok = n > 0 && n <= 1000000;
      output += ok ? `${blocks.length}\n` : 'NULL\n';
      blocks.push(ok ? 'live' : 'null');
    } else if (a === 'static' || b !== undefined) {
      // Not a block, or not the start of one.
      if (a === 'static' || blocks[Number(a)] !== 'null') output += BAD;
    } else if (blocks[Number(a)] === 'live') {
      blocks[Number(a)] = 'freed';
    } else if (blocks[Number(a)] === 'freed') {
      output += BAD;
    }
  }

  return output;
}

/**
 * Twenty-four random commands: blocks of all sizes allocated, freed in no
 * order, freed twice, freed from the inside, with refused sizes and the
 * static array mixed in.
 */
function stress(seed: number) {
  const r = random(seed);
  let count = 0;
  const commands = Array.from({ length: 24 }, () => {
    const which = count === 0 ? 0 : r.below(8);
    if (which <= 2) {
      count++;
      return `malloc ${r.pick([1, 7, 8, 9, 100, 5000, 0, 1000001, r.between(1, 300)])}`;
    }
    if (which === 3) return 'free static';
    if (which === 4) return `free ${r.below(count)} +${r.pick([1, 4, 8, 16])}`;
    return `free ${r.below(count)}`;
  });

  return {
    stdin: commands.map((command) => `${command}\n`).join(''),
    expectedStdout: run(commands),
  };
}

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    "Make the book's storage allocator check for implausible sizes and frees of bad or already-freed blocks. K&R exercise 8-7, solved and tested in your browser.",
  description: `${description}\n${allocator}`,
  solution,
  tests: [
    // Empty input.
    { id: 'a9f38813', expectedStdout: '' },
    // A block allocated and freed.
    { id: '07e40833', stdin: 'malloc 10\nfree 0\n', expectedStdout: '0\n' },
    // Sizes kr_malloc refuses, and the largest it accepts.
    {
      id: '8a38a62c',
      stdin: 'malloc 0\nmalloc 1000001\nmalloc 1000000\n',
      expectedStdout: 'NULL\nNULL\n2\n',
    },
    // Freeing NULL does nothing.
    { id: 'a3de13f6', stdin: 'malloc 0\nfree 0\n', expectedStdout: 'NULL\n' },
    // A static array, before anything is allocated and after.
    {
      id: '393b7b71',
      stdin: 'free static\nmalloc 10\nfree static\n',
      expectedStdout: BAD + '0\n' + BAD,
    },
    // An address inside a block.
    {
      id: '0ada4da8',
      stdin: 'malloc 100\nfree 0 +32\n',
      expectedStdout: '0\n' + BAD,
    },
    // The same block freed twice.
    {
      id: 'b86cc085',
      stdin: 'malloc 10\nfree 0\nfree 0\n',
      expectedStdout: '0\n' + BAD,
    },
    // Freed twice after joining a free neighbour.
    {
      id: 'bde6a81d',
      stdin: 'malloc 10\nmalloc 10\nfree 0\nfree 1\nfree 0\nfree 1\n',
      expectedStdout: '0\n1\n' + BAD + BAD,
    },
    // Allocating and freeing still work after errors.
    {
      id: '152f9615',
      stdin:
        'free static\nmalloc 20\nmalloc 30\nfree 1\nfree 0\nmalloc 40\nfree 2\n',
      expectedStdout: BAD + '0\n1\n2\n',
    },
    // Blocks freed in the middle, then either side, then all again.
    {
      id: '4a8d2f61',
      stdin:
        'malloc 16\nmalloc 16\nmalloc 16\nfree 1\nfree 0\nfree 2\nfree 1\nfree 0\nfree 2\n',
      expectedStdout: '0\n1\n2\n' + BAD + BAD + BAD,
    },
    // A freed block's memory handed out again is a new block: the old
    // number is still freed, and the new one can be freed once.
    {
      id: 'c05e97b3',
      stdin: 'malloc 64\nfree 0\nmalloc 64\nfree 1\nfree 1\n',
      expectedStdout: '0\n1\n' + BAD,
    },
    // An address one byte into a block, and one just past its start.
    {
      id: '71f3a0d8',
      stdin: 'malloc 8\nfree 0 +1\nfree 0 +8\nfree 0\n',
      expectedStdout: '0\n' + BAD + BAD,
    },
    // Random commands.
    { id: 'e6b41c95', ...stress(8071) },
    { id: '2d90f7a8', ...stress(8072) },
    { id: '8c357e06', ...stress(8073) },
    // A last line with no newline.
    { id: 'a5ce1c83', stdin: 'malloc 5\nfree 0', expectedStdout: '0\n' },
    // 1000 blocks freed, then one freed again.
    { id: 'e9af9235', stdin: MANY_IN, expectedStdout: MANY_OUT },
  ],
};
