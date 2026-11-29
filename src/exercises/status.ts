import { ExerciseStatus, TestStatus } from '../models/exercise-status';

/**
 * A user's status on an exercise, from how their code did on each test.
 *
 * `testIds` are the exercise's tests as they are now. A test added since
 * the code last ran has no result, which makes the exercise indeterminate
 * again: it only counts as passed once the code has passed every test.
 */
export function computeExerciseStatus(
  testIds: readonly string[],
  results: Record<string, TestStatus>,
): ExerciseStatus {
  // Not `results[id]`: an id like "constructor" must not find a result.
  const statuses = testIds.map((id) =>
    Object.hasOwn(results, id) ? results[id] : 'indeterminate',
  );

  if (statuses.length === 0 || statuses.includes('indeterminate')) {
    return 'indeterminate';
  }

  return statuses.includes('failed') ? 'failed' : 'passed';
}
