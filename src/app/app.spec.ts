import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import {
  GithubOutline,
  LoginOutline,
  LogoutOutline,
  MenuFoldOutline,
  MenuUnfoldOutline,
  MoonOutline,
  SunOutline,
} from '@ant-design/icons-angular/icons';
import { provideNzIcons } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { App } from './app';
import { Auth, type AuthUser } from './services/auth';
import { ExerciseRunner } from './services/exercise-runner';
import type { ThemeController, ThemeMode } from './services/theme';

function fakeAuth(user: AuthUser | null) {
  return {
    user: signal(user),
    known: signal(true),
    signIn: vi.fn(),
    signOut: vi.fn(async () => undefined),
  };
}

const runner = { preload: vi.fn() };

async function render(auth = fakeAuth(null)) {
  await TestBed.configureTestingModule({
    imports: [App],
    providers: [
      provideRouter([]),
      provideNzIcons([
        GithubOutline,
        LoginOutline,
        LogoutOutline,
        MenuFoldOutline,
        MenuUnfoldOutline,
        MoonOutline,
        SunOutline,
      ]),
      { provide: Auth, useValue: auth },
      { provide: ExerciseRunner, useValue: runner },
    ],
  }).compileComponents();

  const fixture = TestBed.createComponent(App);
  await fixture.whenStable();
  return fixture;
}

describe('App', () => {
  afterEach(() => {
    delete window.theme;
  });

  it('starts fetching the compiler once it has rendered', async () => {
    runner.preload.mockClear();

    await render();

    expect(runner.preload).toHaveBeenCalledTimes(1);
  });

  it('renders the title', async () => {
    const root = (await render()).nativeElement as HTMLElement;

    expect(root.querySelector('strong')?.textContent).toContain(
      'K&R Exercises',
    );
  });

  it('links to the GitHub repository', async () => {
    const root = (await render()).nativeElement as HTMLElement;

    expect(
      root
        .querySelector('[aria-label="GitHub repository"]')
        ?.getAttribute('href'),
    ).toBe('https://github.com/swseverance/kandrexercises');
  });

  it('offers sign in when signed out', async () => {
    const auth = fakeAuth(null);
    const root = (await render(auth)).nativeElement as HTMLElement;

    expect(root.querySelector('[aria-label="Sign out"]')).toBeNull();
    root.querySelector<HTMLButtonElement>('[aria-label="Sign in"]')?.click();

    expect(auth.signIn).toHaveBeenCalled();
  });

  it('offers sign out when signed in', async () => {
    const auth = fakeAuth({ id: 'u1', name: 'Ada', email: 'ada@example.com' });
    const root = (await render(auth)).nativeElement as HTMLElement;

    expect(root.querySelector('[aria-label="Sign in"]')).toBeNull();
    root.querySelector<HTMLButtonElement>('[aria-label="Sign out"]')?.click();

    expect(auth.signOut).toHaveBeenCalled();
  });

  describe('coming back from signing in', () => {
    afterEach(() => {
      history.replaceState(null, '', '/');
      vi.restoreAllMocks();
    });

    async function arrive(url: string, user: AuthUser | null) {
      history.replaceState(null, '', url);
      // On the class: the message is sent while the app is being made.
      const success = vi.spyOn(NzMessageService.prototype, 'success');
      const fixture = await render(fakeAuth(user));
      await fixture.whenStable();

      return { success, router: TestBed.inject(Router) };
    }

    const ADA = { id: 'u1', name: 'Ada', email: 'ada@example.com' };

    it('says so, and takes the marker off the address', async () => {
      const { success, router } = await arrive('/?page=2&signed-in=1', ADA);

      expect(success).toHaveBeenCalledWith('Signed in');
      expect(router.url).toBe('/?page=2');
    });

    it('says nothing if they turned back, but still tidies the address', async () => {
      const { success, router } = await arrive('/?signed-in=1', null);

      expect(success).not.toHaveBeenCalled();
      expect(router.url).toBe('/');
    });

    it('says nothing on an ordinary visit', async () => {
      const { success } = await arrive('/', ADA);

      expect(success).not.toHaveBeenCalled();
    });
  });

  it('says so once signed out, or that it failed', async () => {
    const auth = fakeAuth({ id: 'u1', name: 'Ada', email: 'ada@example.com' });
    const fixture = await render(auth);
    const root = fixture.nativeElement as HTMLElement;
    const message = TestBed.inject(NzMessageService);
    const success = vi.spyOn(message, 'success');
    const error = vi.spyOn(message, 'error');
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    const signOut = () =>
      root.querySelector<HTMLButtonElement>('[aria-label="Sign out"]')?.click();

    signOut();
    await fixture.whenStable();
    expect(success).toHaveBeenCalledWith('Signed out');

    auth.signOut.mockRejectedValueOnce(new Error('offline'));
    signOut();
    await fixture.whenStable();
    expect(error).toHaveBeenCalledWith('Failed to Sign Out');
    expect(logged).toHaveBeenCalled();
    logged.mockRestore();
  });

  it('toggles the theme', async () => {
    // Stands in for the controller index.html puts on `window.theme`.
    const controller = {
      mode: 'light' as ThemeMode,
      set: vi.fn(),
      toggle: vi.fn(() => (controller.mode = 'dark')),
    };
    window.theme = controller as ThemeController;
    const fixture = await render();
    const root = fixture.nativeElement as HTMLElement;
    const button = root.querySelector<HTMLButtonElement>(
      '[aria-label="Toggle light and dark theme"]',
    );
    expect(button?.querySelector('.anticon-moon')).not.toBeNull();

    button?.click();
    await fixture.whenStable();

    expect(controller.toggle).toHaveBeenCalled();
    expect(button?.querySelector('.anticon-sun')).not.toBeNull();
  });
});
