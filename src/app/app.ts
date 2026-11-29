import { AsyncPipe } from '@angular/common';
import { afterNextRender, Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzLayoutModule } from 'ng-zorro-antd/layout';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { ScrollTopOnNavigation } from './directives/scroll-top-on-navigation';
import { Auth } from './services/auth';
import { ExerciseRunner } from './services/exercise-runner';
import { Sidebar } from './services/sidebar';
import { Theme } from './services/theme';

@Component({
  selector: 'app-root',
  imports: [
    AsyncPipe,
    NzLayoutModule,
    NzButtonModule,
    NzIconModule,
    NzTooltipModule,
    RouterLink,
    RouterOutlet,
    ScrollTopOnNavigation,
  ],
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly auth = inject(Auth);
  protected readonly theme = inject(Theme);
  protected readonly sidebar = inject(Sidebar);

  constructor() {
    const runner = inject(ExerciseRunner);

    // The compiler is a large download, so it starts as soon as the app has
    // drawn its first page, on whichever page that is, and is ready by the
    // time anyone submits. Only runs in a browser.
    afterNextRender(() => runner.preload());
  }
}
