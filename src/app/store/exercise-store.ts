import { computed, inject, Service, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { NzMessageService } from 'ng-zorro-antd/message';
import { catchError, distinctUntilChanged, map, of, switchMap } from 'rxjs';
import { computeExerciseStatus } from '../../exercises/status';
import { ExerciseSource } from '../../models/exercise';
import { ExerciseStats } from '../../models/exercise-stats';
import { ExerciseStatus, TestStatus } from '../../models/exercise-status';
import { SubmissionResult } from '../../models/exercise-test-case';
import { Auth } from '../services/auth';
import { ExerciseRunner } from '../services/exercise-runner';
import { Progress } from '../services/progress';
import { Stats } from '../services/stats';

/**
 * The least time a submission appears to take. A quick one would otherwise
 * flash "Pending" and its result past faster than they can be read.
 */
export const MIN_SUBMIT_MS = 1000;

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

  /**
   * The signed-in user's status by exercise id, as the server has it.
   * Empty when signed out.
   */
  private readonly progress = signal<Record<string, TestStatus>>({});

  /** How this visit's latest submission to each exercise went, by exercise id. */
  private readonly results = signal<Record<string, SubmissionResult>>({});

  /** The exercise whose submission is running. One runs at a time. */
  private readonly submittingId = signal<string | null>(null);

  /** Everyone's counts by exercise id; null until loaded, and if they can't be. */
  private readonly stats = signal<Record<string, ExerciseStats> | null>(null);

  /** True while any submission is running. */
  readonly submitting = computed(() => this.submittingId() !== null);

  constructor() {
    // Progress follows who is signed in: loaded on sign-in, cleared on
    // sign-out. There's never a user while prerendering, so no request then.
    toObservable(inject(Auth).user)
      .pipe(
        map((user) => user?.id ?? null),
        distinctUntilChanged(),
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

  /** How this visit's latest submission to an exercise went, if there was one. */
  resultOf(exerciseId: string): SubmissionResult | null {
    const results = this.results();

    return Object.hasOwn(results, exerciseId) ? results[exerciseId] : null;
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

/** A submission ran against every test, so its status is never indeterminate. */
function statusOfResult(result: SubmissionResult): ExerciseStatus {
  const statuses = Object.fromEntries(
    Object.entries(result.tests).map(([id, test]) => [id, test.status]),
  );

  return computeExerciseStatus(Object.keys(statuses), statuses);
}
