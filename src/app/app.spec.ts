import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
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
import { App } from './app';
import { Auth, type AuthUser } from './services/auth';
import { ExerciseRunner } from './services/exercise-runner';
import type { ThemeController, ThemeMode } from './services/theme';

function fakeAuth(user: AuthUser | null) {
  return {
    user: signal(user),
    known: signal(true),
    signIn: vi.fn(),
    signOut: vi.fn(),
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
