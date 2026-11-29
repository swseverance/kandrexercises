import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { CheckOutline, CopyOutline } from '@ant-design/icons-angular/icons';
import { provideNzIcons } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { ExerciseSource } from '../../../models/exercise';
import { ExerciseStats } from '../../../models/exercise-stats';
import { SubmissionResult } from '../../../models/exercise-test-case';
import { Auth, AuthUser } from '../../services/auth';
import { DraftStore } from '../../services/draft-store';
import { ExerciseRunner } from '../../services/exercise-runner';
import { ExerciseStore } from '../../store/exercise-store';
import { ExerciseDetail, STARTER_CODE } from './exercise-detail';

const EXERCISE: ExerciseSource = {
  id: '1-13a',
  chapter: 1,
  number: 13,
  suffix: 'a',
  title: 'Horizontal histogram',
  summary: 'Print a histogram.',
  description: '<p>Write a program to print a <em>histogram</em>.</p>',
  solution: 'int main() { return 0; }\n',
  laterSolution: '/* later */\n',
  tests: [
    { id: 'aaaaaaaa', stdin: 'a\n', expectedStdout: '1\n' },
    { id: 'bbbbbbbb', expectedStdout: '' },
  ],
};

const OTHER: ExerciseSource = {
  ...EXERCISE,
  id: '1-1',
  number: 1,
  suffix: undefined,
};

const PASSED = {
  status: 'passed',
  actualStdout: '',
  actualStderr: '',
  stopReason: null,
  exitCode: 0,
} as const;

async function render(
  exercise: ExerciseSource | null,
  {
    user = null,
    stats = null,
    results = {},
    drafts = {},
  }: {
    user?: AuthUser | null;
    stats?: Record<string, ExerciseStats> | null;
    results?: Record<string, SubmissionResult>;
    drafts?: Record<string, string>;
  } = {},
) {
  const message = { error: vi.fn() };
  const modal = { confirm: vi.fn() };
  const runner = {
    compilerDownload: signal<{ percent: number | null } | null>(null),
    format: vi.fn(async (code: string) => code),
  };
  const store = {
    results: signal(results),
    submitting: signal(false),
    submit: vi.fn(async () => undefined),
    loadStats: vi.fn(),
    resultOf: (id: string) => store.results()[id] ?? null,
    statsOf: (id: string) => stats && (stats[id] ?? { compiled: 0, passed: 0 }),
  };
  const saved = new Map(Object.entries(drafts));
  const draftStore = {
    get: vi.fn((id: string) =>
      saved.has(id) ? { code: saved.get(id)!, savedAt: '' } : null,
    ),
    set: vi.fn((id: string, code: string) => void saved.set(id, code)),
  };

  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideNzIcons([CheckOutline, CopyOutline]),
      { provide: NzMessageService, useValue: message },
      { provide: NzModalService, useValue: modal },
      { provide: ExerciseRunner, useValue: runner },
      { provide: ExerciseStore, useValue: store },
      { provide: DraftStore, useValue: draftStore },
      {
        provide: Auth,
        useValue: { user: signal(user), known: signal(true), signIn: vi.fn() },
      },
    ],
  });

  const fixture = TestBed.createComponent(ExerciseDetail);
  fixture.componentRef.setInput('exercise', exercise);
  await fixture.whenStable();

  return {
    fixture,
    root: fixture.nativeElement as HTMLElement,
    message,
    modal,
    runner,
    store,
    draftStore,
  };
}

function button(root: HTMLElement, label: string): HTMLButtonElement {
  return Array.from(root.querySelectorAll('button')).find(
    (el) => el.textContent?.trim() === label,
  )!;
}

/** The status shown in each test's panel header. */
function testLabels(root: HTMLElement): string[] {
  return Array.from(root.querySelectorAll('app-test-cases app-status')).map(
    (el) => el.textContent?.trim() ?? '',
  );
}

describe('ExerciseDetail', () => {
  afterEach(() => vi.restoreAllMocks());

  it("shows the exercise's name, title and description", async () => {
    const { root } = await render(EXERCISE);

    expect(root.querySelector('h1')?.textContent?.trim()).toBe(
      'Exercise 1-13a: Horizontal histogram',
    );
    expect(root.querySelector('app-exercise-description em')?.textContent).toBe(
      'histogram',
    );
  });

  it('titles and describes the page for search engines', async () => {
    await render(EXERCISE);

    expect(TestBed.inject(Title).getTitle()).toBe(
      'The C Programming Language, Exercise 1-13a: Horizontal histogram | K&R Exercises',
    );
    expect(TestBed.inject(Meta).getTag('name="description"')?.content).toBe(
      'Print a histogram.',
    );
  });

  it("shows the not-found page when there's no such exercise", async () => {
    const { root } = await render(null);

    expect(root.querySelector('h1')?.textContent).toBe('Page not found');
  });

  it('has both solutions in the page while the Solution tab is closed', async () => {
    const { root } = await render(EXERCISE);

    expect(root.querySelector('pre code')?.textContent).toBe(
      'int main() { return 0; }\n\n/* later */\n',
    );
  });

  it('lists every test as not run before a submission', async () => {
    const { root } = await render(EXERCISE);

    expect(testLabels(root)).toEqual(['—', '—']);
  });

  it("shows everyone's counts for this exercise, and asks for them", async () => {
    const { root, store } = await render(EXERCISE, {
      stats: { '1-13a': { compiled: 8, passed: 2 } },
    });

    expect(store.loadStats).toHaveBeenCalledTimes(1);
    expect(root.querySelector('app-exercise-stats')?.textContent).toContain(
      '25%',
    );
  });

  it("leaves the counts out while there aren't any", async () => {
    const { root } = await render(EXERCISE);

    expect(root.querySelector('app-exercise-stats')).toBeNull();
  });

  it('suggests signing in to someone signed out, and not to someone signed in', async () => {
    const signedOut = await render(EXERCISE);
    expect(signedOut.root.querySelector('nz-alert')?.textContent).toContain(
      'Sign in to save your submissions.',
    );

    TestBed.resetTestingModule();
    const signedIn = await render(EXERCISE, {
      user: { id: 'u1', name: 'Ada', email: 'ada@example.com' },
    });
    expect(signedIn.root.querySelector('nz-alert')).toBeNull();
  });

  describe('code', () => {
    it('submits the starter code to begin with', async () => {
      const { store, root } = await render(EXERCISE);

      button(root, 'Submit').click();

      expect(store.submit).toHaveBeenCalledWith(EXERCISE, STARTER_CODE);
    });

    it('starts from what was last typed for the exercise in this browser', async () => {
      const { store, root } = await render(EXERCISE, {
        drafts: { '1-13a': 'draft code' },
      });

      button(root, 'Submit').click();

      expect(store.submit).toHaveBeenCalledWith(EXERCISE, 'draft code');
    });

    it("switches to the next exercise's own code", async () => {
      const { fixture, store, root } = await render(EXERCISE, {
        drafts: { '1-13a': 'draft code' },
      });

      fixture.componentRef.setInput('exercise', OTHER);
      await fixture.whenStable();
      button(root, 'Submit').click();

      expect(store.submit).toHaveBeenCalledWith(OTHER, STARTER_CODE);
    });
  });

  describe('results', () => {
    const RESULT: SubmissionResult = {
      compilationError: '',
      compilerWarnings: '',
      tests: {
        aaaaaaaa: PASSED,
        bbbbbbbb: { ...PASSED, status: 'failed', actualStdout: 'x' },
      },
    };

    it("shows how each test went in the store's result for the exercise", async () => {
      const { root } = await render(EXERCISE, {
        results: { '1-13a': RESULT },
      });

      expect(testLabels(root)).toEqual(['Passed', 'Wrong Answer']);
    });

    it('shows a result as soon as the store has one', async () => {
      const { fixture, root, store } = await render(EXERCISE);

      store.results.set({ '1-13a': RESULT });
      await fixture.whenStable();

      expect(testLabels(root)).toEqual(['Passed', 'Wrong Answer']);
    });

    it("shows only this exercise's result", async () => {
      const { fixture, root } = await render(EXERCISE, {
        results: { '1-13a': RESULT },
      });

      fixture.componentRef.setInput('exercise', OTHER);
      await fixture.whenStable();

      expect(testLabels(root)).toEqual(['—', '—']);
    });

    it('disables Submit while a submission is running', async () => {
      const { fixture, root, store } = await render(EXERCISE);

      store.submitting.set(true);
      await fixture.whenStable();

      expect(button(root, 'Submit').disabled).toBe(true);
    });
  });

  it('turns Submit into a disabled "Downloading compiler" while the compiler downloads', async () => {
    const { fixture, root, runner, store } = await render(EXERCISE);
    expect(button(root, 'Submit').disabled).toBe(false);

    runner.compilerDownload.set({ percent: 42 });
    await fixture.whenStable();

    const downloading = button(root, 'Downloading compiler');
    expect(downloading.disabled).toBe(true);
    expect(downloading.classList).toContain('ant-btn-loading');
    downloading.click();
    expect(store.submit).not.toHaveBeenCalled();

    runner.compilerDownload.set(null);
    await fixture.whenStable();

    expect(button(root, 'Submit').disabled).toBe(false);
  });

  describe('formatting', () => {
    it('puts the formatted code in the editor and saves it', async () => {
      const { fixture, root, runner, store, draftStore } =
        await render(EXERCISE);
      runner.format.mockResolvedValue('formatted');

      button(root, 'Format').click();
      await fixture.whenStable();
      button(root, 'Submit').click();

      expect(runner.format).toHaveBeenCalledWith(STARTER_CODE);
      expect(draftStore.set).toHaveBeenCalledWith('1-13a', 'formatted');
      expect(store.submit).toHaveBeenCalledWith(EXERCISE, 'formatted');
    });

    it('says so and logs when formatting fails', async () => {
      const consoleError = vi
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      const { fixture, root, message, runner } = await render(EXERCISE);
      runner.format.mockRejectedValue(new Error('boom'));

      button(root, 'Format').click();
      await fixture.whenStable();

      expect(message.error).toHaveBeenCalledWith('Failed to Format Code');
      expect(consoleError).toHaveBeenCalled();
    });
  });
});
