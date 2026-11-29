import { computeExerciseStatus } from '../src/exercises/status.ts';

import type {
  ProgressResponseBody,
  TestStatus,
} from '../src/models/exercise-status.ts';
import { auth } from './auth.ts';
// Generated before each build; see scripts/generate-test-ids.ts.
import TEST_IDS from './test-ids.json';

type Row = { exerciseId: string; testStatuses: string };

const testIds: Record<string, string[]> = TEST_IDS;

/**
 * The user's status on every exercise they have a determinate one for,
 * from one query. Exercises they haven't submitted, and ones with tests
 * their code hasn't run against yet, are left out.
 */
export async function getStatuses(
  db: D1Database,
  userId: string,
): Promise<Record<string, TestStatus>> {
  const { results } = await db
    .prepare(
      'select "exerciseId", "testStatuses" from "exercise_record" where "userId" = ?',
    )
    .bind(userId)
    .all<Row>();

  const statuses: Record<string, TestStatus> = {};

  for (const { exerciseId, testStatuses } of results) {
    // A record can outlive its exercise, if one is removed or renumbered.
    if (!Object.hasOwn(testIds, exerciseId)) continue;

    const status = computeExerciseStatus(
      testIds[exerciseId],
      JSON.parse(testStatuses),
    );

    if (status !== 'indeterminate') {
      statuses[exerciseId] = status;
    }
  }

  return statuses;
}

/** GET /api/progress */
export async function getProgressHandler(
  request: Request,
  env: Env,
): Promise<Response> {
  // Each user's own, so never from a cache.
  const headers = { 'Cache-Control': 'no-store' };

  try {
    const session = await auth(env).api.getSession({
      headers: request.headers,
    });

    if (!session) {
      return Response.json(
        { error: 'Not signed in' },
        { status: 401, headers },
      );
    }

    const body: ProgressResponseBody = {
      statuses: await getStatuses(env.DB, session.user.id),
    };

    return Response.json(body, { headers });
  } catch (err) {
    console.error('[progress] read failed', err);

    return Response.json(
      { error: 'Failed to load progress' },
      { status: 500, headers },
    );
  }
}
