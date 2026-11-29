/** The program's name when a test doesn't give one. */
export const DEFAULT_PROGRAM = './main';

/** A file in the directory a test's program runs in. */
export type TestFile = { name: string; content: string };

export type ExerciseTestCaseSource = {
  id: string;
  /** The program's name, its argv[0]; DEFAULT_PROGRAM if not given. */
  program?: string;
  /** Command-line arguments, after the program name. */
  args?: string[];
  /** Files in the directory the program runs in. */
  files?: TestFile[];
  stdin?: string;
  expectedStdout: string;
};

/** What the exercise list shows; small enough to load for every exercise at once. */
export type ExerciseMeta = {
  id: string;
  chapter: number;
  number: number;
  suffix?: string;
  /** Short name, shown in the page heading and title. */
  title: string;
};

export type ExerciseSource = ExerciseMeta & {
  /** One or two plain-text sentences for the meta description. */
  summary: string;
  description: string;
  /** Uses only what the book has introduced by this exercise. */
  solution: string;
  /**
   * A second solution, shown under the first, using something the book
   * introduces later. Its opening comment says what.
   */
  laterSolution?: string;
  tests: ExerciseTestCaseSource[];
};

export type Chapter = {
  number: number;
  exercises: ExerciseMeta[];
};
