import { TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { ExerciseSource } from '../../../models/exercise';
import { ExerciseDetail } from './exercise-detail';

const EXERCISE: ExerciseSource = {
  id: '1-13a',
  chapter: 1,
  number: 13,
  suffix: 'a',
  title: 'Horizontal histogram',
  summary: 'Print a histogram.',
  description: '<p>Write a program to print a <em>histogram</em>.</p>',
  solution: '',
  tests: [],
};

async function render(exercise: ExerciseSource | null) {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });

  const fixture = TestBed.createComponent(ExerciseDetail);
  fixture.componentRef.setInput('exercise', exercise);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('ExerciseDetail', () => {
  it("shows the exercise's name, title and description", async () => {
    const root = await render(EXERCISE);

    // nz-typography adds its own (empty) nodes after the text.
    expect(root.querySelector('h1')?.textContent?.trim()).toBe(
      'Exercise 1-13a: Horizontal histogram',
    );
    expect(root.querySelector('.description em')?.textContent).toBe(
      'histogram',
    );
  });

  it('titles and describes the page for search engines', async () => {
    await render(EXERCISE);

    expect(TestBed.inject(Title).getTitle()).toBe(
      'The C Programming Language, Exercise 1-13a: Horizontal histogram | K&R Exercises',
    );
    expect(TestBed.inject(Meta).getTag('name="description"')?.content).toBe(
      'Print a histogram.',
    );
  });

  it("shows the not-found page when there's no such exercise", async () => {
    const root = await render(null);

    expect(root.querySelector('h1')?.textContent).toBe('Page not found');
    expect(TestBed.inject(Meta).getTag('name="robots"')?.content).toBe(
      'noindex',
    );
  });
});
