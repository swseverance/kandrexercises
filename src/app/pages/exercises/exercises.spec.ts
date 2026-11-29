import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NzMessageService } from 'ng-zorro-antd/message';
import { of, throwError } from 'rxjs';
import { EXERCISE_METAS } from '../../../exercises/chapters';
import { TestStatus } from '../../../models/exercise-status';
import { Auth, AuthUser } from '../../services/auth';
import { Progress } from '../../services/progress';
import { Sidebar } from '../../services/sidebar';
import { Exercises } from './exercises';

/** `statuses` is what the request for progress answers with; an Error fails it. */
async function render({
  user = null,
  statuses = {},
}: {
  user?: Pick<AuthUser, 'id'> | null;
  statuses?: Record<string, TestStatus> | Error;
} = {}) {
  // jsdom doesn't implement matchMedia; this is a desktop-sized screen.
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  const auth = { user: signal(user) };
  const message = { error: vi.fn() };
  const getStatuses = vi.fn(() =>
    statuses instanceof Error ? throwError(() => statuses) : of(statuses),
  );

  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: Auth, useValue: auth },
      { provide: NzMessageService, useValue: message },
      { provide: Progress, useValue: { getStatuses } },
    ],
  });

  const fixture = TestBed.createComponent(Exercises);
  await fixture.whenStable();
  return { fixture, auth, message, getStatuses };
}

/** The status tag beside an exercise in the list, if it has one. */
function tag(root: HTMLElement, id: string): string | undefined {
  return root
    .querySelector(`.sidebar a[href="/${id}"] app-status`)
    ?.textContent?.trim();
}

describe('Exercises', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('lists every exercise, by chapter', async () => {
    const root = (await render()).fixture.nativeElement as HTMLElement;

    expect(root.querySelectorAll('.sidebar a').length).toBe(
      EXERCISE_METAS.length,
    );
    expect(root.querySelector('.sidebar a')?.textContent?.trim()).toBe(
      'Exercise 1-1',
    );
    expect(root.querySelector('.sidebar a')?.getAttribute('href')).toBe('/1-1');
  });

  it('tells the header there is a sidebar while it is shown', async () => {
    const { fixture } = await render();
    const sidebar = TestBed.inject(Sidebar);

    expect(sidebar.present()).toBe(true);
    fixture.destroy();
    expect(sidebar.present()).toBe(false);
  });

  it('hides the list when the sidebar is closed', async () => {
    const { fixture } = await render();

    TestBed.inject(Sidebar).toggle();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.sidebar')).toBeNull();
  });

  it("doesn't ask for progress while signed out", async () => {
    const { fixture, getStatuses } = await render();

    expect(getStatuses).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('app-status')).toBeNull();
  });

  it('tags the exercises a signed-in user has a status for', async () => {
    const { fixture } = await render({
      user: { id: 'u1' },
      statuses: { '1-1': 'passed', '1-2': 'failed' },
    });
    const root = fixture.nativeElement as HTMLElement;

    expect(tag(root, '1-1')).toBe('Passed');
    expect(tag(root, '1-2')).toBe('Failed');
    expect(tag(root, '1-3')).toBeUndefined();
  });

  it('loads progress on sign-in and clears it on sign-out', async () => {
    const { fixture, auth, getStatuses } = await render({
      statuses: { '1-1': 'passed' },
    });
    const root = fixture.nativeElement as HTMLElement;

    auth.user.set({ id: 'u1' });
    await fixture.whenStable();
    expect(getStatuses).toHaveBeenCalledTimes(1);
    expect(tag(root, '1-1')).toBe('Passed');

    auth.user.set(null);
    await fixture.whenStable();
    expect(tag(root, '1-1')).toBeUndefined();
  });

  it("shows a message and logs when progress can't be loaded", async () => {
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    const failure = new Error('offline');

    const { fixture, message } = await render({
      user: { id: 'u1' },
      statuses: failure,
    });

    expect(message.error).toHaveBeenCalledWith("Couldn't load your progress");
    expect(consoleError).toHaveBeenCalledWith(
      '[exercises] failed to load progress',
      failure,
    );
    expect(fixture.nativeElement.querySelector('app-status')).toBeNull();
  });
});
