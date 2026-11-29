import { DecimalPipe } from '@angular/common';
import { afterNextRender, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCollapseModule } from 'ng-zorro-antd/collapse';
import { NzTypographyModule } from 'ng-zorro-antd/typography';
import { CHAPTERS } from '../../../exercises/chapters';
import { ExerciseNamePipe } from '../../pipes/exercise-name-pipe';
import { PassRatePipe } from '../../pipes/pass-rate-pipe';
import { Seo } from '../../services/seo';
import { ExerciseStore } from '../../store/exercise-store';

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
  // Part of the bundle, so the prerendered page links every exercise by
  // name. The counts beside them arrive later, in the browser.
  protected readonly chapters = CHAPTERS;
  protected readonly chapterTitles = CHAPTER_TITLES;
  protected readonly store = inject(ExerciseStore);

  constructor() {
    inject(Seo).setPage(
      'The C Programming Language exercises',
      // Search results cut meta descriptions off at about 160 characters.
      'Work through the exercises from Kernighan and Ritchie’s The C Programming Language (K&R) in your browser: write C, run it against tests, see a solution.',
      '/',
    );

    // Only runs in a browser. Pages are prerendered once at build time, so
    // counts baked into them would be out of date until the next deploy.
    afterNextRender(() => this.store.loadStats());
  }
}
