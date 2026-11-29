import type {
  ExerciseStats,
  ExerciseStatsResponseBody,
} from '../src/models/exercise-stats.ts';

type Row = { exerciseId: string } & ExerciseStats;

/**
 * Every exercise's counts, by exercise id, from one query. An exercise
 * nobody has submitted has no row, so it isn't in the result.
 */
export async function getAllExerciseStats(
  db: D1Database,
): Promise<Record<string, ExerciseStats>> {
  const { results } = await db
    .prepare('select "exerciseId", "compiled", "passed" from "exercise_stats"')
    .all<Row>();

  return Object.fromEntries(
    results.map(({ exerciseId, compiled, passed }) => [
      exerciseId,
      { compiled, passed },
    ]),
  );
}

/** GET /api/stats */
export async function getStatsHandler(env: Env): Promise<Response> {
  try {
    const body: ExerciseStatsResponseBody = {
      stats: await getAllExerciseStats(env.DB),
    };

    return Response.json(body, {
      // The same for every visitor, and fine a minute out of date.
      headers: { 'Cache-Control': 'public, max-age=60' },
    });
  } catch (err) {
    // The counts are an extra: the page shows dashes without them.
    console.warn('[exercise-stats] read of all failed', err);

    return Response.json(
      { error: 'Failed to load exercise stats' },
      { status: 500 },
    );
  }
}
