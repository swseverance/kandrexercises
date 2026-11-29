import { DecimalPipe } from '@angular/common';
import {
  afterNextRender,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCollapseModule } from 'ng-zorro-antd/collapse';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzTypographyModule } from 'ng-zorro-antd/typography';
import { CHAPTERS } from '../../../exercises/chapters';
import { ExerciseStats } from '../../../models/exercise-stats';
import { ExerciseNamePipe } from '../../pipes/exercise-name-pipe';
import { PassRatePipe } from '../../pipes/pass-rate-pipe';
import { Seo } from '../../services/seo';
import { Stats } from '../../services/stats';

/** The book's chapter titles, by chapter number. */
const CHAPTER_TITLES: Record<number, string> = {
  1: 'A Tutorial Introduction',
  2: 'Types, Operators, and Expressions',
  3: 'Control Flow',
  4: 'Functions and Program Structure',
  5: 'Pointers and Arrays',
  6: 'Structures',
  7: 'Input and Output',
  8: 'The UNIX System Interface',
};

@Component({
  selector: 'app-home',
  imports: [
    DecimalPipe,
    ExerciseNamePipe,
    PassRatePipe,
    RouterLink,
    NzButtonModule,
    NzCollapseModule,
    NzTypographyModule,
  ],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  private readonly statsService = inject(Stats);
  private readonly message = inject(NzMessageService);
  private readonly destroyRef = inject(DestroyRef);

  // Part of the bundle, so the prerendered page links every exercise by
  // name. The counts beside them arrive later, in the browser.
  protected readonly chapters = CHAPTERS;
  protected readonly chapterTitles = CHAPTER_TITLES;
  /** Everyone's counts by exercise id; null until loaded, and if they can't be. */
  private readonly stats = signal<Record<string, ExerciseStats> | null>(null);

  constructor() {
    inject(Seo).setPage(
      'The C Programming Language exercises',
      'Work through the exercises from Kernighan and Ritchie’s The C Programming Language (K&R) in your browser. Write C, run it against tests, and compare with a reference solution.',
      '/',
    );

    // Only runs in a browser. Pages are prerendered once at build time, so
    // counts baked into them would be out of date until the next deploy.
    afterNextRender(() => this.loadStats());
  }

  /** An exercise's counts; one nobody has submitted counts as zero. */
  protected statsFor(exerciseId: string): ExerciseStats | null {
    const stats = this.stats();

    return stats && (stats[exerciseId] ?? { compiled: 0, passed: 0 });
  }

  private loadStats(): void {
    this.statsService
      .getAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (stats) => this.stats.set(stats),
        // The counts are an extra: the tables show dashes without them.
        error: (err) => {
          console.error('[home] failed to load exercise stats', err);
          this.message.error("Couldn't load the submission counts");
        },
      });
  }
}
