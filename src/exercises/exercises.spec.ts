import { EXERCISE_METAS } from './chapters';
import { LOADABLE_EXERCISE_IDS, loadExercise } from './load';

// That every reference solution passes its tests is checked separately, by
// scripts/test-solutions.ts: it needs the real compiler.

// Tests are declared per exercise, so every exercise is loaded up front.
const EXERCISES = await Promise.all(
  EXERCISE_METAS.map(async ({ id }) => {
    const exercise = await loadExercise(id);
    if (!exercise)
      throw new Error(`Exercise ${id} is listed but can't be loaded`);
    return exercise;
  }),
);

describe('exercise list', () => {
  it('lists exactly the exercises that can be loaded', () => {
    const listed = EXERCISE_METAS.map(({ id }) => id);

    expect(new Set(listed).size).toBe(listed.length);
    expect([...listed].sort()).toEqual([...LOADABLE_EXERCISE_IDS].sort());
  });

  it('loads nothing for an unknown id', async () => {
    expect(await loadExercise('9-99')).toBeNull();
    expect(await loadExercise('constructor')).toBeNull();
  });
});

describe('exercise test ids', () => {
  for (const exercise of EXERCISES) {
    it(`are 8 hex digits and unique within exercise ${exercise.id}`, () => {
      const ids = exercise.tests.map((test) => test.id);

      expect(exercise.tests.length).toBeGreaterThan(0);
      expect(ids.every((id) => /^[0-9a-f]{8}$/.test(id))).toBe(true);
      expect(new Set(ids).size).toBe(ids.length);
    });
  }
});

describe('exercise test files', () => {
  for (const exercise of EXERCISES) {
    it(`have plain names in exercise ${exercise.id}`, () => {
      const names = exercise.tests.flatMap((test) =>
        (test.files ?? []).map((file) => file.name),
      );

      // The grader writes them inside the test's directory.
      expect(names.every((name) => /^[\w.-]+$/.test(name))).toBe(true);
      expect(names.every((name) => name !== '.' && name !== '..')).toBe(true);
    });
  }
});

describe('exercise metadata', () => {
  for (const exercise of EXERCISES) {
    it(`is complete for exercise ${exercise.id}`, () => {
      const { chapter, number, suffix } = exercise;

      expect(exercise.id).toBe(`${chapter}-${number}${suffix ?? ''}`);
      expect(exercise.title.trim()).not.toBe('');
      expect(exercise.summary.trim()).not.toBe('');
      // Search results cut meta descriptions off at about this length.
      expect(exercise.summary.length).toBeLessThanOrEqual(160);
    });
  }
});
