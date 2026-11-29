import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
  GithubOutline,
  MoonOutline,
  SunOutline,
} from '@ant-design/icons-angular/icons';
import { provideNzIcons } from 'ng-zorro-antd/icon';
import { App } from './app';
import type { ThemeController, ThemeMode } from './services/theme';

async function render() {
  await TestBed.configureTestingModule({
    imports: [App],
    providers: [
      provideRouter([]),
      provideNzIcons([GithubOutline, MoonOutline, SunOutline]),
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
