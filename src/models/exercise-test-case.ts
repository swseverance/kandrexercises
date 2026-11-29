import { TestFile } from './exercise';
import { TestStatus } from './exercise-status';

/** Why a test run was stopped before it finished on its own. */
export type TestStopReason = 'timeout' | 'outputLimit' | 'crashed';

/** How the user's program did on one test. */
export type TestResult = {
  status: TestStatus;
  actualStdout: string;
  actualStderr: string;
  stopReason: TestStopReason | null;
  /** How the program exited; null when it never ran (compile failed). */
  exitCode: number | null;
};

export type ExerciseTestCaseStatus = TestStatus | 'indeterminate';

/** A test as the page shows it: what it runs, and how the user's code did. */
export type ExerciseTestCase = {
  id: string;
  /** The program's name, its argv[0]. */
  program: string;
  /** Command-line arguments, after the program name. */
  args: string[];
  /** Files in the directory the program runs in. */
  files: TestFile[];
  stdin: string;
  expectedStdout: string;
  actualStdout: string;
  actualStderr: string;
  stopReason: TestStopReason | null;
  /** How the program exited; null when it never ran (compile failed). */
  exitCode: number | null;
  status: ExerciseTestCaseStatus;
};

/** What comes of submitting code to an exercise. */
export type SubmissionResult = {
  /** gcc's errors; empty when the code compiled. */
  compilationError: string;
  /** gcc's warnings from code that compiled. */
  compilerWarnings: string;
  /** By test id. */
  tests: Record<string, TestResult>;
};
