import { TestBed } from '@angular/core/testing';
import { ExerciseSource } from '../../models/exercise';
import { ExerciseRunner } from './exercise-runner';

describe('ExerciseRunner', () => {
  // Placeholders, until code is formatted and run in the browser.
  it('gives code back unformatted for now', async () => {
    const runner = TestBed.inject(ExerciseRunner);

    expect(await runner.format('int  main(){}')).toBe('int  main(){}');
  });

  it('runs nothing for now', async () => {
    const runner = TestBed.inject(ExerciseRunner);

    expect(await runner.submit({} as ExerciseSource, 'code')).toBeNull();
  });
});
