import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzBadgeModule } from 'ng-zorro-antd/badge';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import { DEFAULT_PROGRAM, ExerciseSource } from '../../../models/exercise';
import { ExerciseStats as Stats } from '../../../models/exercise-stats';
import { ExerciseSubmission } from '../../../models/exercise-submission';
import { ExerciseTestCase } from '../../../models/exercise-test-case';
import { CodeEditor } from '../../components/code-editor/code-editor';
import { ExerciseDescription } from '../../components/exercise-description/exercise-description';
import { ExerciseStats } from '../../components/exercise-stats/exercise-stats';
import { Panel } from '../../components/panel/panel';
import { Submissions } from '../../components/submissions/submissions';
import { TestCases } from '../../components/test-cases/test-cases';
import { VisibleText } from '../../components/visible-text/visible-text';
import { ScrollTopOnNavigation } from '../../directives/scroll-top-on-navigation';
import { exerciseName } from '../../pipes/exercise-name-pipe';
import { Auth } from '../../services/auth';
import { DraftStore } from '../../services/draft-store';
import { ExerciseRunner } from '../../services/exercise-runner';
import { Seo } from '../../services/seo';
import { Theme } from '../../services/theme';
import { ExerciseStore } from '../../store/exercise-store';
import { NotFound } from '../not-found/not-found';

/** What the editor holds for an exercise nobody has written code for. */
export const STARTER_CODE = `#include <stdio.h>\n\nint main() {\n  return 0;\n}\n`;

@Component({
  selector: 'app-exercise-detail',
  imports: [
    NzAlertModule,
    NzButtonModule,
    NzTabsModule,
    NzBadgeModule,
    CodeEditor,
    TestCases,
    VisibleText,
    Panel,
    ExerciseDescription,
    ExerciseStats,
    Submissions,
    NotFound,
    ScrollTopOnNavigation,
  ],
  templateUrl: './exercise-detail.html',
  styleUrl: './exercise-detail.scss',
})
export class ExerciseDetail {
  /** From exerciseResolver; null when there's no exercise with the URL's id. */
  readonly exercise = input.required<ExerciseSource | null>();

  private readonly editor = viewChild(CodeEditor);

  protected readonly runner = inject(ExerciseRunner);
  private readonly drafts = inject(DraftStore);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly router = inject(Router);
  private readonly store = inject(ExerciseStore);

  protected readonly auth = inject(Auth);
  protected readonly theme = toSignal(inject(Theme).mode$, {
    requireSync: true,
  });

  // The resolver holds each navigation until its exercise has loaded, so a
  // navigation in progress means the next exercise is loading. The router
  // also clears this when a navigation is cancelled or skipped.
  protected readonly exerciseLoading = computed(
    () => this.router.currentNavigation() !== null,
  );

  // The prerendered page has no sign-in alert: nobody is signed in or out at
  // build time. Rendering it before this page has hydrated breaks hydration.
  protected readonly hydrated = signal(false);

  private readonly exerciseId = computed(() => this.exercise()?.id ?? '');

  /** The Solution tab's position among the tabs. */
  protected readonly SOLUTION_TAB = 2;

  // Each exercise opens on the Code tab.
  protected readonly selectedTabIndex = linkedSignal({
    source: this.exerciseId,
    computation: () => 0,
  });

  /** The code the signed-in user last submitted here, once it has loaded. */
  private readonly savedCode = computed(() =>
    this.store.savedCodeOf(this.exerciseId()),
  );

  /**
   * The editor's code. Each exercise starts from what was last typed for
   * it in this browser, which DraftStore has saved on every edit; failing
   * that, from the code last submitted; failing that, the starter code.
   *
   * A draft older than the latest submission is out of date (say the user
   * has since submitted from another device), so the submission wins.
   */
  protected readonly code = linkedSignal({
    source: () => ({ id: this.exerciseId(), saved: this.savedCode() }),
    computation: ({ id, saved }) => {
      const draft = this.drafts.get(id);

      if (draft && !(saved?.submittedAt && saved.submittedAt > draft.savedAt)) {
        return draft.code;
      }

      return saved?.code ?? draft?.code ?? STARTER_CODE;
    },
  });

  /**
   * How the latest submission to the exercise went: one made this visit, or
   * the one the server has saved for a signed-in user.
   */
  private readonly result = computed(() =>
    this.store.resultOf(this.exerciseId()),
  );

  /** The compiler's errors from the last submission; empty when it compiled. */
  protected readonly compilationError = computed(
    () => this.result()?.compilationError ?? '',
  );

  /** Errors when it didn't compile, otherwise any warnings. */
  protected readonly compilerOutput = computed(
    () => this.compilationError() || (this.result()?.compilerWarnings ?? ''),
  );

  /** The exercise's tests, each with how the last submission did on it. */
  protected readonly tests = computed((): ExerciseTestCase[] => {
    const results = this.result()?.tests ?? {};

    return (this.exercise()?.tests ?? []).map((test) => {
      const result = Object.hasOwn(results, test.id) ? results[test.id] : null;

      return {
        id: test.id,
        program: test.program ?? DEFAULT_PROGRAM,
        args: test.args ?? [],
        files: test.files ?? [],
        stdin: test.stdin ?? '',
        expectedStdout: test.expectedStdout,
        actualStdout: result?.actualStdout ?? '',
        actualStderr: result?.actualStderr ?? '',
        stopReason: result?.stopReason ?? null,
        exitCode: result?.exitCode ?? null,
        status: result?.status ?? 'indeterminate',
      };
    });
  });

  // The page shows one block of code: the later solution under the first.
  protected readonly solution = computed(() => {
    const exercise = this.exercise();

    if (!exercise) return '';

    return exercise.laterSolution
      ? `${exercise.solution}\n${exercise.laterSolution}`
      : exercise.solution;
  });

  /** The signed-in user's recent submissions here, newest first. */
  protected readonly submissions = computed(() =>
    this.store.submissionsOf(this.exerciseId()),
  );

  /** Everyone's counts for this exercise; null until loaded, and if they can't be. */
  protected readonly stats = computed((): Stats | null =>
    this.store.statsOf(this.exerciseId()),
  );

  protected readonly submitting = this.store.submitting;
  /** The editor is read-only meanwhile, so the result can't overwrite typing. */
  protected readonly formatting = signal(false);

  constructor() {
    const seo = inject(Seo);

    // Only runs in a browser. Pages are prerendered once at build time, so
    // counts baked into them would be out of date until the next deploy.
    afterNextRender(() => {
      this.hydrated.set(true);
      this.store.loadStats();
    });

    // Keeps the store loading what's saved for whichever exercise is open.
    effect(() => this.store.open(this.exercise()?.id ?? null));
    inject(DestroyRef).onDestroy(() => this.store.open(null));

    // An effect: the component is reused when moving between exercises.
    effect(() => {
      const exercise = this.exercise();

      if (exercise) {
        seo.setPage(
          // The book's name first: it's what people search for, and search
          // results cut a long title off at the end.
          `The C Programming Language, ${this.exerciseHeading(exercise)}`,
          exercise.summary,
          `/exercises/${exercise.id}`,
        );
      }
    });
  }

  protected exerciseHeading(
    exercise: Pick<ExerciseSource, 'chapter' | 'number' | 'suffix' | 'title'>,
  ): string {
    return `${exerciseName(exercise)}: ${exercise.title}`;
  }

  /** Every edit is saved, so a closed tab loses nothing. */
  protected onCodeChange(code: string): void {
    this.setCode(code);
  }

  protected async onFormat(): Promise<void> {
    // A second click while one is in flight does nothing, nor does a click
    // while the tests run: the code they're running on mustn't change.
    if (this.formatting() || this.submitting()) return;

    const id = this.exerciseId();
    this.formatting.set(true);

    try {
      const formatted = await this.runner.format(this.currentCode());

      // Not if the user has moved to another exercise meanwhile.
      if (id === this.exerciseId()) {
        this.setCode(formatted);
      }
    } catch (err) {
      console.error('[exercise] format failed', err);
      this.message.error('Failed to Format Code');
    } finally {
      this.formatting.set(false);
    }
  }

  protected onSubmit(): void {
    const exercise = this.exercise();

    if (exercise) {
      void this.store.submit(exercise, this.currentCode());
    }
  }

  /** Asks first: restoring replaces the code in the editor. */
  protected onApplySubmission(submission: ExerciseSubmission): void {
    this.modal.confirm({
      nzTitle: 'Restore this submission?',
      nzContent: 'Its code will replace the code in your editor.',
      nzOkText: 'Restore',
      nzCancelText: 'Cancel',
      nzOnOk: () => this.setCode(submission.code),
    });
  }

  /** The editor's text, which is ahead of `code` only mid-keystroke. */
  private currentCode(): string {
    return this.editor()?.getCode() ?? this.code();
  }

  private setCode(code: string): void {
    this.code.set(code);
    this.drafts.set(this.exerciseId(), code);
  }
}
