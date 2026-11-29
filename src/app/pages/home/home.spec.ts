import { TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { RightOutline } from '@ant-design/icons-angular/icons';
import { provideNzIcons } from 'ng-zorro-antd/icon';
import { EXERCISE_METAS } from '../../../exercises/chapters';
import { ExerciseStats } from '../../../models/exercise-stats';
import { ExerciseStore } from '../../store/exercise-store';
import { Home } from './home';

/** `stats` is what the store holds: null before the counts have loaded. */
async function render(stats: Record<string, ExerciseStats> | null) {
  const loadStats = vi.fn();

  await TestBed.configureTestingModule({
    imports: [Home],
    providers: [
      provideRouter([]),
      provideNzIcons([RightOutline]),
      {
        provide: ExerciseStore,
        useValue: {
          loadStats,
          statsOf: (id: string) =>
            stats && (stats[id] ?? { compiled: 0, passed: 0 }),
        },
      },
    ],
  }).compileComponents();

  const fixture = TestBed.createComponent(Home);
  await fixture.whenStable();
  return { root: fixture.nativeElement as HTMLElement, loadStats };
}

/** The text of each cell in an exercise's row. */
function row(root: HTMLElement, id: string): string[] {
  const link = root.querySelector(`a[href="/exercises/${id}"]`);

  return Array.from(link?.closest('tr')?.querySelectorAll('td') ?? []).map(
    (cell) => cell.textContent?.trim() ?? '',
  );
}

describe('Home', () => {
  it('links every exercise by name', async () => {
    const { root } = await render(null);

    expect(root.querySelectorAll('table.chapter').length).toBe(8);
    expect(root.querySelectorAll('table.chapter tbody tr').length).toBe(
      EXERCISE_METAS.length,
    );
    expect(row(root, '1-13a')[0]).toBe(
      'Exercise 1-13a: Horizontal histogram of word lengths',
    );
  });

  it('asks for the counts as it opens', async () => {
    const { loadStats } = await render(null);

    expect(loadStats).toHaveBeenCalledTimes(1);
  });

  it('shows dashes until the counts load', async () => {
    const { root } = await render(null);

    expect(row(root, '1-1').slice(1)).toEqual(['–', '–', '–']);
  });

  it('shows accepted, submitted and percentage once loaded', async () => {
    const { root } = await render({ '1-1': { compiled: 1234, passed: 617 } });

    expect(row(root, '1-1').slice(1)).toEqual(['617', '1,234', '50%']);
    // Nobody has submitted this one.
    expect(row(root, '1-2').slice(1)).toEqual(['0', '0', '–']);
  });

  it('describes the page within what search results show', async () => {
    await render(null);

    const description =
      TestBed.inject(Meta).getTag('name="description"')?.content ?? '';

    expect(description).not.toBe('');
    expect(description.length).toBeLessThanOrEqual(160);
  });

  it('sets the page title', async () => {
    await render(null);

    expect(TestBed.inject(Title).getTitle()).toBe(
      'The C Programming Language exercises | K&R Exercises',
    );
  });
});
