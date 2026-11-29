import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NzMessageService } from 'ng-zorro-antd/message';
import { Observable, of, Subject, throwError } from 'rxjs';
import { ExerciseSource } from '../../models/exercise';
import {
  ExerciseRecordResponseBody,
  SubmissionResponseBody,
} from '../../models/exercise-record';
import { ExerciseStats } from '../../models/exercise-stats';
import { TestStatus } from '../../models/exercise-status';
import { ExerciseSubmission } from '../../models/exercise-submission';
import { SubmissionResult, TestResult } from '../../models/exercise-test-case';
import { Auth, AuthUser } from '../services/auth';
import { DraftStore } from '../services/draft-store';
import { ExerciseRunner } from '../services/exercise-runner';
import { Progress } from '../services/progress';
import { Stats } from '../services/stats';
import { ExerciseStore, MIN_SUBMIT_MS } from './exercise-store';

const EXERCISE = { id: '1-1' } as ExerciseSource;

const PASSED: TestResult = {
  status: 'passed',
  actualStdout: '',
  actualStderr: '',
  stopReason: null,
  exitCode: 0,
};
const FAILED: TestResult = { ...PASSED, status: 'failed' };

function result(...tests: TestResult[]): SubmissionResult {
  return {
    compilationError: '',
    compilerWarnings: '',
    tests: Object.fromEntries(tests.map((test, i) => [`t${i}`, test])),
  };
}

const NO_RECORD: ExerciseRecordResponseBody = {
  code: null,
  result: null,
  submissions: [],
};

/** What saving answers when signed out: counted, nothing saved. */
const NOT_SAVED: SubmissionResponseBody = { stats: null, submission: null };

const SUBMISSION: ExerciseSubmission = {
  id: 's1',
  created: '2026-11-29T10:00:00.000Z',
  status: 'passed',
  passed: 1,
  total: 1,
  code: 'code',
};

function setup({
  user = null,
  progress = of({}),
  stats = of({}),
  record = of(NO_RECORD),
  saved = of(NOT_SAVED),
  drafts = {},
}: {
  user?: Pick<AuthUser, 'id'> | null;
  progress?: Observable<Record<string, TestStatus>>;
  stats?: Observable<Record<string, ExerciseStats>>;
  record?: Observable<ExerciseRecordResponseBody>;
  saved?: Observable<SubmissionResponseBody>;
  drafts?: Record<string, string>;
} = {}) {
  const auth = { user: signal(user) };
  const message = {
    info: vi.fn(() => ({ messageId: 'pending' })),
    success: vi.fn(),
    error: vi.fn(),
    remove: vi.fn(),
  };
  const runner = {
    submit: vi.fn(async (): Promise<SubmissionResult | null> => null),
  };
  const getStatuses = vi.fn(() => progress);
  const getRecord = vi.fn((_exerciseId: string) => record);
  const saveSubmission = vi.fn(
    (_exerciseId: string, _submission: unknown) => saved,
  );
  const kept = new Map(Object.entries(drafts));
  const draftStore = {
    get: (id: string) =>
      kept.has(id) ? { code: kept.get(id)!, savedAt: '' } : null,
    delete: vi.fn((id: string) => void kept.delete(id)),
  };

  TestBed.configureTestingModule({
    providers: [
      { provide: Auth, useValue: auth },
      { provide: NzMessageService, useValue: message },
      { provide: ExerciseRunner, useValue: runner },
      {
        provide: Progress,
        useValue: { getStatuses, getRecord, saveSubmission },
      },
      { provide: DraftStore, useValue: draftStore },
      { provide: Stats, useValue: { getAll: () => stats } },
    ],
  });

  const store = TestBed.inject(ExerciseStore);
  // The store watches who is signed in through an effect.
  const settle = () => TestBed.tick();
  settle();

  return {
    store,
    auth,
    message,
    runner,
    getStatuses,
    getRecord,
    saveSubmission,
    draftStore,
    settle,
  };
}

/** Submits and waits it out, past the least time a submission takes. */
async function submit(
  store: ExerciseStore,
  exercise: ExerciseSource,
  code: string,
): Promise<void> {
  const submitted = store.submit(exercise, code);
  await vi.advanceTimersByTimeAsync(MIN_SUBMIT_MS);
  await submitted;
}

describe('ExerciseStore', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('progress', () => {
    it("isn't asked for while signed out", () => {
      const { store, getStatuses } = setup();

      expect(getStatuses).not.toHaveBeenCalled();
      expect(store.statusOf('1-1')).toBe('indeterminate');
    });

    it("gives a signed-in user's status on each exercise", () => {
      const { store } = setup({
        user: { id: 'u1' },
        progress: of({ '1-1': 'passed', '1-2': 'failed' }),
      });

      expect(store.statusOf('1-1')).toBe('passed');
      expect(store.statusOf('1-2')).toBe('failed');
      expect(store.statusOf('1-3')).toBe('indeterminate');
    });

    it('loads on sign-in and clears on sign-out', () => {
      const { store, auth, getStatuses, settle } = setup({
        progress: of({ '1-1': 'passed' }),
      });

      auth.user.set({ id: 'u1' });
      settle();
      expect(getStatuses).toHaveBeenCalledTimes(1);
      expect(store.statusOf('1-1')).toBe('passed');

      auth.user.set(null);
      settle();
      expect(store.statusOf('1-1')).toBe('indeterminate');
    });

    it("says so and logs when it can't be loaded", () => {
      const failure = new Error('offline');

      const { store, message } = setup({
        user: { id: 'u1' },
        progress: throwError(() => failure),
      });

      expect(message.error).toHaveBeenCalledWith("Couldn't load your progress");
      expect(console.error).toHaveBeenCalledWith(
        '[exercises] failed to load progress',
        failure,
      );
      expect(store.statusOf('1-1')).toBe('indeterminate');
    });

    it("doesn't mistake an inherited property for a status", () => {
      const { store } = setup({ user: { id: 'u1' } });

      expect(store.statusOf('constructor')).toBe('indeterminate');
    });
  });

  describe('stats', () => {
    it('has none until loaded', () => {
      const { store } = setup({
        stats: of({ '1-1': { compiled: 4, passed: 1 } }),
      });

      expect(store.statsOf('1-1')).toBeNull();
    });

    it("gives an exercise's counts once loaded, zero if nobody has submitted", () => {
      const { store } = setup({
        stats: of({ '1-1': { compiled: 4, passed: 1 } }),
      });

      store.loadStats();

      expect(store.statsOf('1-1')).toEqual({ compiled: 4, passed: 1 });
      expect(store.statsOf('1-2')).toEqual({ compiled: 0, passed: 0 });
    });

    it('keeps the counts it has while loading them again', () => {
      const second = new Subject<Record<string, ExerciseStats>>();
      const responses = [of({ '1-1': { compiled: 4, passed: 1 } }), second];
      const { store } = setup();
      TestBed.inject(Stats).getAll = () => responses.shift()!;

      store.loadStats();
      store.loadStats();
      expect(store.statsOf('1-1')).toEqual({ compiled: 4, passed: 1 });

      second.next({ '1-1': { compiled: 5, passed: 2 } });
      expect(store.statsOf('1-1')).toEqual({ compiled: 5, passed: 2 });
    });

    it("says so and logs when they can't be loaded", () => {
      const failure = new Error('offline');
      const { store, message } = setup({ stats: throwError(() => failure) });

      store.loadStats();

      expect(message.error).toHaveBeenCalledWith(
        "Couldn't load the submission counts",
      );
      expect(console.error).toHaveBeenCalledWith(
        '[exercises] failed to load exercise stats',
        failure,
      );
      expect(store.statsOf('1-1')).toBeNull();
    });
  });

  describe('submitting', () => {
    it('is pending while the code runs, then passed', async () => {
      const { store, runner, message } = setup();
      let finish!: (value: SubmissionResult) => void;
      runner.submit.mockReturnValue(
        new Promise((resolve) => (finish = resolve)),
      );

      const submitted = store.submit(EXERCISE, 'code');

      expect(runner.submit).toHaveBeenCalledWith(EXERCISE, 'code');
      expect(store.statusOf('1-1')).toBe('pending');
      expect(store.submitting()).toBe(true);
      // Only the submitted exercise.
      expect(store.statusOf('1-2')).toBe('indeterminate');

      finish(result(PASSED, PASSED));
      await vi.advanceTimersByTimeAsync(MIN_SUBMIT_MS);
      await submitted;

      expect(store.statusOf('1-1')).toBe('passed');
      expect(store.submitting()).toBe(false);
      expect(store.resultOf('1-1')).toEqual(result(PASSED, PASSED));
      expect(message.success).toHaveBeenCalledWith('2/2 Tests Passed');
      expect(message.remove).toHaveBeenCalledWith('pending');
    });

    it('is failed when any test failed', async () => {
      const { store, runner, message } = setup();
      runner.submit.mockResolvedValue(result(PASSED, FAILED));

      await submit(store, EXERCISE, 'code');

      expect(store.statusOf('1-1')).toBe('failed');
      expect(message.error).toHaveBeenCalledWith('1/2 Tests Failed');
    });

    it("is failed when the code didn't compile", async () => {
      const { store, runner, message } = setup();
      runner.submit.mockResolvedValue({
        compilationError: 'main.c:1: error',
        compilerWarnings: '',
        tests: { t0: { ...FAILED, exitCode: null } },
      });

      await submit(store, EXERCISE, 'code');

      expect(store.statusOf('1-1')).toBe('failed');
      expect(message.error).toHaveBeenCalledWith('Compilation Error');
    });

    it("replaces the server's status with the newer result", async () => {
      const { store, runner } = setup({
        user: { id: 'u1' },
        progress: of({ '1-1': 'passed' }),
      });
      runner.submit.mockResolvedValue(result(FAILED));

      await submit(store, EXERCISE, 'code');

      expect(store.statusOf('1-1')).toBe('failed');
    });

    it('keeps the last known status when submitting fails', async () => {
      const { store, runner, message } = setup({
        user: { id: 'u1' },
        progress: of({ '1-1': 'passed' }),
      });
      runner.submit.mockRejectedValue(new Error('boom'));

      await submit(store, EXERCISE, 'code');

      expect(store.statusOf('1-1')).toBe('passed');
      expect(store.submitting()).toBe(false);
      expect(message.error).toHaveBeenCalledWith('Failed to Submit Exercise');
      expect(console.error).toHaveBeenCalled();
    });

    it('changes nothing when nothing ran', async () => {
      const { store, message } = setup();

      await submit(store, EXERCISE, 'code');

      expect(store.statusOf('1-1')).toBe('indeterminate');
      expect(store.resultOf('1-1')).toBeNull();
      expect(message.success).not.toHaveBeenCalled();
      expect(message.error).not.toHaveBeenCalled();
    });

    it('stays pending for a moment even when the code runs instantly', async () => {
      const { store, runner } = setup();
      runner.submit.mockResolvedValue(result(PASSED));

      const submitted = store.submit(EXERCISE, 'code');
      await vi.advanceTimersByTimeAsync(MIN_SUBMIT_MS - 1);
      expect(store.statusOf('1-1')).toBe('pending');

      await vi.advanceTimersByTimeAsync(1);
      await submitted;
      expect(store.statusOf('1-1')).toBe('passed');
    });

    it('ignores a submission while another is running', async () => {
      const { store, runner } = setup();
      let finish!: (value: SubmissionResult) => void;
      runner.submit.mockReturnValue(
        new Promise((resolve) => (finish = resolve)),
      );

      const first = store.submit(EXERCISE, 'code');
      await store.submit({ id: '1-2' } as ExerciseSource, 'other');

      expect(runner.submit).toHaveBeenCalledTimes(1);
      expect(store.statusOf('1-2')).toBe('indeterminate');

      finish(result(PASSED));
      await vi.advanceTimersByTimeAsync(MIN_SUBMIT_MS);
      await first;
    });
  });

  describe('saved work', () => {
    const RECORD: ExerciseRecordResponseBody = {
      code: 'saved code',
      result: result(PASSED),
      submissions: [SUBMISSION],
    };

    it("isn't asked for while signed out", () => {
      const { store, getRecord, settle } = setup();

      store.open('1-1');
      settle();

      expect(getRecord).not.toHaveBeenCalled();
      expect(store.savedCodeOf('1-1')).toBeNull();
      expect(store.submissionsOf('1-1')).toEqual([]);
    });

    it("loads the open exercise's record for a signed-in user", () => {
      const { store, getRecord, settle } = setup({
        user: { id: 'u1' },
        record: of(RECORD),
      });

      store.open('1-1');
      settle();

      expect(getRecord).toHaveBeenCalledWith('1-1');
      expect(store.savedCodeOf('1-1')).toEqual({
        code: 'saved code',
        submittedAt: SUBMISSION.created,
      });
      expect(store.resultOf('1-1')).toEqual(result(PASSED));
      expect(store.submissionsOf('1-1')).toEqual([SUBMISSION]);
    });

    it('has no saved code for an exercise never submitted', () => {
      const { store, settle } = setup({ user: { id: 'u1' } });

      store.open('1-1');
      settle();

      expect(store.savedCodeOf('1-1')).toBeNull();
    });

    it('loads it on signing in while the exercise is open', () => {
      const { store, auth, getRecord, settle } = setup({ record: of(RECORD) });
      store.open('1-1');
      settle();

      auth.user.set({ id: 'u1' });
      settle();

      expect(getRecord).toHaveBeenCalledTimes(1);
      expect(store.submissionsOf('1-1')).toEqual([SUBMISSION]);
    });

    it('forgets it on sign-out', () => {
      const { store, auth, settle } = setup({
        user: { id: 'u1' },
        record: of(RECORD),
      });
      store.open('1-1');
      settle();

      auth.user.set(null);
      settle();

      expect(store.savedCodeOf('1-1')).toBeNull();
      expect(store.submissionsOf('1-1')).toEqual([]);
      expect(store.resultOf('1-1')).toBeNull();
    });

    it("says so and logs when it can't be loaded", () => {
      const { store, message, settle } = setup({
        user: { id: 'u1' },
        record: throwError(() => new Error('offline')),
      });

      store.open('1-1');
      settle();

      expect(message.error).toHaveBeenCalledWith(
        "Couldn't load your saved work",
      );
      expect(console.error).toHaveBeenCalled();
    });

    it("prefers this visit's result to the saved one", async () => {
      const { store, runner, settle } = setup({
        user: { id: 'u1' },
        record: of(RECORD),
      });
      store.open('1-1');
      settle();
      runner.submit.mockResolvedValue(result(FAILED));

      await submit(store, EXERCISE, 'code');

      expect(store.resultOf('1-1')).toEqual(result(FAILED));
    });
  });

  describe('saving a submission', () => {
    it('sends the code and how it went, signed in or not', async () => {
      const { store, runner, saveSubmission } = setup();
      runner.submit.mockResolvedValue(result(PASSED));

      await submit(store, EXERCISE, 'code');

      expect(saveSubmission).toHaveBeenCalledWith('1-1', {
        code: 'code',
        ...result(PASSED),
      });
    });

    it('sends nothing when nothing ran', async () => {
      const { store, saveSubmission } = setup();

      await submit(store, EXERCISE, 'code');

      expect(saveSubmission).not.toHaveBeenCalled();
    });

    it('puts the saved submission first in the history', async () => {
      const older = { ...SUBMISSION, id: 's0' };
      const { store, runner, settle } = setup({
        user: { id: 'u1' },
        record: of({ code: 'old', result: null, submissions: [older] }),
        saved: of({ stats: null, submission: SUBMISSION }),
      });
      store.open('1-1');
      settle();
      runner.submit.mockResolvedValue(result(PASSED));

      await submit(store, EXERCISE, 'code');

      expect(store.submissionsOf('1-1')).toEqual([SUBMISSION, older]);
      expect(store.savedCodeOf('1-1')).toEqual({
        code: 'code',
        submittedAt: SUBMISSION.created,
      });
    });

    it("updates the exercise's counts when they've loaded", async () => {
      const { store, runner } = setup({
        stats: of({ '1-2': { compiled: 3, passed: 1 } }),
        saved: of({ stats: { compiled: 8, passed: 5 }, submission: null }),
      });
      store.loadStats();
      runner.submit.mockResolvedValue(result(PASSED));

      await submit(store, EXERCISE, 'code');

      expect(store.statsOf('1-1')).toEqual({ compiled: 8, passed: 5 });
      expect(store.statsOf('1-2')).toEqual({ compiled: 3, passed: 1 });
    });

    it("leaves the counts unloaded if they haven't loaded", async () => {
      const { store, runner } = setup({
        saved: of({ stats: { compiled: 8, passed: 5 }, submission: null }),
      });
      runner.submit.mockResolvedValue(result(PASSED));

      await submit(store, EXERCISE, 'code');

      expect(store.statsOf('1-1')).toBeNull();
    });

    it('drops the draft once its code is saved', async () => {
      const { store, runner, draftStore } = setup({
        user: { id: 'u1' },
        saved: of({ stats: null, submission: SUBMISSION }),
        drafts: { '1-1': 'code' },
      });
      runner.submit.mockResolvedValue(result(PASSED));

      await submit(store, EXERCISE, 'code');

      expect(draftStore.delete).toHaveBeenCalledWith('1-1');
    });

    it('keeps a draft typed since submitting, and one that was not saved', async () => {
      const typedSince = setup({
        user: { id: 'u1' },
        saved: of({ stats: null, submission: SUBMISSION }),
        drafts: { '1-1': 'newer code' },
      });
      typedSince.runner.submit.mockResolvedValue(result(PASSED));
      await submit(typedSince.store, EXERCISE, 'code');
      expect(typedSince.draftStore.delete).not.toHaveBeenCalled();

      TestBed.resetTestingModule();
      // Signed out: nothing is saved, so the draft is all that keeps the code.
      const signedOut = setup({ drafts: { '1-1': 'code' } });
      signedOut.runner.submit.mockResolvedValue(result(PASSED));
      await submit(signedOut.store, EXERCISE, 'code');
      expect(signedOut.draftStore.delete).not.toHaveBeenCalled();
    });

    it("tells a signed-in user when it couldn't be saved, and keeps the result", async () => {
      const { store, runner, message } = setup({
        user: { id: 'u1' },
        saved: throwError(() => new Error('offline')),
      });
      runner.submit.mockResolvedValue(result(PASSED));

      await submit(store, EXERCISE, 'code');

      expect(message.error).toHaveBeenCalledWith(
        "Couldn't save your submission",
      );
      expect(store.statusOf('1-1')).toBe('passed');
    });

    it("doesn't bother someone signed out when only the count was lost", async () => {
      const { store, runner, message } = setup({
        saved: throwError(() => new Error('offline')),
      });
      runner.submit.mockResolvedValue(result(PASSED));

      await submit(store, EXERCISE, 'code');

      expect(message.error).not.toHaveBeenCalled();
      expect(console.error).toHaveBeenCalled();
    });
  });
});
