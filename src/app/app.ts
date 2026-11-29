import { AsyncPipe } from '@angular/common';
import {
  afterNextRender,
  Component,
  DOCUMENT,
  effect,
  inject,
  untracked,
} from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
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
  private readonly document = inject(DOCUMENT);

  constructor() {
    const runner = inject(ExerciseRunner);

    // The compiler is a large download, so it starts as soon as the app has
    // drawn its first page, on whichever page that is, and is ready by the
    // time anyone submits. Only runs in a browser.
    afterNextRender(() => runner.preload());

    // Once it's known who the visitor is: if this page is the one Google
    // sent them back to, say they're signed in, and take the marker off
    // the address so a reload or a shared link doesn't say it again. Never
    // while prerendering, where the session is never known.
    const welcome = effect(() => {
      if (!this.auth.known()) return;

      untracked(() => this.onSessionKnown());
      welcome.destroy();
    });
  }

  private onSessionKnown(): void {
    const { pathname, search, hash } = this.document.location;
    const params = new URLSearchParams(search);

    if (!params.has(SIGNED_IN_PARAM)) return;
    // No user means they turned back at Google, or it failed.
    if (this.auth.user()) {
      this.message.success('Signed in');
    }
    // From the address bar, not the router's idea of where it is: this can
    // run before its first navigation has finished.
    params.delete(SIGNED_IN_PARAM);
    const query = params.size > 0 ? `?${params}` : '';

    void this.router.navigateByUrl(pathname + query + hash, {
      replaceUrl: true,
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
