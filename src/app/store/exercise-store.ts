import { computed, inject, Service, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { NzMessageService } from 'ng-zorro-antd/message';
import {
  catchError,
  combineLatest,
  distinctUntilChanged,
  map,
  of,
  switchMap,
} from 'rxjs';
import { computeExerciseStatus } from '../../exercises/status';
import { ExerciseSource } from '../../models/exercise';
import { ExerciseStats } from '../../models/exercise-stats';
import { ExerciseStatus, TestStatus } from '../../models/exercise-status';
import { ExerciseSubmission } from '../../models/exercise-submission';
import { SubmissionResult } from '../../models/exercise-test-case';
import {
  SUBMISSION_HISTORY_LIMIT,
  truncateResult,
} from '../../shared/submission';
import { Auth } from '../services/auth';
import { DraftStore } from '../services/draft-store';
import { ExerciseRunner } from '../services/exercise-runner';
import { Progress } from '../services/progress';
import { Stats } from '../services/stats';

/**
 * The least time a submission appears to take. A quick one would otherwise
 * flash "Pending" and its result past faster than they can be read.
 */
export const MIN_SUBMIT_MS = 1000;

/** What a signed-in user has saved on the server for an exercise. */
type SavedRecord = {
  /** The code they last submitted; null if they never have. */
  code: string | null;
  /** How that submission went. */
  result: SubmissionResult | null;
  /** Their most recent submissions, newest first. */
  submissions: ExerciseSubmission[];
};

/** Where the user stands on an exercise, as the exercise list shows it. */
export type ListedStatus = ExerciseStatus | 'pending';

/**
 * What the pages know about the exercises beyond their content: how the
 * user is doing on each, and everyone's counts. One place holds it, so the
 * exercise list and the exercise page can't disagree.
 *
 * Components read the signals and call the methods; nothing else changes
 * the state. The methods also do what goes with a change: asking the
 * services, and telling the user how it went.
 */
@Service()
export class ExerciseStore {
  private readonly runner = inject(ExerciseRunner);
  private readonly statsService = inject(Stats);
  private readonly progressService = inject(Progress);
  private readonly message = inject(NzMessageService);
  private readonly drafts = inject(DraftStore);
  private readonly auth = inject(Auth);

  /**
   * The signed-in user's status by exercise id, as the server has it.
   * Empty when signed out.
   */
  private readonly progress = signal<Record<string, TestStatus>>({});

  /**
   * What the signed-in user has saved for the exercises they've opened, by
   * exercise id. Empty when signed out.
   */
  private readonly records = signal<Record<string, SavedRecord>>({});

  /** The exercise whose page is open, whose record is kept loaded. */
  private readonly openId = signal<string | null>(null);

  /** How this visit's latest submission to each exercise went, by exercise id. */
  private readonly results = signal<Record<string, SubmissionResult>>({});

  /** The exercise whose submission is running. One runs at a time. */
  private readonly submittingId = signal<string | null>(null);

  /** Everyone's counts by exercise id; null until loaded, and if they can't be. */
  private readonly stats = signal<Record<string, ExerciseStats> | null>(null);

  /** True while any submission is running. */
  readonly submitting = computed(() => this.submittingId() !== null);

  constructor() {
    const userId$ = toObservable(this.auth.user).pipe(
      map((user) => user?.id ?? null),
      distinctUntilChanged(),
    );

    // Progress follows who is signed in: loaded on sign-in, cleared on
    // sign-out. There's never a user while prerendering, so no request then.
    userId$
      .pipe(
        switchMap((userId) =>
          userId
            ? this.progressService.getStatuses().pipe(
                // Progress is an extra: the list works without it.
                catchError((err) => {
                  console.error('[exercises] failed to load progress', err);
                  this.message.error("Couldn't load your progress");
                  return of({});
                }),
              )
            : of({}),
        ),
      )
      .subscribe((progress) => this.progress.set(progress));

    // What's saved belongs to whoever is signed in.
    userId$.subscribe(() => this.records.set({}));

    // The open exercise's record: loaded when the page opens, and again
    // when someone signs in while on it.
    combineLatest([userId$, toObservable(this.openId)])
      .pipe(
        switchMap(([userId, exerciseId]) =>
          userId && exerciseId
            ? this.progressService.getRecord(exerciseId).pipe(
                map((record) => ({ exerciseId, record })),
                catchError((err) => {
                  console.error('[exercises] failed to load saved work', err);
                  this.message.error("Couldn't load your saved work");
                  return of(null);
                }),
              )
            : of(null),
        ),
      )
      .subscribe((loaded) => {
        if (loaded) {
          this.records.update((records) => ({
            ...records,
            [loaded.exerciseId]: loaded.record,
          }));
        }
      });
  }

  /** Says which exercise's page is open, so its saved record gets loaded. */
  open(exerciseId: string | null): void {
    this.openId.set(exerciseId);
  }

  /**
   * Where the user stands on an exercise. A submission made this visit is
   * newer than what the server last said, so it wins.
   */
  statusOf(exerciseId: string): ListedStatus {
    if (this.submittingId() === exerciseId) return 'pending';

    const result = this.resultOf(exerciseId);

    if (result) return statusOfResult(result);

    const progress = this.progress();

    return Object.hasOwn(progress, exerciseId)
      ? progress[exerciseId]
      : 'indeterminate';
  }

  /**
   * How the latest submission to an exercise went: one made this visit, or
   * else the one the server has saved. Null if there's neither.
   */
  resultOf(exerciseId: string): SubmissionResult | null {
    const results = this.results();

    return Object.hasOwn(results, exerciseId)
      ? results[exerciseId]
      : (this.recordOf(exerciseId)?.result ?? null);
  }

  /**
   * The code the signed-in user last submitted to an exercise, and when.
   * Null if they haven't, or it hasn't loaded, or nobody is signed in.
   */
  savedCodeOf(
    exerciseId: string,
  ): { code: string; submittedAt: string | null } | null {
    const record = this.recordOf(exerciseId);

    return record?.code == null
      ? null
      : {
          code: record.code,
          submittedAt: record.submissions[0]?.created ?? null,
        };
  }

  /** The signed-in user's recent submissions to an exercise, newest first. */
  submissionsOf(exerciseId: string): ExerciseSubmission[] {
    return this.recordOf(exerciseId)?.submissions ?? NO_SUBMISSIONS;
  }

  private recordOf(exerciseId: string): SavedRecord | null {
    const records = this.records();

    return Object.hasOwn(records, exerciseId) ? records[exerciseId] : null;
  }

  /**
   * Everyone's counts for an exercise. Null until they've loaded, and if
   * they couldn't be; an exercise nobody has submitted counts as zero.
   */
  statsOf(exerciseId: string): ExerciseStats | null {
    const stats = this.stats();

    return stats && (stats[exerciseId] ?? { compiled: 0, passed: 0 });
  }

  /**
   * Fetches everyone's counts. A page that shows them calls this as it
   * opens, in the browser; the counts already held stay on show meanwhile.
   */
  loadStats(): void {
    this.statsService.getAll().subscribe({
      next: (stats) => this.stats.set(stats),
      // The counts are an extra: pages show dashes, or leave them out.
      error: (err) => {
        console.error('[exercises] failed to load exercise stats', err);
        this.message.error("Couldn't load the submission counts");
      },
    });
  }

  /**
   * Compiles and runs the code against the exercise's tests, and says how
   * it went. Does nothing while another submission is running.
   */
  async submit(exercise: ExerciseSource, code: string): Promise<void> {
    if (this.submitting()) return;

    this.submittingId.set(exercise.id);
    const pending = this.message.info('Running Tests...', { nzDuration: 0 });

    try {
      // Together, not one after the other: a slow run isn't made slower.
      const [result] = await Promise.all([
        this.runner.submit(exercise, code),
        new Promise((resolve) => setTimeout(resolve, MIN_SUBMIT_MS)),
      ]);

      // Null when there's nowhere to run code.
      if (result) {
        this.results.update((results) => ({
          ...results,
          [exercise.id]: result,
        }));
        this.announce(result);
        this.save(exercise.id, code, result);
      }
    } catch (err) {
      // Nothing was graded, so the exercise keeps the status it had.
      console.error('[exercises] submit failed', err);
      this.message.error('Failed to Submit Exercise');
    } finally {
      this.message.remove(pending.messageId);
      this.submittingId.set(null);
    }
  }

  /**
   * Tells the server about a submission, without holding up its result.
   * It's counted for everyone, and saved for someone signed in.
   */
  private save(
    exerciseId: string,
    code: string,
    result: SubmissionResult,
  ): void {
    const signedIn = this.auth.user() !== null;
    // Long outputs are cut down to what's kept, so the request stays small.
    const saved = truncateResult(result);

    this.progressService
      .saveSubmission(exerciseId, { code, ...saved })
      .subscribe({
        next: ({ stats, submission }) => {
          // Only into counts that have loaded: on its own, this one would
          // make every other exercise look like it had none.
          if (stats && this.stats()) {
            this.stats.update((all) => ({ ...all, [exerciseId]: stats }));
          }

          if (submission) {
            this.records.update((records) => ({
              ...records,
              [exerciseId]: {
                code,
                result: saved,
                submissions: [
                  submission,
                  ...(this.recordOf(exerciseId)?.submissions ?? []),
                ].slice(0, SUBMISSION_HISTORY_LIMIT),
              },
            }));

            // The server has this code now, unless the user typed since.
            if (this.drafts.get(exerciseId)?.code === code) {
              this.drafts.delete(exerciseId);
            }
          }
        },
        error: (err) => {
          console.error('[exercises] failed to save submission', err);

          // Signed out, only the count was lost, which nobody would miss.
          if (signedIn) {
            this.message.error("Couldn't save your submission");
          }
        },
      });
  }

  private announce(result: SubmissionResult): void {
    if (result.compilationError) {
      this.message.error('Compilation Error');
      return;
    }

    const statuses = Object.values(result.tests).map((test) => test.status);
    const passed = statuses.filter((status) => status === 'passed').length;
    const failed = statuses.length - passed;

    if (failed) {
      this.message.error(`${failed}/${statuses.length} Tests Failed`);
    } else {
      this.message.success(`${passed}/${passed} Tests Passed`);
    }
  }
}

/** One array for every exercise without any, so readers see no change. */
const NO_SUBMISSIONS: ExerciseSubmission[] = [];

/** A submission ran against every test, so its status is never indeterminate. */
function statusOfResult(result: SubmissionResult): ExerciseStatus {
  const statuses = Object.fromEntries(
    Object.entries(result.tests).map(([id, test]) => [id, test.status]),
  );

  return computeExerciseStatus(Object.keys(statuses), statuses);
}
