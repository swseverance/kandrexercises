import { ExerciseSource } from '../../../models/exercise';
import { KEYWORDS, randomC, wordsIn } from '../c-words';
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

// var000 to var999, shuffled (37 shares no factor with 1000), grouped by
// their first 5 characters: var00 to var99, ten names each.
const pad = (n: number) => String(n).padStart(3, '0');
const SHUFFLED = Array.from({ length: 1000 }, (_, k) => (k * 37) % 1000);
const GROUPS = Array.from({ length: 100 }, (_, g) =>
  Array.from({ length: 10 }, (_, i) => `var${pad(10 * g + i)}`).join(' '),
);

/**
 * What the program prints: the distinct names of at least n characters,
 * grouped by their first n, each group of two or more on a line.
 */
function alikeNames(source: string, n = 6): string {
  const names = [
    ...new Set(
      wordsIn(source).filter(
        (word) => !KEYWORDS.includes(word) && word.length >= n,
      ),
    ),
  ].sort(); // as strcmp orders them
  const groups = new Map<string, string[]>();

  for (const name of names) {
    const start = name.slice(0, n);
    groups.set(start, [...(groups.get(start) ?? []), name]);
  }

  return [...groups.values()]
    .filter((group) => group.length >= 2)
    .map((group) => `${group.join(' ')}\n`)
    .join('');
}

// Names alike at several lengths, in both cases, and some keywords.
const NAMES = [
  ...['buffer', 'buffer1', 'buffer_2', 'buffers', 'buff', 'Buffer1'],
  ...['count', 'counts', 'counter', 'counter9', 'cou', 'while', 'int'],
  ...['whiles', 'while_1', 'double', 'doubled', '_x', '_x1', '_xy'],
];

const stress = (seed: number, n: number) => {
  const stdin = randomC(seed, NAMES);
  return { args: [`-${n}`], stdin, expectedStdout: alikeNames(stdin, n) };
};

// Every keyword, and beside each the name it makes with a 1 after it. No
// keyword is a name, so none joins the names that start as it does.
const KEYWORDS_AND_NAMES =
  KEYWORDS.map((keyword) => `${keyword} ${keyword}1;`).join('\n') + '\n';

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Print groups of names in a C program that match in their first 6 characters but differ after. K&R exercise 6-2, solved and tested in your browser.',
  description,
  solution,
  tests: [
    // Empty input.
    { id: '27834bc8', expectedStdout: '' },
    // A group of two; a shorter name is left out.
    {
      id: '6668c450',
      stdin: 'int counter1, counter2, count;\n',
      expectedStdout: 'counter1 counter2\n',
    },
    // No names alike.
    { id: '57140c29', stdin: 'int alpha, beta;\n', expectedStdout: '' },
    // A name used more than once counts once.
    {
      id: '1c026673',
      stdin: 'x = values1 + values1 + values2;\n',
      expectedStdout: 'values1 values2\n',
    },
    // A name exactly 6 characters long.
    {
      id: '5176e426',
      stdin: 'abcdefg + abcdef;\n',
      expectedStdout: 'abcdef abcdefg\n',
    },
    // Several groups, in alphabetical order.
    {
      id: '0e26af8c',
      stdin: 'zzzzzz1 aaaaaa2 zzzzzz2 aaaaaa1 mmmmmm;\n',
      expectedStdout: 'aaaaaa1 aaaaaa2\nzzzzzz1 zzzzzz2\n',
    },
    // Keywords aren't names.
    { id: '8fefba84', stdin: 'unsigned unsigned1;\n', expectedStdout: '' },
    // Names in strings and comments are skipped.
    {
      id: '404222e5',
      stdin: 'printf("counter1"); /* counter2 */ counter3 = counter4++;\n',
      expectedStdout: 'counter3 counter4\n',
    },
    // So are preprocessor lines and character constants; case counts.
    {
      id: '05eb231d',
      stdin:
        "#define BUFFER1 10\nchar c = 'buffer9'; int buffer2, buffer3, BUFFER4;\n",
      expectedStdout: 'buffer2 buffer3\n',
    },
    // Underscores and digits are part of names.
    {
      id: '3442cec7',
      stdin: 'my_var1 = my_var2;\n',
      expectedStdout: 'my_var1 my_var2\n',
    },
    // The letters in numbers aren't names.
    {
      id: '93db6523',
      stdin: 'x = 0xffffff1 + 0xffffff2;\n',
      expectedStdout: '',
    },
    // -3 compares 3 characters.
    {
      id: '15d057c3',
      args: ['-3'],
      stdin: 'abc1 = abc2 + ab + abd;\n',
      expectedStdout: 'abc1 abc2\n',
    },
    // No keyword is a name, the first and last included.
    {
      id: '6e1d9a24',
      args: ['-2'],
      stdin: KEYWORDS_AND_NAMES,
      expectedStdout: alikeNames(KEYWORDS_AND_NAMES, 2),
    },
    // A control line first of all, and one last of all with no newline.
    {
      id: 'b40c7f53',
      stdin: '#define counter1 counter2\nint counter3;\n  #undef counter4',
      expectedStdout: '',
    },
    // A name straight before a comment, a string and a slash.
    {
      id: '2d85e6b1',
      stdin: 'total_a/* total_b */= total_c"total_d" + total_e/total_f;\n',
      expectedStdout: 'total_a total_c total_e total_f\n',
    },
    // Stars, slashes and quotes inside a comment don't end it.
    {
      id: 'f17a3c98',
      stdin: '/* x*y / amount1 * / amount2 "amount3 **/ amount_4 = amount_5;\n',
      expectedStdout: 'amount_4 amount_5\n',
    },
    // -1 groups by the first character alone.
    {
      id: '83b2d0e6',
      args: ['-1'],
      stdin: 'a ab b _ _c B;\n',
      expectedStdout: '_ _c\na ab\n',
    },
    // Random C-like text, at three lengths.
    { id: 'c5e90a17', ...stress(6021, 6) },
    { id: '0d64b8f2', ...stress(6022, 3) },
    { id: 'a92f71c5', ...stress(6023, 5) },
    // A last line with no newline.
    {
      id: '981b6b4f',
      stdin: 'longname1 = longname2',
      expectedStdout: 'longname1 longname2\n',
    },
    // 1000 names in 100 groups.
    {
      id: 'ef97239e',
      args: ['-5'],
      stdin: SHUFFLED.map((n) => `var${pad(n)} = 0;\n`).join(''),
      expectedStdout: GROUPS.map((group) => `${group}\n`).join(''),
    },
  ],
};
