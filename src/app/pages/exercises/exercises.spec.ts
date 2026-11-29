import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { EXERCISE_METAS } from '../../../exercises/chapters';
import { Sidebar } from '../../services/sidebar';
import { ExerciseStore, ListedStatus } from '../../store/exercise-store';
import { Exercises } from './exercises';

async function render(statuses: Record<string, ListedStatus> = {}) {
  // jsdom doesn't implement matchMedia; this is a desktop-sized screen.
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  const listed = signal(statuses);

  TestBed.configureTestingModule({
    providers: [
      // Any exercise id leads somewhere, so its link can be the current one.
      provideRouter([{ path: ':id', children: [] }]),
      {
        provide: ExerciseStore,
        useValue: {
          statusOf: (id: string): ListedStatus =>
            listed()[id] ?? 'indeterminate',
        },
      },
    ],
  });

  const fixture = TestBed.createComponent(Exercises);
  await fixture.whenStable();
  return { fixture, root: fixture.nativeElement as HTMLElement, listed };
}

/** The status tag beside an exercise in the list, if it has one. */
function tag(root: HTMLElement, id: string): string | undefined {
  return root
    .querySelector(`.sidebar a[href="/${id}"] app-status`)
    ?.textContent?.trim();
}

describe('Exercises', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('lists every exercise, by chapter', async () => {
    const { root } = await render();

    expect(root.querySelectorAll('.sidebar a').length).toBe(
      EXERCISE_METAS.length,
    );
    expect(root.querySelector('.sidebar a')?.textContent?.trim()).toBe(
      'Exercise 1-1',
    );
    expect(root.querySelector('.sidebar a')?.getAttribute('href')).toBe('/1-1');
  });

  it('marks the open exercise as the current page', async () => {
    const { fixture, root } = await render();

    await TestBed.inject(Router).navigateByUrl('/1-2');
    await fixture.whenStable();

    const current = root.querySelectorAll('[aria-current="page"]');
    expect(current).toHaveLength(1);
    expect(current[0].textContent).toContain('1-2');
  });

  it('tells the header there is a sidebar while it is shown', async () => {
    const { fixture } = await render();
    const sidebar = TestBed.inject(Sidebar);

    expect(sidebar.present()).toBe(true);
    fixture.destroy();
    expect(sidebar.present()).toBe(false);
  });

  it('hides the list when the sidebar is closed', async () => {
    const { fixture, root } = await render();

    TestBed.inject(Sidebar).toggle();
    await fixture.whenStable();

    expect(root.querySelector('.sidebar')).toBeNull();
  });

  it("tags each exercise with the store's status for it", async () => {
    const { root } = await render({
      '1-1': 'passed',
      '1-2': 'failed',
      '1-3': 'pending',
    });

    expect(tag(root, '1-1')).toBe('Passed');
    expect(tag(root, '1-2')).toBe('Failed');
    expect(tag(root, '1-3')).toBe('Pending');
    // Nothing to say about this one yet.
    expect(tag(root, '1-4')).toBeUndefined();
  });

  it('follows a status as it changes', async () => {
    const { fixture, root, listed } = await render({ '1-1': 'pending' });

    listed.set({ '1-1': 'passed' });
    await fixture.whenStable();

    expect(tag(root, '1-1')).toBe('Passed');
  });
});
