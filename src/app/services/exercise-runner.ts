import { Service } from '@angular/core';
import { ExerciseSource } from '../../models/exercise';
import { SubmissionResult } from '../../models/exercise-test-case';

/**
 * Formats C code, and compiles and runs it against an exercise's tests.
 *
 * Neither is implemented yet: both will run in the browser. Until then the
 * exercise page calls these and nothing comes of it.
 */
@Service()
export class ExerciseRunner {
  /** The code formatted. For now, the code as it was given. */
  async format(code: string): Promise<string> {
    return code;
  }

  /**
   * How the code did on each of the exercise's tests. For now null: nothing
   * was compiled or run.
   */
  async submit(
    _exercise: ExerciseSource,
    _code: string,
  ): Promise<SubmissionResult | null> {
    return null;
  }
}
