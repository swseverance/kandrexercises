import { isPlatformBrowser } from '@angular/common';
import { DOCUMENT, inject, PLATFORM_ID, Service } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type ThemeMode = 'light' | 'dark';

/** What the inline script in index.html puts on `window.theme`. */
export type ThemeController = {
  readonly mode: ThemeMode;
  set(mode: ThemeMode): void;
  toggle(): void;
};

declare global {
  interface Window {
    theme?: ThemeController;
  }
}

/**
 * Angular-facing wrapper around the controller the inline script in
 * index.html sets up before bootstrap. The script does the work; this
 * exposes it as an observable.
 */
@Service()
export class Theme {
  // Prerendering runs against a stub window where the script never ran.
  private readonly controller = isPlatformBrowser(inject(PLATFORM_ID))
    ? (inject(DOCUMENT).defaultView?.theme ?? null)
    : null;

  private readonly mode = new BehaviorSubject<ThemeMode>(
    this.controller?.mode ?? 'light',
  );
  readonly mode$ = this.mode.asObservable();

  toggle(): void {
    if (!this.controller) return;

    this.controller.toggle();
    this.mode.next(this.controller.mode);
  }

  set(mode: ThemeMode): void {
    if (!this.controller) return;

    this.controller.set(mode);
    this.mode.next(this.controller.mode);
  }
}
