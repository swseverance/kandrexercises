import { computeExerciseStatus } from '../exercises/status';
import { SubmissionRequestBody } from '../models/exercise-record';
import { ExerciseStatus, TestStatus } from '../models/exercise-status';
import {
  SubmissionResult,
  TestResult,
  TestStopReason,
} from '../models/exercise-test-case';

export const MAX_CODE_LENGTH = 20_000;

/** How many submissions are kept, and shown, per user per exercise. */
export const SUBMISSION_HISTORY_LIMIT = 20;

/**
 * How many bytes of each test's stdout and stderr are saved. A program
 * stuck printing in a loop can produce 64 KB of each per test; this is
 * plenty for the diff view. Pass/fail is decided before truncating.
 */
export const SAVED_OUTPUT_LIMIT_BYTES = 8 * 1024;

/** Compiler errors and warnings get more room: there's only one of each. */
export const SAVED_COMPILER_OUTPUT_LIMIT_BYTES = 32 * 1024;

const encoder = new TextEncoder();

/**
 * Cuts `text` to at most `limitBytes` of UTF-8, saying how much was left
 * out. Counted in bytes: garbage output decodes to U+FFFD, three bytes each.
 */
export function truncateOutput(text: string, limitBytes: number): string {
  // encodeInto stops before a character that doesn't fit, so it never
  // splits one.
  const { read, written } = encoder.encodeInto(
    text,
    new Uint8Array(limitBytes),
  );

  if (read === text.length) {
    return text;
  }

  const omitted = encoder.encode(text).length - written;

  return `${text.slice(0, read)}\n… ${omitted.toLocaleString('en-US')} more bytes not saved`;
}

/** A result with its long outputs cut down to what gets saved. */
export function truncateResult(result: SubmissionResult): SubmissionResult {
  return {
    compilationError: truncateOutput(
      result.compilationError,
      SAVED_COMPILER_OUTPUT_LIMIT_BYTES,
    ),
    compilerWarnings: truncateOutput(
      result.compilerWarnings,
      SAVED_COMPILER_OUTPUT_LIMIT_BYTES,
    ),
    tests: Object.fromEntries(
      Object.entries(result.tests).map(([id, test]) => [
        id,
        {
          ...test,
          actualStdout: truncateOutput(
            test.actualStdout,
            SAVED_OUTPUT_LIMIT_BYTES,
          ),
          actualStderr: truncateOutput(
            test.actualStderr,
            SAVED_OUTPUT_LIMIT_BYTES,
          ),
        },
      ]),
    ),
  };
}

/** A submission the server has checked the shape of and summed up. */
export type ParsedSubmission = {
  code: string;
  /** Only the exercise's own tests, with outputs truncated for saving. */
  result: SubmissionResult;
  /** Each reported test's status, by test id. */
  statuses: Record<string, TestStatus>;
  status: ExerciseStatus;
  /** How many of the exercise's tests passed. */
  passed: number;
  total: number;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const STOP_REASONS: readonly unknown[] = ['timeout', 'outputLimit', 'crashed'];

function parseTest(value: unknown): TestResult | null {
  if (!isRecord(value)) return null;

  const { status, actualStdout, actualStderr, stopReason, exitCode } = value;

  if (status !== 'passed' && status !== 'failed') return null;
  if (typeof actualStdout !== 'string' || typeof actualStderr !== 'string') {
    return null;
  }
  if (stopReason !== null && !STOP_REASONS.includes(stopReason)) return null;
  if (exitCode !== null && !Number.isInteger(exitCode)) return null;

  return {
    status,
    actualStdout,
    actualStderr,
    stopReason: stopReason as TestStopReason | null,
    exitCode: exitCode as number | null,
  };
}

/**
 * Checks a request body is a submission and sums it up, or says what's
 * wrong with it. `testIds` are the exercise's tests as they are now:
 * results for any others are dropped, and a missing one leaves the
 * exercise's status indeterminate.
 *
 * Whether each test passed is the browser's word: the server has no way to
 * run the code itself.
 */
export function parseSubmission(
  body: unknown,
  testIds: readonly string[],
): ParsedSubmission | { error: string } {
  if (!isRecord(body)) return { error: 'a submission is required' };

  const { code, compilationError, compilerWarnings, tests } = body as Partial<
    Record<keyof SubmissionRequestBody, unknown>
  >;

  if (typeof code !== 'string') return { error: 'code is required' };
  if (code.length > MAX_CODE_LENGTH) {
    return { error: `code must be at most ${MAX_CODE_LENGTH} characters` };
  }
  if (
    typeof compilationError !== 'string' ||
    typeof compilerWarnings !== 'string'
  ) {
    return { error: 'compilationError and compilerWarnings are required' };
  }
  if (!isRecord(tests)) return { error: 'tests are required' };

  const kept: Record<string, TestResult> = {};

  for (const id of testIds) {
    // Not `tests[id]`: an id like "constructor" must not find a result.
    if (!Object.hasOwn(tests, id)) continue;

    const test = parseTest(tests[id]);

    if (!test) return { error: `test ${id} is not a test result` };

    kept[id] = test;
  }

  const statuses = Object.fromEntries(
    Object.entries(kept).map(([id, test]) => [id, test.status]),
  );

  return {
    code,
    result: truncateResult({ compilationError, compilerWarnings, tests: kept }),
    statuses,
    status: computeExerciseStatus(testIds, statuses),
    passed: Object.values(statuses).filter((status) => status === 'passed')
      .length,
    total: testIds.length,
  };
}
