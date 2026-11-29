import { computeExerciseStatus } from './status';

describe('computeExerciseStatus', () => {
  it('is passed when every test passed', () => {
    expect(
      computeExerciseStatus(['a', 'b'], { a: 'passed', b: 'passed' }),
    ).toBe('passed');
  });

  it('is failed when any test failed', () => {
    expect(
      computeExerciseStatus(['a', 'b'], { a: 'passed', b: 'failed' }),
    ).toBe('failed');
  });

  it('is indeterminate with no results', () => {
    expect(computeExerciseStatus(['a', 'b'], {})).toBe('indeterminate');
  });

  it('is indeterminate when a test was added since the code last ran', () => {
    expect(
      computeExerciseStatus(['a', 'b', 'new'], { a: 'passed', b: 'passed' }),
    ).toBe('indeterminate');
  });

  it('is indeterminate rather than failed while a test has no result', () => {
    expect(computeExerciseStatus(['a', 'b'], { a: 'failed' })).toBe(
      'indeterminate',
    );
  });

  it('ignores results for tests the exercise no longer has', () => {
    expect(
      computeExerciseStatus(['a'], { a: 'passed', removed: 'failed' }),
    ).toBe('passed');
  });

  it("doesn't mistake an inherited property for a result", () => {
    expect(computeExerciseStatus(['constructor'], {})).toBe('indeterminate');
  });
});
