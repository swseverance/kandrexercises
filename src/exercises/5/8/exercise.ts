import { ExerciseSource } from '../../../models/exercise';
import { random } from '../../utils';
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

const DAY = 24 * 60 * 60 * 1000;

/** What the program prints for a year, month and day, by the calendar. */
function dayOfYear(year: number, month: number, day: number): string {
  const date = new Date(Date.UTC(year, month - 1, day));
  const exists =
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;

  return exists
    ? `${(date.getTime() - Date.UTC(year, 0, 1)) / DAY + 1}\n`
    : 'error\n';
}

/** What the program prints for a year and a day of that year. */
function monthDay(year: number, yearday: number): string {
  const date = new Date(Date.UTC(year, 0, yearday));

  return yearday >= 1 && date.getUTCFullYear() === year
    ? `${date.getUTCMonth() + 1} ${date.getUTCDate()}\n`
    : 'error\n';
}

// The last day of each month and the day after it, in 1900 (a century year
// that isn't a leap year) and 2000 (one that is): every length in both
// rows of the table is checked from both sides.
const MONTH_ENDS = [1900, 2000].map((year) =>
  Array.from({ length: 12 }, (_, i) => {
    const last = new Date(Date.UTC(year, i + 1, 0)).getUTCDate();
    return [
      [year, i + 1, last],
      [year, i + 1, last + 1],
    ];
  }).flat(),
);

// The first day of each month as a day of the year, and the day before it,
// in the same two years.
const MONTH_STARTS = [1900, 2000].map((year) =>
  Array.from({ length: 12 }, (_, i) => {
    const first = (Date.UTC(year, i, 1) - Date.UTC(year, 0, 1)) / DAY + 1;
    return [
      [year, first - 1],
      [year, first],
    ];
  }).flat(),
);

// Sixteen lines of either kind, in years of every sort: ordinary, leap,
// and centuries that are and aren't leap years. Days run one past what any
// month or year has, so some are errors.
const RANDOM = ((r = random(5081)) =>
  Array.from({ length: 16 }, () => {
    const year = r.pick([1987, 1988, 1900, 2000, 2100, 2400, 1996, 2023]);
    return r.oneIn(2)
      ? [year, r.between(1, 12), r.between(1, 32)]
      : [year, r.between(1, 367)];
  }))();

const input = (rows: number[][]): string =>
  rows.map((row) => `${row.join(' ')}\n`).join('');
const output = (rows: number[][]): string =>
  rows
    .map((row) =>
      row.length === 3
        ? dayOfYear(row[0], row[1], row[2])
        : monthDay(row[0], row[1]),
    )
    .join('');

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Add error checking to day_of_year and month_day, which convert between dates and days of the year. K&R exercise 5-8, solved and tested in your browser.',
  description,
  solution,
  tests: [
    // Empty input.
    { id: '80a295f4', expectedStdout: '' },
    // The book's example: February 29th, 1988 is day 60.
    {
      id: '313e9a22',
      stdin: '1988 2 29\n1988 60\n',
      expectedStdout: '60\n2 29\n',
    },
    // March 1st in a leap year and a non-leap year.
    {
      id: '57e04d9c',
      stdin: '1987 3 1\n1988 3 1\n',
      expectedStdout: '60\n61\n',
    },
    // The first and last days of the year.
    {
      id: '2556d21f',
      stdin: '1987 1 1\n1987 12 31\n1988 12 31\n',
      expectedStdout: '1\n365\n366\n',
    },
    // The first and last days of the year, the other way.
    {
      id: '183d0795',
      stdin: '1987 1\n1987 365\n1988 366\n',
      expectedStdout: '1 1\n12 31\n12 31\n',
    },
    // 1900 isn't a leap year; 2000 is.
    {
      id: 'abf10875',
      stdin: '1900 2 29\n2000 2 29\n',
      expectedStdout: 'error\n60\n',
    },
    // Months that don't exist.
    {
      id: '1a8fab1f',
      stdin: '1987 0 1\n1987 13 1\n1987 -1 1\n',
      expectedStdout: 'error\nerror\nerror\n',
    },
    // The same in a leap year, and a month and day both 0.
    {
      id: '7e41c0b8',
      stdin: '1988 0 1\n1988 13 1\n1988 0 0\n1987 0 0\n',
      expectedStdout: 'error\nerror\nerror\nerror\n',
    },
    // Days that don't exist in their month.
    {
      id: '5c62d009',
      stdin: '1987 4 31\n1987 1 0\n1987 2 29\n1987 3 -1\n',
      expectedStdout: 'error\nerror\nerror\nerror\n',
    },
    // Days of the year that don't exist.
    {
      id: '382e1705',
      stdin: '1987 0\n1987 366\n1988 367\n1987 -5\n',
      expectedStdout: 'error\nerror\nerror\nerror\n',
    },
    // A last line with no newline.
    {
      id: 'e3a90689',
      stdin: '2024 2 29\n2024 60',
      expectedStdout: '60\n2 29\n',
    },
    // Day 32 of December, which no year has.
    {
      id: '0f7b21c5',
      stdin: '1987 12 32\n1988 12 32\n',
      expectedStdout: 'error\nerror\n',
    },
    // Century years, both ways round: 1900 and 2100 aren't leap years,
    // 2000 and 2400 are.
    {
      id: 'c4d9e836',
      stdin: '2100 2 29\n2400 2 29\n1900 60\n2000 60\n1900 366\n2400 366\n',
      expectedStdout: 'error\n60\n3 1\n2 29\nerror\n12 31\n',
    },
    // The end of every month in 1900, and the day after.
    {
      id: '5a1e9f47',
      stdin: input(MONTH_ENDS[0]),
      expectedStdout: output(MONTH_ENDS[0]),
    },
    // The end of every month in 2000, and the day after.
    {
      id: 'e83c6b02',
      stdin: input(MONTH_ENDS[1]),
      expectedStdout: output(MONTH_ENDS[1]),
    },
    // The start of every month of 1900 as a day of the year, and the day
    // before.
    {
      id: '27f0a4d9',
      stdin: input(MONTH_STARTS[0]),
      expectedStdout: output(MONTH_STARTS[0]),
    },
    // The same in 2000.
    {
      id: 'b6582e1c',
      stdin: input(MONTH_STARTS[1]),
      expectedStdout: output(MONTH_STARTS[1]),
    },
    // Random dates and days, in years of every sort.
    { id: '91d47ca3', stdin: input(RANDOM), expectedStdout: output(RANDOM) },
  ],
};
