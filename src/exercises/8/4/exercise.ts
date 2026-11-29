import { ExerciseSource } from '../../../models/exercise';
import { random } from '../../utils';
import stdio from '../stdio.md' with { type: 'text' };
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

// A 21-character file: positions 0 to 9 are digits, 10 to 19 are a to j.
const FILE = [{ name: 'f.txt', content: '0123456789abcdefghij\n' }];

type Seek = { origin: number; offset: number; count: number };

/** What the program prints for these seeks on a file, by the description. */
function seekAndRead(content: string, seeks: Seek[]): string {
  let position = 0;

  return seeks
    .map(({ origin, offset, count }) => {
      const target = [0, position, content.length][origin] + offset;
      if (target < 0) return 'error\n';
      const text = content.slice(target, target + count);
      position = target + text.length;
      return `${text}\n`;
    })
    .join('');
}

// 3000 characters: "000|001|...", so every position reads differently.
// The library's buffer is 1024, so this is nearly three of them.
const BIG = Array.from(
  { length: 750 },
  (_, k) => String(k).padStart(3, '0') + '|',
).join('');

/**
 * Sixteen random seeks of every kind, most of them landing within a few
 * characters of where one buffer ends and the next begins, some before the
 * start of the file and some past its end.
 */
function stress(seed: number) {
  const r = random(seed);
  const near = () => r.pick([0, 1024, 2048, 3000]) + r.between(-6, 6);
  let position = 0;
  const seeks = Array.from({ length: 16 }, (): Seek => {
    const origin = r.below(3);
    const target = near();
    const offset = target - [0, position, BIG.length][origin];
    const count = r.between(1, 12);

    if (target >= 0) {
      position = Math.min(BIG.length, target + count);
      if (target > BIG.length) position = target;
    }
    return { origin, offset, count };
  });

  return {
    args: [
      'big.txt',
      ...seeks.flatMap(({ origin, offset, count }) => [
        `${origin}`,
        `${offset}`,
        `${count}`,
      ]),
    ],
    files: [{ name: 'big.txt', content: BIG }],
    expectedStdout: seekAndRead(BIG, seeks),
  };
}

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    "Write fseek for the book's standard I/O library, working properly with its buffering. K&R exercise 8-4, solved and tested in your browser.",
  description: `${description}\n${stdio}`,
  solution,
  tests: [
    // No seeks.
    { id: 'b70794d1', args: ['f.txt'], files: FILE, expectedStdout: '' },
    // From the start.
    {
      id: '457e55ee',
      args: ['f.txt', '0', '5', '3'],
      files: FILE,
      expectedStdout: '567\n',
    },
    // Backwards and forwards from the start.
    {
      id: '4ce088a3',
      args: ['f.txt', '0', '10', '2', '0', '2', '2'],
      files: FILE,
      expectedStdout: 'ab\n23\n',
    },
    // From the current position, which is behind the buffer.
    {
      id: '874405d6',
      args: ['f.txt', '0', '0', '3', '1', '2', '3'],
      files: FILE,
      expectedStdout: '012\n567\n',
    },
    // Back from the current position.
    {
      id: '23ac7ce7',
      args: ['f.txt', '0', '10', '2', '1', '-5', '2'],
      files: FILE,
      expectedStdout: 'ab\n78\n',
    },
    // An offset of 0 from the current position at the start.
    {
      id: '7e656b23',
      args: ['f.txt', '1', '0', '3'],
      files: FILE,
      expectedStdout: '012\n',
    },
    // From the end.
    {
      id: 'b2f7c998',
      args: ['f.txt', '2', '-4', '3'],
      files: FILE,
      expectedStdout: 'hij\n',
    },
    // Reading runs out at the end of the file.
    {
      id: 'd184d7a9',
      args: ['f.txt', '0', '19', '5'],
      files: FILE,
      expectedStdout: 'j\n\n',
    },
    // A seek after reaching the end reads again.
    {
      id: 'b0794b95',
      args: ['f.txt', '0', '0', '30', '0', '0', '3'],
      files: FILE,
      expectedStdout: '0123456789abcdefghij\n\n012\n',
    },
    // Before the start is an error, and the position doesn't change.
    {
      id: '4b892f40',
      args: [
        'f.txt',
        '0',
        '4',
        '2',
        '0',
        '-1',
        '3',
        '1',
        '-10',
        '1',
        '1',
        '0',
        '2',
      ],
      files: FILE,
      expectedStdout: '45\nerror\nerror\n67\n',
    },
    // Past the end reads nothing.
    {
      id: '7fc3f0ad',
      args: ['f.txt', '0', '100', '3', '2', '-1', '1'],
      files: FILE,
      expectedStdout: '\n\n\n',
    },
    // A seek within what's already in the buffer, back and forward.
    {
      id: '3d6a0c95',
      args: [
        'f.txt',
        '0',
        '0',
        '1',
        '1',
        '8',
        '2',
        '1',
        '-6',
        '2',
        '1',
        '3',
        '2',
      ],
      files: FILE,
      expectedStdout: '0\n9a\n56\nab\n',
    },
    // From the end after reading, and to the very end.
    {
      id: 'c7f41e28',
      args: ['f.txt', '0', '3', '4', '2', '-21', '2', '2', '0', '2'],
      files: FILE,
      expectedStdout: '3456\n01\n\n',
    },
    // Across the end of one buffer and the start of the next.
    {
      id: '08b9d573',
      args: ['big.txt', '0', '1020', '8', '1', '-4', '8', '0', '2046', '6'],
      files: [{ name: 'big.txt', content: BIG }],
      expectedStdout: seekAndRead(BIG, [
        { origin: 0, offset: 1020, count: 8 },
        { origin: 1, offset: -4, count: 8 },
        { origin: 0, offset: 2046, count: 6 },
      ]),
    },
    // Random seeks around the buffer boundaries of a 3000-character file.
    { id: 'a1e56f03', ...stress(8041) },
    { id: '6f2c8d47', ...stress(8042) },
    { id: 'e93a7b10', ...stress(8043) },
  ],
};
