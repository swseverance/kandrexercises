import { ExerciseStatus } from './exercise-status';

/** One graded submission, as it was when it was graded. */
export type ExerciseSubmission = {
  id: string;
  /** ISO 8601. */
  created: string;
  status: ExerciseStatus;
  /** How many of the exercise's tests passed. */
  passed: number;
  total: number;
  code: string;
};
