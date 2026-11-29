/** How one test went the last time the user's code ran against it. */
export type TestStatus = 'passed' | 'failed';

/**
 * Where a user stands on an exercise. Indeterminate until their code has
 * run against every one of the exercise's current tests.
 */
export type ExerciseStatus = TestStatus | 'indeterminate';

/**
 * What GET /api/progress sends: the signed-in user's status by exercise
 * id. An indeterminate exercise isn't in it.
 */
export type ProgressResponseBody = {
  statuses: Record<string, TestStatus>;
};
