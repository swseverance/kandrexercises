import { ExerciseSource } from '../../../models/exercise';
import { random } from '../../utils';
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

// Six pairs of short strings, some empty, in no order of length: a strcat
// that leaves out the final '\0' shows up when a short pair follows a long one.
const PAIRS = ((r = random(5031)) =>
  Array.from({ length: 6 }, (): [string, string] => [
    r.text('ab \t', r.below(7)),
    r.text('cd \t', r.below(7)),
  ]))();

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Write a pointer version of strcat, which copies one string to the end of another. K&R exercise 5-3, solved and tested in your browser.',
  description,
  solution,
  tests: [
    // Empty input.
    { id: '0f127442', expectedStdout: '' },
    // Two words.
    {
      id: 'd96f442b',
      stdin: 'hello, \nworld\n',
      expectedStdout: 'hello, world\n',
    },
    // An empty t.
    { id: '91f6a224', stdin: 'abc\n\n', expectedStdout: 'abc\n' },
    // An empty s.
    { id: 'f146d194', stdin: '\nxyz\n', expectedStdout: 'xyz\n' },
    // Both empty.
    { id: '16282536', stdin: '\n\n', expectedStdout: '\n' },
    // Several pairs.
    { id: 'e372dfe8', stdin: 'a\nb\nc\nd\n', expectedStdout: 'ab\ncd\n' },
    // A short pair after a long one: s must end where t does.
    {
      id: '8c41d7e2',
      stdin: 'abcdef\nghijkl\nx\ny\n',
      expectedStdout: 'abcdefghijkl\nxy\n',
    },
    // Short random pairs.
    {
      id: 'f2a96b03',
      stdin: PAIRS.map(([s, t]) => `${s}\n${t}\n`).join(''),
      expectedStdout: PAIRS.map(([s, t]) => `${s}${t}\n`).join(''),
    },
    // Blanks and tabs are kept.
    { id: '29523f02', stdin: ' a\t\n b \n', expectedStdout: ' a\t b \n' },
    // A last line with no newline.
    { id: '16a66faa', stdin: 'foo\nbar', expectedStdout: 'foobar\n' },
    // Two 1000-character lines.
    {
      id: 'a3d8c368',
      stdin: 'x'.repeat(1000) + '\n' + 'y'.repeat(1000) + '\n',
      expectedStdout: 'x'.repeat(1000) + 'y'.repeat(1000) + '\n',
    },
  ],
};
