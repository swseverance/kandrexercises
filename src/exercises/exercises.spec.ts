import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DEFAULT_PROGRAM } from '../models/exercise';
import { EXERCISE_METAS } from './chapters';
import { LOADABLE_EXERCISE_IDS, loadExercise } from './load';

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

// What only a Mac's compiler needs, so the solutions build here as they do
// for the grader on Linux.
const MACOS_FLAGS =
  process.platform === 'darwin'
    ? [
        // The grader compiles with -std=c17, where glibc's headers leave
        // out POSIX extras like getline that the book defines itself.
        // macOS headers ignore -std for this, so ask them for plain ANSI C.
        '-D_ANSI_SOURCE',
        // macOS marks sprintf deprecated, in favour of snprintf. The book
        // uses it, glibc doesn't warn, and a warning fails a solution.
        '-Wno-deprecated-declarations',
      ]
    : [];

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

// Every solution an exercise has must pass that exercise's tests.
const SOLUTIONS = EXERCISES.flatMap((exercise) => [
  { exercise, name: `Exercise ${exercise.id}`, source: exercise.solution },
  ...(exercise.laterSolution
    ? [
        {
          exercise,
          name: `Exercise ${exercise.id}, later solution`,
          source: exercise.laterSolution,
        },
      ]
    : []),
]);

describe('exercise solutions', () => {
  for (const { exercise, name, source } of SOLUTIONS) {
    describe(name, () => {
      let binPath: string;
      let dir: string;

      beforeAll(() => {
        dir = mkdtempSync(join(tmpdir(), 'kandrexercises-'));
        writeFileSync(join(dir, 'main.c'), source);
        binPath = join(dir, 'main');

        const compile = spawnSync(
          'gcc',
          [
            '-Wall',
            '-std=c17',
            '-fsanitize=address', // as the grader does
            ...MACOS_FLAGS,
            '-o',
            binPath,
            join(dir, 'main.c'),
            '-lm', // as the grader does
          ],
          { encoding: 'utf8' },
        );

        // Warnings fail too: a reference solution should compile cleanly.
        expect(compile.stderr).toBe('');
        expect(compile.status).toBe(0);
      });

      afterAll(() => {
        rmSync(dir, { recursive: true, force: true });
      });

      exercise.tests.forEach((test) => {
        it(`passes test case ${test.id}`, () => {
          // Like the grader: its own directory holding its files, and its
          // program name as argv[0].
          const cwd = join(dir, `${test.id}.d`);
          mkdirSync(cwd);
          for (const file of test.files ?? []) {
            writeFileSync(join(cwd, file.name), file.content);
          }

          const result = spawnSync(binPath, test.args ?? [], {
            argv0: test.program ?? DEFAULT_PROGRAM,
            cwd,
            input: test.stdin ?? '',
            encoding: 'utf8',
            timeout: 5000,
            // As the grader does.
            env: {
              ...process.env,
              ASAN_OPTIONS: 'detect_leaks=0:allocator_may_return_null=1',
            },
          });

          expect(result.stdout).toBe(test.expectedStdout);
          // As the grader requires; a memory error the sanitizer finds
          // ends the run with another status.
          expect(result.status).toBe(0);
        });
      });
    });
  }
});
