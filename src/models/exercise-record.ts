import { ExerciseStats } from './exercise-stats';
import { ExerciseSubmission } from './exercise-submission';
import { SubmissionResult } from './exercise-test-case';

/**
 * Sent to POST /api/exercises/:id after code has been compiled and run in
 * the browser: the code, and how it went. The server takes the browser's
 * word for it.
 */
export type SubmissionRequestBody = SubmissionResult & { code: string };

/** What POST /api/exercises/:id sends back. */
export type SubmissionResponseBody = {
  /** Everyone's counts including this submission; null if they couldn't be counted. */
  stats: ExerciseStats | null;
  /** The saved submission; null when signed out, as nothing is saved then. */
  submission: ExerciseSubmission | null;
};

/**
 * What GET /api/exercises/:id sends: what the signed-in user has saved for
 * an exercise.
 */
export type ExerciseRecordResponseBody = {
  /** The code last submitted; null if they've never submitted. */
  code: string | null;
  /** How that submission went. */
  result: SubmissionResult | null;
  /** Their most recent submissions, newest first. */
  submissions: ExerciseSubmission[];
};
