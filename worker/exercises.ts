import type {
  ExerciseRecordResponseBody,
  SubmissionResponseBody,
} from '../src/models/exercise-record.ts';
import type { ExerciseStats } from '../src/models/exercise-stats.ts';
import type { ExerciseSubmission } from '../src/models/exercise-submission.ts';
import {
  parseSubmission,
  SUBMISSION_HISTORY_LIMIT,
  type ParsedSubmission,
} from '../src/shared/submission.ts';
import { auth } from './auth.ts';
// Generated before each build; see scripts/generate-test-ids.ts.
import TEST_IDS from './test-ids.json';

const testIds: Record<string, string[]> = TEST_IDS;

/** Each user's own, so never from a cache. */
const headers = { 'Cache-Control': 'no-store' };

/** A submission is at most 20,000 characters of code and truncated outputs. */
const MAX_BODY_BYTES = 2 * 1024 * 1024;

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers });

async function userIdOf(request: Request, env: Env): Promise<string | null> {
  const session = await auth(env).api.getSession({ headers: request.headers });

  return session?.user.id ?? null;
}

type SubmissionRow = {
  id: string;
  createdAt: string;
  status: ExerciseSubmission['status'];
  passed: number;
  total: number;
  code: string;
};

/** The user's most recent submissions for an exercise, newest first. */
async function getSubmissions(
  db: D1Database,
  userId: string,
  exerciseId: string,
): Promise<ExerciseSubmission[]> {
  const { results } = await db
    .prepare(
      `select "id", "createdAt", "status", "passed", "total", "code"
       from "exercise_submission"
       where "userId" = ? and "exerciseId" = ?
       order by "createdAt" desc
       limit ?`,
    )
    .bind(userId, exerciseId, SUBMISSION_HISTORY_LIMIT)
    .all<SubmissionRow>();

  return results.map(({ createdAt, ...submission }) => ({
    ...submission,
    created: createdAt,
  }));
}

/**
 * Counts a submission that compiled, and whether it passed every test.
 * Returns the counts including it, or null if they couldn't be counted: a
 * submission is saved whether or not it's counted.
 */
async function recordCompiledSubmission(
  db: D1Database,
  exerciseId: string,
  passed: boolean,
): Promise<ExerciseStats | null> {
  try {
    return await db
      .prepare(
        `insert into "exercise_stats" ("exerciseId", "compiled", "passed")
         values (?, 1, ?)
         on conflict ("exerciseId") do update set
           "compiled" = "compiled" + 1,
           "passed" = "passed" + excluded."passed"
         returning "compiled", "passed"`,
      )
      .bind(exerciseId, passed ? 1 : 0)
      .first<ExerciseStats>();
  } catch (err) {
    console.warn('[exercise-stats] count failed', err);
    return null;
  }
}

/**
 * Saves a submission as the exercise's current state and adds it to the
 * history, dropping whatever falls off the end of it, in one atomic write.
 */
async function saveSubmission(
  db: D1Database,
  userId: string,
  exerciseId: string,
  { code, result, statuses, status, passed, total }: ParsedSubmission,
): Promise<ExerciseSubmission> {
  const submission: ExerciseSubmission = {
    id: crypto.randomUUID(),
    created: new Date().toISOString(),
    status,
    passed,
    total,
    code,
  };

  await db.batch([
    db
      .prepare(
        `insert into "exercise_record"
           ("userId", "exerciseId", "testStatuses", "updatedAt", "code", "results")
         values (?, ?, ?, ?, ?, ?)
         on conflict ("userId", "exerciseId") do update set
           "testStatuses" = excluded."testStatuses",
           "updatedAt" = excluded."updatedAt",
           "code" = excluded."code",
           "results" = excluded."results"`,
      )
      .bind(
        userId,
        exerciseId,
        JSON.stringify(statuses),
        submission.created,
        code,
        JSON.stringify(result),
      ),
    db
      .prepare(
        `insert into "exercise_submission"
           ("id", "userId", "exerciseId", "code", "status", "passed", "total", "createdAt")
         values (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        submission.id,
        userId,
        exerciseId,
        code,
        status,
        passed,
        total,
        submission.created,
      ),
    // Only the newest are ever shown, so the rest needn't be kept.
    db
      .prepare(
        `delete from "exercise_submission"
         where "userId" = ?1 and "exerciseId" = ?2 and "id" not in (
           select "id" from "exercise_submission"
           where "userId" = ?1 and "exerciseId" = ?2
           order by "createdAt" desc
           limit ?3
         )`,
      )
      .bind(userId, exerciseId, SUBMISSION_HISTORY_LIMIT),
  ]);

  return submission;
}

/**
 * GET /api/exercises/:id: what the signed-in user has saved for an
 * exercise. The exercise itself is part of the site, not sent from here.
 */
async function getExerciseHandler(
  request: Request,
  env: Env,
  exerciseId: string,
): Promise<Response> {
  const userId = await userIdOf(request, env);

  if (!userId) return json({ error: 'Not signed in' }, 401);

  const [record, submissions] = await Promise.all([
    env.DB.prepare(
      `select "code", "results" from "exercise_record"
       where "userId" = ? and "exerciseId" = ?`,
    )
      .bind(userId, exerciseId)
      .first<{ code: string; results: string | null }>(),
    getSubmissions(env.DB, userId, exerciseId),
  ]);

  const body: ExerciseRecordResponseBody = {
    code: record?.results ? record.code : null,
    result: record?.results ? JSON.parse(record.results) : null,
    submissions,
  };

  return json(body);
}

/**
 * POST /api/exercises/:id: records a submission the browser has compiled
 * and run. Counted for everyone; saved only for someone signed in.
 */
async function submitExerciseHandler(
  request: Request,
  env: Env,
  exerciseId: string,
): Promise<Response> {
  if (Number(request.headers.get('content-length')) > MAX_BODY_BYTES) {
    return json({ error: 'The submission is too large' }, 413);
  }

  const text = await request.text();

  if (text.length > MAX_BODY_BYTES) {
    return json({ error: 'The submission is too large' }, 413);
  }

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return json({ error: 'The submission must be JSON' }, 400);
  }

  const submission = parseSubmission(body, testIds[exerciseId]);

  if ('error' in submission) return json({ error: submission.error }, 400);

  const userId = await userIdOf(request, env);

  // A submission that didn't compile isn't counted.
  const [stats, saved] = await Promise.all([
    submission.result.compilationError
      ? null
      : recordCompiledSubmission(
          env.DB,
          exerciseId,
          submission.status === 'passed',
        ),
    userId ? saveSubmission(env.DB, userId, exerciseId, submission) : null,
  ]);

  const response: SubmissionResponseBody = { stats, submission: saved };

  return json(response);
}

/** /api/exercises/:id */
export async function exercisesHandler(
  request: Request,
  env: Env,
  exerciseId: string,
): Promise<Response> {
  // Not `testIds[exerciseId]`: an id like "constructor" must not match.
  if (!Object.hasOwn(testIds, exerciseId)) {
    return json({ error: 'No such exercise' }, 404);
  }

  try {
    if (request.method === 'GET') {
      return await getExerciseHandler(request, env, exerciseId);
    }

    if (request.method === 'POST') {
      return await submitExerciseHandler(request, env, exerciseId);
    }

    return json({ error: 'Not found' }, 404);
  } catch (err) {
    console.error(`[exercise] ${request.method} failed`, err);

    return json({ error: 'Something went wrong' }, 500);
  }
}
