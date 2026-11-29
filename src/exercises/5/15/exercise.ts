import { ExerciseSource } from '../../../models/exercise';
import { randomLines, randomNumbers, sortTest } from '../sort-model';
import sort from '../sort.md' with { type: 'text' };
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Add a -f option to the sort program to fold upper and lower case together, so a and A compare equal. K&R exercise 5-15, solved and tested in your browser.',
  description: `${description}\n${sort}`,
  solution,
  tests: [
    // Empty input.
    { id: '56213062', args: ['-f'], expectedStdout: '' },
    // Without -f, upper case comes before lower case.
    {
      id: '98d07aa9',
      stdin: 'banana\nApple\ncherry\nBanana2\n',
      expectedStdout: 'Apple\nBanana2\nbanana\ncherry\n',
    },
    // -f ignores case.
    {
      id: '935e3c49',
      args: ['-f'],
      stdin: 'banana\nApple\nCherry\n',
      expectedStdout: 'Apple\nbanana\nCherry\n',
    },
    // Case mixed inside words.
    {
      id: '100fcedf',
      args: ['-f'],
      stdin: 'Help\nhELLO\nhello world\n',
      expectedStdout: 'hELLO\nhello world\nHelp\n',
    },
    // A line still comes after its prefixes.
    {
      id: '140546a7',
      args: ['-f'],
      stdin: 'AbCd\nABC\nab\n',
      expectedStdout: 'ab\nABC\nAbCd\n',
    },
    // Digits and blanks compare as before.
    {
      id: 'e1662624',
      args: ['-f'],
      stdin: 'b2\nB1\na 3\n',
      expectedStdout: 'a 3\nB1\nb2\n',
    },
    // -f and -r as separate options.
    {
      id: '74ab8d6b',
      args: ['-f', '-r'],
      stdin: 'banana\nApple\nCherry\n',
      expectedStdout: 'Cherry\nbanana\nApple\n',
    },
    // -rf together.
    {
      id: '71ea0073',
      args: ['-rf'],
      stdin: 'dog\nCat\nbird\n',
      expectedStdout: 'dog\nCat\nbird\n',
    },
    // -n still works.
    {
      id: '7743a55d',
      args: ['-n'],
      stdin: '10\n9\n',
      expectedStdout: '9\n10\n',
    },
    // A last line with no newline.
    { id: '39bf7dde', args: ['-f'], stdin: 'b\nA', expectedStdout: 'A\nb\n' },
    // Random lines in mixed case.
    {
      id: 'e94c20b5',
      args: ['-f'],
      ...sortTest(randomLines(5151, 'abAB '), [{ fold: true }]),
    },
    {
      id: '2b7a5d81',
      args: ['-fr'],
      ...sortTest(randomLines(5152, 'aAbBcC'), [{ fold: true, reverse: true }]),
    },
    // -f makes no difference to a numeric sort.
    {
      id: 'f306e9c4',
      args: ['-fn'],
      ...sortTest(randomNumbers(5153), [{ numeric: true }]),
    },
  ],
};
