import {
  afterNextRender,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { RouterLink, RouterOutlet } from '@angular/router';
import { NzMenuModule } from 'ng-zorro-antd/menu';
import { NzMessageService } from 'ng-zorro-antd/message';
import { catchError, distinctUntilChanged, map, of, switchMap } from 'rxjs';
import { CHAPTERS } from '../../../exercises/chapters';
import { TestStatus } from '../../../models/exercise-status';
import { Status, StatusColor } from '../../components/status/status';
import { ScrollTopOnNavigation } from '../../directives/scroll-top-on-navigation';
import { ExerciseNamePipe } from '../../pipes/exercise-name-pipe';
import { Auth } from '../../services/auth';
import { Progress } from '../../services/progress';
import { Sidebar } from '../../services/sidebar';

/** The exercise list beside whichever exercise is open. */
@Component({
  selector: 'app-exercises',
  imports: [
    RouterLink,
    RouterOutlet,
    NzMenuModule,
    ExerciseNamePipe,
    Status,
    ScrollTopOnNavigation,
  ],
  styleUrl: './exercises.scss',
  templateUrl: './exercises.html',
  host: {
    '[class.sidebar-open]': 'open() === true',
    '[class.sidebar-unset]': 'open() === null',
  },
})
export class Exercises {
  private readonly progress = inject(Progress);
  private readonly message = inject(NzMessageService);

  protected readonly sidebar = inject(Sidebar);
  protected readonly open = this.sidebar.open.asReadonly();
  // Ids and titles only, so the list doesn't pull in the exercises.
  protected readonly chapters = CHAPTERS;
  /**
   * The signed-in user's status by exercise id. Empty when signed out, and
   * an exercise with no determinate status isn't in it.
   */
  protected readonly statuses = signal<Record<string, TestStatus>>({});

  protected readonly statusLabels: Record<TestStatus, string> = {
    passed: 'Passed',
    failed: 'Failed',
  };

  protected readonly statusColors: Record<TestStatus, StatusColor> = {
    passed: 'success',
    failed: 'error',
  };

  constructor() {
    this.sidebar.present.set(true);
    inject(DestroyRef).onDestroy(() => this.sidebar.present.set(false));
    afterNextRender(() => this.sidebar.resolveDefault());

    const userId$ = toObservable(inject(Auth).user).pipe(
      map((user) => user?.id ?? null),
      distinctUntilChanged(),
    );

    // Loaded whenever who is signed in changes, and cleared on sign-out.
    // There's never a user while prerendering, so no request is made then.
    userId$
      .pipe(
        switchMap((userId) =>
          this.loadStatuses(userId).pipe(
            // Progress is an extra: the list works without it.
            catchError((err) => {
              console.error('[exercises] failed to load progress', err);
              this.message.error("Couldn't load your progress");
              return of({});
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((statuses) => this.statuses.set(statuses));
  }

  private loadStatuses(userId: string | null) {
    return userId ? this.progress.getStatuses() : of({});
  }
}
