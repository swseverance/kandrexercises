/** How everyone's submissions to an exercise have fared. */
export type ExerciseStats = {
  /** Submissions that compiled. */
  compiled: number;
  /** Of those, the ones that passed every test. */
  passed: number;
};

/**
 * What GET /api/stats sends: counts by exercise id. An exercise nobody has
 * submitted isn't in it.
 */
export type ExerciseStatsResponseBody = {
  stats: Record<string, ExerciseStats>;
};
