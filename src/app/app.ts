import { AsyncPipe } from '@angular/common';
import {
  afterNextRender,
  Component,
  effect,
  inject,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  ActivatedRoute,
  Router,
  RouterLink,
  RouterOutlet,
} from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzLayoutModule } from 'ng-zorro-antd/layout';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { ScrollTopOnNavigation } from './directives/scroll-top-on-navigation';
import { Auth, SIGNED_IN_PARAM } from './services/auth';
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
  private readonly message = inject(NzMessageService);
  private readonly router = inject(Router);
  private readonly queryParams = toSignal(
    inject(ActivatedRoute).queryParamMap,
    {
      requireSync: true,
    },
  );

  constructor() {
    const runner = inject(ExerciseRunner);

    // The compiler is a large download, so it starts as soon as the app has
    // drawn its first page, on whichever page that is, and is ready by the
    // time anyone submits. Only runs in a browser.
    afterNextRender(() => runner.preload());

    // Once it's known who the visitor is, and the router has the address:
    // if this page is the one Google sent them back to, say they're signed
    // in, and take the marker off the address so a reload or a shared link
    // doesn't say it again. Taking it off runs this once more, to no
    // effect. Never while prerendering, where the session is never known.
    effect(() => {
      if (!this.auth.known() || !this.queryParams().has(SIGNED_IN_PARAM)) {
        return;
      }

      // No user means they turned back at Google, or it failed.
      if (untracked(this.auth.user)) {
        this.message.success('Signed in');
      }
      void this.router.navigate([], {
        queryParams: { [SIGNED_IN_PARAM]: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
    });
  }

  protected async onSignOut(): Promise<void> {
    try {
      await this.auth.signOut();
      this.message.success('Signed out');
    } catch (err) {
      console.error('[auth] sign out failed', err);
      this.message.error('Failed to Sign Out');
    }
  }
}
