import { TestResult } from '../models/exercise-test-case';
import {
  MAX_CODE_LENGTH,
  parseSubmission,
  SAVED_OUTPUT_LIMIT_BYTES,
  truncateOutput,
} from './submission';

const PASSED: TestResult = {
  status: 'passed',
  actualStdout: 'out',
  actualStderr: '',
  stopReason: null,
  exitCode: 0,
};
const FAILED: TestResult = { ...PASSED, status: 'failed' };

const body = (tests: Record<string, unknown>, extra = {}) => ({
  code: 'int main() {}',
  compilationError: '',
  compilerWarnings: '',
  tests,
  ...extra,
});

describe('truncateOutput', () => {
  it('leaves text that fits alone', () => {
    expect(truncateOutput('hello', 5)).toBe('hello');
  });

  it('cuts text that is too long and says how much is missing', () => {
    expect(truncateOutput('abcdefgh', 3)).toBe('abc\n… 5 more bytes not saved');
  });

  it("counts bytes, and doesn't split a character", () => {
    // Each é is two bytes: only one fits in three.
    expect(truncateOutput('ééé', 3)).toBe('é\n… 4 more bytes not saved');
  });
});

describe('parseSubmission', () => {
  it('sums up a submission that passed every test', () => {
    expect(parseSubmission(body({ a: PASSED, b: PASSED }), ['a', 'b'])).toEqual(
      {
        code: 'int main() {}',
        result: {
          compilationError: '',
          compilerWarnings: '',
          tests: { a: PASSED, b: PASSED },
        },
        statuses: { a: 'passed', b: 'passed' },
        status: 'passed',
        passed: 2,
        total: 2,
      },
    );
  });

  it('is failed when any test failed', () => {
    expect(
      parseSubmission(body({ a: PASSED, b: FAILED }), ['a', 'b']),
    ).toMatchObject({ status: 'failed', passed: 1, total: 2 });
  });

  it('is indeterminate when a test of the exercise is missing', () => {
    expect(parseSubmission(body({ a: PASSED }), ['a', 'b'])).toMatchObject({
      status: 'indeterminate',
      passed: 1,
      total: 2,
    });
  });

  it("drops results for tests the exercise doesn't have", () => {
    const parsed = parseSubmission(body({ a: PASSED, other: PASSED }), ['a']);

    expect(parsed).toMatchObject({ statuses: { a: 'passed' }, total: 1 });
    expect('result' in parsed && Object.keys(parsed.result.tests)).toEqual([
      'a',
    ]);
  });

  it('truncates long outputs for saving, after deciding pass or fail', () => {
    const long = 'x'.repeat(SAVED_OUTPUT_LIMIT_BYTES + 10);
    const parsed = parseSubmission(
      body({ a: { ...PASSED, actualStdout: long } }),
      ['a'],
    );

    expect(parsed).toMatchObject({ status: 'passed' });
    expect('result' in parsed && parsed.result.tests['a'].actualStdout).toMatch(
      /… 10 more bytes not saved$/,
    );
  });

  it('keeps a test that never ran, as when the code did not compile', () => {
    expect(
      parseSubmission(
        body(
          { a: { ...FAILED, exitCode: null } },
          { compilationError: 'main.c:1: error' },
        ),
        ['a'],
      ),
    ).toMatchObject({ status: 'failed', passed: 0 });
  });

  it.each([
    ['nothing', undefined, 'a submission is required'],
    ['no code', body({}, { code: undefined }), 'code is required'],
    [
      'code that is too long',
      body({}, { code: 'x'.repeat(MAX_CODE_LENGTH + 1) }),
      `code must be at most ${MAX_CODE_LENGTH} characters`,
    ],
    [
      'no compiler output',
      body({}, { compilerWarnings: undefined }),
      'compilationError and compilerWarnings are required',
    ],
    ['no tests', body({}, { tests: [] }), 'tests are required'],
    [
      'a test with an unknown status',
      body({ a: { ...PASSED, status: 'pending' } }),
      'test a is not a test result',
    ],
    [
      'a test with a non-string output',
      body({ a: { ...PASSED, actualStdout: 1 } }),
      'test a is not a test result',
    ],
    [
      'a test with an unknown stop reason',
      body({ a: { ...PASSED, stopReason: 'bored' } }),
      'test a is not a test result',
    ],
  ])('rejects %s', (_name, input, error) => {
    expect(parseSubmission(input, ['a'])).toEqual({ error });
  });

  it('accepts a test whose program crashed', () => {
    const crashed = {
      ...FAILED,
      actualStdout: '',
      stopReason: 'crashed',
      exitCode: null,
    };

    expect(parseSubmission(body({ a: crashed }), ['a'])).toMatchObject({
      statuses: { a: 'failed' },
      status: 'failed',
    });
  });

  it("doesn't mistake an inherited property for a test's result", () => {
    expect(parseSubmission(body({}), ['constructor'])).toMatchObject({
      statuses: {},
      status: 'indeterminate',
    });
  });
});
