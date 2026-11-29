import { isPlatformBrowser } from '@angular/common';
import {
  computed,
  DestroyRef,
  DOCUMENT,
  inject,
  PLATFORM_ID,
  Service,
  signal,
} from '@angular/core';
import { createAuthClient } from 'better-auth/client';

/**
 * A query parameter on the address Google sends a visitor back to, so the
 * page they land on can tell they've just signed in. The app takes it off
 * again as soon as it has seen it.
 */
export const SIGNED_IN_PARAM = 'signed-in';

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
};

/**
 * Who is signed in, and how to sign in and out. Talks to the Worker's
 * /api/auth routes, which are on the same origin, so the session cookie
 * needs no extra setup.
 */
@Service()
export class Auth {
  private readonly document = inject(DOCUMENT);
  // Pages are prerendered with no visitor, so there is no session to ask
  // about until the page is running in a browser.
  private readonly client = isPlatformBrowser(inject(PLATFORM_ID))
    ? createAuthClient()
    : null;

  private readonly session = signal<{ user: AuthUser | null; known: boolean }>({
    user: null,
    known: false,
  });

  /** The signed-in user. null also means "not known yet": see `known`. */
  readonly user = computed(() => this.session().user);
  /** False until the session has been fetched, so null can't yet be read as signed out. */
  readonly known = computed(() => this.session().known);

  constructor() {
    const unsubscribe = this.client?.useSession.subscribe((session) =>
      this.session.set({
        user: session.data?.user ?? null,
        known: !session.isPending,
      }),
    );

    inject(DestroyRef).onDestroy(() => unsubscribe?.());
  }

  /** Sends the visitor to Google, then back to the page they were on. */
  signIn(): void {
    const { pathname, search } = this.document.location;
    const params = new URLSearchParams(search);
    params.set(SIGNED_IN_PARAM, '1');

    void this.client?.signIn.social({
      provider: 'google',
      callbackURL: `${pathname}?${params}`,
    });
  }

  /** Ends the session; rejects if it couldn't be ended. */
  async signOut(): Promise<void> {
    const result = await this.client?.signOut();

    if (result?.error) {
      throw new Error(result.error.message ?? 'Sign out failed');
    }
  }
}
