import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { RightOutline } from '@ant-design/icons-angular/icons';
import { provideNzIcons } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { of, throwError } from 'rxjs';
import { EXERCISE_METAS } from '../../../exercises/chapters';
import { ExerciseStats } from '../../../models/exercise-stats';
import { Stats } from '../../services/stats';
import { Home } from './home';

/** `stats` is what the request for the counts answers with; an Error fails it. */
async function render(stats: Record<string, ExerciseStats> | Error) {
  const message = { error: vi.fn() };

  await TestBed.configureTestingModule({
    imports: [Home],
    providers: [
      provideRouter([]),
      provideNzIcons([RightOutline]),
      { provide: NzMessageService, useValue: message },
      {
        provide: Stats,
        useValue: {
          getAll: () =>
            stats instanceof Error ? throwError(() => stats) : of(stats),
        },
      },
    ],
  }).compileComponents();

  const fixture = TestBed.createComponent(Home);
  await fixture.whenStable();
  return { root: fixture.nativeElement as HTMLElement, message };
}

/** The text of each cell in an exercise's row. */
function row(root: HTMLElement, id: string): string[] {
  const link = root.querySelector(`a[href="/exercises/${id}"]`);

  return Array.from(link?.closest('tr')?.querySelectorAll('td') ?? []).map(
    (cell) => cell.textContent?.trim() ?? '',
  );
}

describe('Home', () => {
  afterEach(() => vi.restoreAllMocks());

  it('links every exercise by name', async () => {
    const { root } = await render({});

    expect(root.querySelectorAll('table.chapter').length).toBe(8);
    expect(root.querySelectorAll('table.chapter tbody tr').length).toBe(
      EXERCISE_METAS.length,
    );
    expect(row(root, '1-13a')[0]).toBe(
      'Exercise 1-13a: Horizontal histogram of word lengths',
    );
  });

  it('shows accepted, submitted and percentage once loaded', async () => {
    const { root, message } = await render({
      '1-1': { compiled: 1234, passed: 617 },
    });

    expect(row(root, '1-1').slice(1)).toEqual(['617', '1,234', '50%']);
    // Nobody has submitted this one.
    expect(row(root, '1-2').slice(1)).toEqual(['0', '0', '–']);
    expect(message.error).not.toHaveBeenCalled();
  });

  it("shows dashes, a message and logs when the counts can't be loaded", async () => {
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    const failure = new Error('offline');

    const { root, message } = await render(failure);

    expect(row(root, '1-1').slice(1)).toEqual(['–', '–', '–']);
    expect(message.error).toHaveBeenCalledWith(
      "Couldn't load the submission counts",
    );
    expect(consoleError).toHaveBeenCalledWith(
      '[home] failed to load exercise stats',
      failure,
    );
  });

  it('sets the page title', async () => {
    await render({});

    expect(TestBed.inject(Title).getTitle()).toBe(
      'The C Programming Language exercises | K&R Exercises',
    );
  });
});
