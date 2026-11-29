import { ExerciseSource } from '../../../models/exercise';
import { random } from '../../utils';
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

const DAY = 24 * 60 * 60 * 1000;

/** A date's day of the year, counting January 1st as 1. */
const yearday = (year: number, month: number, day: number): number =>
  (Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 1)) / DAY + 1;

// The first and last day of every month, in 1988 (a leap year) and 2023
// (not one): each as a date, and as a day of the year.
const MONTH_EDGES = [1988, 2023].map((year) =>
  Array.from({ length: 12 }, (_, i) => {
    const last = new Date(Date.UTC(year, i + 1, 0)).getUTCDate();
    return [
      [year, i + 1, 1],
      [year, i + 1, last],
    ];
  }).flat(),
);

// Sixteen dates in years of every sort: ordinary, leap, and centuries that
// are and aren't leap years.
const RANDOM = ((r = random(5091)) =>
  Array.from({ length: 16 }, () => {
    const year = r.pick([1987, 1988, 1900, 2000, 2100, 2400, 1996, 2023]);
    const month = r.between(1, 12);
    const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return [year, month, r.between(1, last)];
  }))();

/** The dates as lines of input, and the days of the year they are. */
const toYeardays = (dates: number[][]) => ({
  stdin: dates.map((date) => `${date.join(' ')}\n`).join(''),
  expectedStdout: dates.map(([y, m, d]) => `${yearday(y, m, d)}\n`).join(''),
});

/** The same dates the other way: from the day of the year to the date. */
const fromYeardays = (dates: number[][]) => ({
  stdin: dates.map(([y, m, d]) => `${y} ${yearday(y, m, d)}\n`).join(''),
  expectedStdout: dates.map(([, m, d]) => `${m} ${d}\n`).join(''),
});

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Rewrite day_of_year and month_day, which convert between dates and days of the year, with pointers. K&R exercise 5-9, solved and tested in your browser.',
  description,
  solution,
  tests: [
    // Empty input.
    { id: '86a13627', expectedStdout: '' },
    // The book's example: February 29th, 1988 is day 60.
    {
      id: '3c0e5cb9',
      stdin: '1988 2 29\n1988 60\n',
      expectedStdout: '60\n2 29\n',
    },
    // March 1st in a leap year and a non-leap year.
    {
      id: 'fbfea1e9',
      stdin: '1987 3 1\n1988 3 1\n',
      expectedStdout: '60\n61\n',
    },
    // The first and last days of the year.
    {
      id: 'c0908d98',
      stdin: '1987 1 1\n1987 12 31\n1988 12 31\n',
      expectedStdout: '1\n365\n366\n',
    },
    // The first and last days of the year, the other way.
    {
      id: '9df89d17',
      stdin: '1987 1\n1987 365\n1988 366\n',
      expectedStdout: '1 1\n12 31\n12 31\n',
    },
    // Century years: 1900 isn't a leap year; 2000 is.
    {
      id: 'dedb3107',
      stdin: '1900 3 1\n2000 3 1\n1900 60\n2000 60\n',
      expectedStdout: '60\n61\n3 1\n2 29\n',
    },
    // The last day of each month in the middle of the year.
    {
      id: '60975ad5',
      stdin: '1987 6 30\n1987 7 31\n1987 181\n1987 212\n',
      expectedStdout: '181\n212\n6 30\n7 31\n',
    },
    // A last line with no newline.
    {
      id: 'bdfc34bd',
      stdin: '2024 2 29\n2024 60',
      expectedStdout: '60\n2 29\n',
    },
    // The first and last day of every month of 1988.
    { id: '7d3a0b61', ...toYeardays(MONTH_EDGES[0]) },
    { id: '1e94c5f8', ...fromYeardays(MONTH_EDGES[0]) },
    // The same in 2023.
    { id: 'a05f72d3', ...toYeardays(MONTH_EDGES[1]) },
    { id: '63b8e14c', ...fromYeardays(MONTH_EDGES[1]) },
    // Random dates in years of every sort, both ways.
    { id: 'f8c20a97', ...toYeardays(RANDOM) },
    { id: '49e6d35b', ...fromYeardays(RANDOM) },
  ],
};
