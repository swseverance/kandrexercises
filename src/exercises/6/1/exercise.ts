import { ExerciseSource } from '../../../models/exercise';
import { KEYWORDS, randomC, wordsIn } from '../c-words';
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

const LOOP = 'for (i = 0; i < n; i++) /* while */ s = "if";\n';

/** What the program prints: each keyword that occurs, with its count. */
function keywordCounts(source: string): string {
  const words = wordsIn(source);

  return KEYWORDS.map((keyword) => ({
    keyword,
    count: words.filter((word) => word === keyword).length,
  }))
    .filter(({ count }) => count > 0)
    .map(({ keyword, count }) => `${String(count).padStart(4)} ${keyword}\n`)
    .join('');
}

// Keywords, and names that only look like them.
const NAMES = [
  ...['auto', 'do', 'double', 'if', 'int', 'sizeof', 'while', 'for'],
  ...['_if', 'integer', 'do_while', 'For', 'INT', 'xint', 'while1'],
];

const stress = (seed: number) => {
  const stdin = randomC(seed, NAMES);
  return { stdin, expectedStdout: keywordCounts(stdin) };
};

// Every keyword, last to first, the first and last of them twice.
const ALL_KEYWORDS = [...KEYWORDS, 'auto', 'while'].reverse().join(' ') + '\n';

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Improve getword to handle underscores, strings, comments and preprocessor lines, then count C keywords. K&R exercise 6-1, solved and tested in your browser.',
  description,
  solution,
  tests: [
    // Empty input.
    { id: 'c2c89a71', expectedStdout: '' },
    // A small function, keywords in alphabetical order.
    {
      id: '05d3c1e7',
      stdin: 'int main(void) { return 0; }\n',
      expectedStdout: '   1 int\n   1 return\n   1 void\n',
    },
    // Counting repeats.
    {
      id: 'ba670e91',
      stdin: 'int x; int y; char c;\n',
      expectedStdout: '   1 char\n   2 int\n',
    },
    // Underscores are part of names.
    {
      id: 'fbee934c',
      stdin: 'int my_int, _if, if_x, do_while;\n',
      expectedStdout: '   1 int\n',
    },
    // Keywords inside a string, including after an escaped quote.
    {
      id: 'a9782db2',
      stdin: 'printf("int while for\\n"); s = "a \\" if"; char c;\n',
      expectedStdout: '   1 char\n',
    },
    // A quote inside a character constant doesn't start a string.
    {
      id: '488c000e',
      stdin: "char q = '\"'; char b = '\\''; int i;\n",
      expectedStdout: '   2 char\n   1 int\n',
    },
    // Comments, on one line and over two.
    {
      id: 'a1466912',
      stdin: '/* int while */ char c; /* multi\nline if */ return;\n',
      expectedStdout: '   1 char\n   1 return\n',
    },
    // A comment inside a string, and a string inside a comment.
    {
      id: 'a4cd2cc8',
      stdin: 's = "/* not a comment */"; int x; /* "if" else */\n',
      expectedStdout: '   1 int\n',
    },
    // Preprocessor control lines, including indented ones.
    {
      id: 'd0166600',
      stdin:
        '#include <stdio.h>\n#define MAX int\n#if defined(X)\nint x;\n  #else\nchar c;\n#endif\n',
      expectedStdout: '   1 char\n   1 int\n',
    },
    // A # later in a line isn't a control line.
    {
      id: 'cdde8692',
      stdin: 'x = 1; # int\n',
      expectedStdout: '   1 int\n',
    },
    // Keywords must be whole words.
    {
      id: '68457d8d',
      stdin: 'integer interrupt doubled do double\n',
      expectedStdout: '   1 do\n   1 double\n',
    },
    // The letters in numbers aren't words.
    {
      id: '98bffbd9',
      stdin: 'x = 0xfor + 1e5 + 3do; long y;\n',
      expectedStdout: '   1 long\n',
    },
    // Every keyword there is.
    {
      id: '7c3e0f18',
      stdin: ALL_KEYWORDS,
      expectedStdout: keywordCounts(ALL_KEYWORDS),
    },
    // A control line first of all, and one last of all with no newline.
    {
      id: 'd29b64a5',
      stdin: '#define T long\nT x;\n#define U int',
      expectedStdout: '',
    },
    // A keyword straight before a comment, a string and a slash.
    {
      id: '50f8c1e3',
      stdin:
        'int/* while */x; n = sizeof"if else"; n = sizeof a/sizeof(int);\n',
      expectedStdout: '   2 int\n   3 sizeof\n',
    },
    // A number straight before a comment.
    {
      id: 'a6d47b92',
      stdin: 'x = 1/* int */ + 2; char c;\n',
      expectedStdout: '   1 char\n',
    },
    // Stars, slashes and quotes inside a comment don't end it.
    {
      id: '3b90e5fc',
      stdin: '/* a*b / int * / while "if **/ char c; /*/ long */ short s;\n',
      expectedStdout: '   1 char\n   1 short\n',
    },
    // Random C-like text.
    { id: 'e85a2d07', ...stress(6011) },
    { id: '14c7f9b6', ...stress(6012) },
    { id: '9f3d6a40', ...stress(6013) },
    // A last line with no newline.
    { id: 'e57d4a1e', stdin: 'int x', expectedStdout: '   1 int\n' },
    // A name longer than the word buffer is still one name.
    {
      id: 'b44d7029',
      stdin: 'x'.repeat(99) + 'int = 1;\n',
      expectedStdout: '',
    },
    // A 5000-character string and comment, then 1000 lines of loops.
    {
      id: 'c0b92642',
      stdin:
        'char s[] = "' +
        'if '.repeat(1666) +
        '"; /* ' +
        'else '.repeat(1000) +
        ' */ int i;\n' +
        LOOP.repeat(1000),
      expectedStdout: '   1 char\n1000 for\n   1 int\n',
    },
  ],
};
