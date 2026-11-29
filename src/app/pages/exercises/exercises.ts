import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  Component,
  DestroyRef,
  inject,
  PLATFORM_ID,
} from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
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
    RouterLinkActive,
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
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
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

  /**
   * Scrolls the list to the open exercise's link, when it has just become
   * that: on arriving at an address that leads straight to an exercise far
   * down the list, on opening the list, and when the exercise changes some
   * other way than by a click here. One already in view is left where it is.
   */
  protected keepInView(link: HTMLElement): void {
    // Nothing is laid out while prerendering, so nothing can be measured.
    if (!this.isBrowser) return;

    const list = link.closest('.sidebar');
    if (!list) return;

    const { top, bottom } = link.getBoundingClientRect();
    const visible = list.getBoundingClientRect();
    if (top < visible.top || bottom > visible.bottom) {
      link.scrollIntoView({ block: 'center' });
    }
  }
}
