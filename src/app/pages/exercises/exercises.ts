import { afterNextRender, Component, DestroyRef, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { NzMenuModule } from 'ng-zorro-antd/menu';
import { CHAPTERS } from '../../../exercises/chapters';
import { Status, StatusColor } from '../../components/status/status';
import { ScrollTopOnNavigation } from '../../directives/scroll-top-on-navigation';
import { ExerciseNamePipe } from '../../pipes/exercise-name-pipe';
import { Sidebar } from '../../services/sidebar';
import { ExerciseStore, ListedStatus } from '../../store/exercise-store';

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
  protected readonly store = inject(ExerciseStore);
  protected readonly sidebar = inject(Sidebar);
  protected readonly open = this.sidebar.open.asReadonly();
  // Ids and titles only, so the list doesn't pull in the exercises.
  protected readonly chapters = CHAPTERS;

  /** No tag for an exercise with nothing to say yet. */
  protected readonly statusTags: Partial<
    Record<ListedStatus, { label: string; color: StatusColor }>
  > = {
    passed: { label: 'Passed', color: 'success' },
    failed: { label: 'Failed', color: 'error' },
    pending: { label: 'Pending', color: 'processing' },
  };

  constructor() {
    this.sidebar.present.set(true);
    inject(DestroyRef).onDestroy(() => this.sidebar.present.set(false));
    afterNextRender(() => this.sidebar.resolveDefault());
  }
}
