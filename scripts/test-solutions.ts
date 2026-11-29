/**
 * Checks that every exercise's reference solutions pass that exercise's
 * tests, compiled and run the way the site does it: by clang built for
 * WebAssembly, under Wasmer. `npm run test:exercises`, or with exercise
 * ids to check only those: `npm run test:exercises -- 1-9 2-1`.
 *
 * The first run downloads the compiler (about 110 MB) into
 * node_modules/.cache/wasmer.
 */
import { Wasmer } from '@wasmer/sdk/node';
import { EXERCISE_METAS } from '../src/exercises/chapters';
import { loadExercise } from '../src/exercises/load';
import {
  commandName,
  COMPILE_TIMEOUT_MS,
  compileArgs,
  COMPILER_PACKAGE,
  OUTPUT_LIMIT_BYTES,
  RUN_TIMEOUT_MS,
  STARTUP_FILE,
  STARTUP_SOURCE,
  WORKSPACE,
} from '../src/exercises/toolchain';
import { ExerciseSource } from '../src/models/exercise';

/**
 * Exercises whose reference solution doesn't pass on this compiler yet, and
 * why. They are still run: one that starts passing fails the suite, so its
 * entry gets removed.
 */
const KNOWN_BROKEN: Record<string, string> = {
  '5-7': 'passes, but its own qsort draws a linker warning',
  '6-2': "declares its own strdup, which conflicts with the C library's",
  '6-3': "declares its own strdup, which conflicts with the C library's",
  '6-4': "declares its own strdup, which conflicts with the C library's",
  '6-5': "declares its own strdup, which conflicts with the C library's",
  '6-6': "declares its own strdup, which conflicts with the C library's",
  '8-4': 'one fseek test gives a different answer',
  '8-6': "defines its own calloc, which the linker won't allow",
  '8-7': 'uses sbrk, which aborts',
  '8-8': 'uses sbrk, which aborts',
};

type Outcome = { name: string; exerciseId: string; problems: string[] };

const decoder = new TextDecoder();
const only = new Set(process.argv.slice(2));

const wasmer = new Wasmer({
  cache: { directory: 'node_modules/.cache/wasmer' },
});
const sandbox = await wasmer.sandboxes.create({
  packages: [COMPILER_PACKAGE],
});
await sandbox.fs.writeText(STARTUP_FILE, STARTUP_SOURCE);

/** Compiles one solution and runs it against the exercise's tests. */
async function check(
  exercise: ExerciseSource,
  kind: 'main' | 'later',
  source: string,
): Promise<string[]> {
  const dir = `${WORKSPACE}/${exercise.id}-${kind}`;

  await sandbox.fs.mkdir(dir, { recursive: true });
  await sandbox.fs.writeText(`${dir}/main.c`, source);

  const compiled = await sandbox
    .command('clang', compileArgs(dir))
    .run({ check: false, timeoutMs: COMPILE_TIMEOUT_MS });
  const compilerOutput = decoder.decode(compiled.stderr.bytes).trim();

  // Warnings fail too: a reference solution should compile cleanly.
  if (!compiled.ok || compilerOutput) {
    return [`compiler: ${compilerOutput.split('\n')[0] || 'stopped'}`];
  }

  const names = [...new Set(exercise.tests.map(commandName))];
  const program = await wasmer.packages.create({
    modules: { main: await sandbox.fs.readFile(`${dir}/main.wasm`) },
    commands: Object.fromEntries(
      names.map((name) => [name, { module: 'main' }]),
    ),
    entrypoint: names[0],
  });
  await sandbox.installPackage(program);

  const problems: string[] = [];

  for (const test of exercise.tests) {
    const cwd = `${dir}/${test.id}.d`;

    await sandbox.fs.mkdir(cwd, { recursive: true });
    for (const file of test.files ?? []) {
      await sandbox.fs.writeText(`${cwd}/${file.name}`, file.content);
    }

    try {
      const output = await sandbox
        .command(program.command(commandName(test)), test.args ?? [], { cwd })
        .run({
          check: false,
          stdin: test.stdin ?? '',
          timeoutMs: RUN_TIMEOUT_MS,
          outputBytes: OUTPUT_LIMIT_BYTES,
        });

      if (output.reason !== 'exited') {
        problems.push(`test ${test.id}: ${output.reason}`);
      } else if (output.exitCode !== 0) {
        problems.push(`test ${test.id}: exit code ${output.exitCode}`);
      } else if (decoder.decode(output.stdout.bytes) !== test.expectedStdout) {
        problems.push(`test ${test.id}: wrong output`);
      }
    } catch (err) {
      // A trap, such as a stack overflow or a wild pointer.
      problems.push(`test ${test.id}: ${String(err).split('\n')[0]}`);
    }
  }

  return problems;
}

const started = Date.now();
const outcomes: Outcome[] = [];

for (const { id } of EXERCISE_METAS) {
  if (only.size > 0 && !only.has(id)) continue;

  const exercise = (await loadExercise(id))!;
  const solutions: ['main' | 'later', string | undefined][] = [
    ['main', exercise.solution],
    ['later', exercise.laterSolution],
  ];

  for (const [kind, source] of solutions) {
    if (!source) continue;

    const name = kind === 'later' ? `${id} (later solution)` : id;
    let problems: string[];

    try {
      problems = await check(exercise, kind, source);
    } catch (err) {
      problems = [`could not be checked: ${String(err).split('\n')[0]}`];
    }

    outcomes.push({ name, exerciseId: id, problems });
    console.log(
      problems.length === 0
        ? `ok    ${name}`
        : `FAIL  ${name}: ${problems.length > 1 ? `${problems.length} problems, first: ` : ''}${problems[0]}`,
    );
  }
}

const isKnown = (outcome: Outcome) =>
  Object.hasOwn(KNOWN_BROKEN, outcome.exerciseId);
const failed = outcomes.filter((outcome) => outcome.problems.length > 0);
const unexpected = failed.filter((outcome) => !isKnown(outcome));
const fixed = outcomes.filter(
  (outcome) => outcome.problems.length === 0 && isKnown(outcome),
);
const seconds = Math.round((Date.now() - started) / 1000);

console.log(
  `\n${outcomes.length - failed.length} of ${outcomes.length} solutions pass (${seconds}s)`,
);

for (const outcome of failed.filter(isKnown)) {
  console.log(
    `known broken: ${outcome.name}, ${KNOWN_BROKEN[outcome.exerciseId]}`,
  );
}

for (const outcome of unexpected) {
  console.error(`FAILED: ${outcome.name}`);
  outcome.problems.forEach((problem) => console.error(`  ${problem}`));
}

for (const outcome of fixed) {
  console.error(
    `FIXED: ${outcome.name} passes now; remove it from KNOWN_BROKEN`,
  );
}

// Not wasmer.close(): it can hang after a program has been stopped.
process.exit(unexpected.length > 0 || fixed.length > 0 ? 1 : 0);
