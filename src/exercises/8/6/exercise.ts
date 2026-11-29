import { ExerciseSource } from '../../../models/exercise';
import { random } from '../../utils';
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

// Programs here are 32-bit, so a size_t holds up to 2^32 - 1.
// 2^30 and 2^30 + 1: times 4, they wrap around to 0 and 4.
const WRAPS_TO_0 = '1073741824 4';
const WRAPS_TO_4 = '1073741825 4';
// 65536 * 65537 wraps to 65536: small enough that a calloc which doesn't
// check would be handed real memory for it.
const WRAPS_TO_64K = '65536 65537';

// Twelve blocks of every shape, each after the memory it will get was
// filled with x's: none comes back with anything but zeros in it.
const SHAPES = ((r = random(8061)) =>
  Array.from({ length: 12 }, () =>
    r.pick([
      () => `${r.between(1, 40)} ${r.between(1, 40)}`,
      () => `1 ${r.between(1, 2000)}`,
      () => `${r.between(1, 2000)} 1`,
      () => `${r.pick([3, 7, 13])} ${r.pick([3, 5, 9])}`,
    ])(),
  ))();

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Write calloc, which allocates storage for n objects of a given size and initializes it to zero. K&R exercise 8-6, solved and tested in your browser.',
  description,
  solution,
  tests: [
    // Empty input.
    { id: '87d61c20', expectedStdout: '' },
    // Ten ints' worth.
    { id: 'b9da3b2d', stdin: '10 4\n', expectedStdout: '0\n' },
    // A single byte.
    { id: '073e8174', stdin: '1 1\n', expectedStdout: '0\n' },
    // The same size again, reusing the memory that was filled.
    {
      id: '75a19e30',
      stdin: '100 8\n100 8\n100 8\n',
      expectedStdout: '0\n0\n0\n',
    },
    // Different shapes of the same total.
    { id: '32f3f7ae', stdin: '64 1\n1 64\n8 8\n', expectedStdout: '0\n0\n0\n' },
    // A megabyte.
    { id: '87844eee', stdin: '1000 1000\n', expectedStdout: '0\n' },
    // n * size that wraps around to 0 or a small number.
    {
      id: '6c3e0a91',
      stdin: `${WRAPS_TO_0}\n${WRAPS_TO_4}\n${WRAPS_TO_64K}\n`,
      expectedStdout: 'NULL\nNULL\nNULL\n',
    },
    // The largest n and size there are, either way round.
    {
      id: 'd85b4f27',
      stdin: '4294967295 4294967295\n2 2147483648\n2147483648 2\n',
      expectedStdout: 'NULL\nNULL\nNULL\n',
    },
    // A size that fits in a size_t but is too big to allocate.
    {
      id: '1f97c6e3',
      stdin: '1 4294967295\n4294967295 1\n',
      expectedStdout: 'NULL\nNULL\n',
    },
    // A last line with no newline.
    { id: '89c4fbc6', stdin: '3 7', expectedStdout: '0\n' },
    // Blocks of every shape, one after another.
    {
      id: 'b20e85d4',
      stdin: SHAPES.map((shape) => `${shape}\n`).join(''),
      expectedStdout: '0\n'.repeat(SHAPES.length),
    },
  ],
};
