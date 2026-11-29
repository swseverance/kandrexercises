/**
 * Measures how well an exercise's tests tell right solutions from wrong
 * ones, judged exactly as the site judges a submission: compiled by its
 * compiler, run under its limits, output compared the same way.
 *
 *   npm run probe -- <id> [--variants <dir>] [--candidates <file.json>]
 *                         [--mutants <n>] [--show <n>]
 *
 * <id>          exercise id, e.g. 5-11 or 1-13a
 * --variants    directory of .c files. `ok-*.c` are solutions believed
 *               correct; every other .c file is one believed wrong.
 * --candidates  JSON array of inputs that might become tests:
 *               { name?, stdin?, args?, files?, program?, expected? }
 * --mutants     how many mutants of the reference solution to try
 *               (default 120, 0 for none)
 * --show        most lines to print per section (default 40)
 *
 * A test suite exists to fail wrong solutions, so the measure is wrong
 * solutions that pass. Besides any you give it, the probe makes its own:
 * small changes to the reference solution (a comparison flipped, a
 * boundary moved by one, a statement dropped). One that still passes every
 * test is either a change that makes no difference, or a gap in the tests.
 *
 * It also runs the reference solutions under this machine's sanitizers.
 * The site has none, so a solution that reads or writes outside an array
 * would otherwise go unnoticed.
 */
import { Wasmer, type Package, type Sandbox } from '@wasmer/sdk/node';
import { spawnSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { loadExercise } from '../src/exercises/load';
import {
  commandName,
  COMPILE_TIMEOUT_MS,
  compileArgs,
  COMPILER_PACKAGE,
  OUTPUT_LIMIT_BYTES,
  prelude,
  preludeFile,
  RUN_TIMEOUT_MS,
  runEnv,
  STARTUP_FILE,
  STARTUP_SOURCE,
  WORKSPACE,
} from '../src/exercises/toolchain';
import { ExerciseTestCaseSource } from '../src/models/exercise';
import { outputMatches } from '../src/shared/output-diff';

type Input = Pick<
  ExerciseTestCaseSource,
  'stdin' | 'args' | 'files' | 'program'
> & { name?: string; expected?: string };

type Run = { stdout: string; code: number | null; reason: string };

function usage(message?: string): never {
  if (message) console.error(`${message}\n`);
  console.error(
    'usage: npm run probe -- <id> [--variants <dir>] [--candidates <file.json>] [--mutants <n>] [--show <n>]',
  );
  process.exit(2);
}

const options = { show: 40, mutants: 120, variants: '', candidates: '' };
let id = '';
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const arg = argv[i];
  if (arg === '--variants') options.variants = argv[++i];
  else if (arg === '--candidates') options.candidates = argv[++i];
  else if (arg === '--show') options.show = Number(argv[++i]);
  else if (arg === '--mutants') options.mutants = Number(argv[++i]);
  else if (arg.startsWith('--')) usage(`unknown option ${arg}`);
  else if (!id) id = arg;
  else usage(`unexpected argument ${arg}`);
}

const exercise = id ? await loadExercise(id) : null;
if (!exercise) usage('give an exercise id such as 5-11');

const q = (text: string) => JSON.stringify(text);
const short = (text: string, max = 70) => {
  const quoted = q(text);
  return quoted.length <= max
    ? quoted
    : `${quoted.slice(0, max - 1)}…" (${text.length} chars)`;
};

let problems = 0;
const problem = (text: string) => {
  problems++;
  console.log(`  !! ${text}`);
};

// --- Compiling and running, as the site does ---------------------------

const decoder = new TextDecoder();
const wasmer = new Wasmer({
  cache: { directory: 'node_modules/.cache/wasmer' },
});
const sandbox: Sandbox = await wasmer.sandboxes.create({
  packages: [COMPILER_PACKAGE],
});
await sandbox.fs.writeText(STARTUP_FILE, STARTUP_SOURCE);

type Program = { name: string; pkg: Package | null; messages: string };

/** Every name the tests and candidates run the program by. */
const programNames = new Set<string>(['main']);
let programCount = 0;

async function compile(name: string, source: string): Promise<Program> {
  const dir = `${WORKSPACE}/p${programCount++}`;

  await sandbox.fs.mkdir(dir, { recursive: true });
  await sandbox.fs.writeText(`${dir}/main.c`, source);

  const before = prelude(source);
  if (before) await sandbox.fs.writeText(preludeFile(dir), before);

  const compiled = await sandbox
    .command('clang', compileArgs(dir, before !== null))
    .run({ check: false, timeoutMs: COMPILE_TIMEOUT_MS });
  const messages = decoder
    .decode(compiled.stderr.bytes)
    .replaceAll(`${dir}/`, '')
    .trim();

  if (!compiled.ok) return { name, pkg: null, messages };

  const pkg = await wasmer.packages.create({
    modules: { main: await sandbox.fs.readFile(`${dir}/main.wasm`) },
    commands: Object.fromEntries(
      [...programNames].map((command) => [command, { module: 'main' }]),
    ),
    entrypoint: 'main',
  });
  await sandbox.installPackage(pkg);
  await sandbox.fs.remove(dir, { recursive: true }).catch(() => undefined);

  return { name, pkg, messages };
}

let runCount = 0;

async function run(program: Program, input: Input): Promise<Run> {
  const cwd = `${WORKSPACE}/r${runCount++}`;

  await sandbox.fs.mkdir(cwd, { recursive: true });
  for (const file of input.files ?? []) {
    await sandbox.fs.writeText(`${cwd}/${file.name}`, file.content);
  }

  try {
    const output = await sandbox
      .command(
        program.pkg!.command(
          commandName({ ...input, id: '', expectedStdout: '' }),
        ),
        input.args ?? [],
        { cwd, env: runEnv({ ...input, id: '', expectedStdout: '' }) },
      )
      .run({
        check: false,
        stdin: input.stdin ?? '',
        timeoutMs: RUN_TIMEOUT_MS,
        outputBytes: OUTPUT_LIMIT_BYTES,
      });

    return {
      stdout: decoder.decode(output.stdout.bytes),
      code:
        output.reason === 'exited' && !output.stdout.truncated
          ? output.exitCode
          : null,
      reason: output.stdout.truncated ? 'output limit' : output.reason,
    };
  } catch (err) {
    // A trap, such as a stack overflow or a wild pointer.
    return { stdout: '', code: null, reason: String(err).split('\n')[0] };
  } finally {
    await sandbox.fs.remove(cwd, { recursive: true }).catch(() => undefined);
  }
}

/** Whether the site would pass this run against this expected output. */
const passes = (result: Run, expected: string) =>
  result.code === 0 && outputMatches(result.stdout, expected);

/** Whether the site could tell two runs apart. */
const sameToGrader = (a: Run, b: Run) =>
  (a.code === 0) === (b.code === 0) &&
  (a.code !== 0 || outputMatches(a.stdout, b.stdout));

const inputKey = (input: Input) =>
  q(
    JSON.stringify([
      input.stdin ?? '',
      input.args ?? [],
      commandName({ ...input, id: '', expectedStdout: '' }),
      input.files ?? [],
    ]),
  );
const inputSize = (input: Input) =>
  (input.stdin ?? '').length + (input.args ?? []).join(' ').length;
const describeInput = (input: Input) =>
  [
    input.program ? `as ${input.program}` : '',
    input.args?.length ? `args ${q(JSON.stringify(input.args))}` : '',
    input.files?.length
      ? `files ${input.files.map((file) => file.name).join(' ')}`
      : '',
    `stdin ${short(input.stdin ?? '')}`,
  ]
    .filter(Boolean)
    .join(', ');

const candidates: Input[] = options.candidates
  ? JSON.parse(readFileSync(resolve(options.candidates), 'utf8'))
  : [];

for (const input of [...exercise.tests, ...candidates]) {
  programNames.add(commandName({ ...input, id: '', expectedStdout: '' }));
}

// --- 1. The reference solutions on the existing tests ------------------

console.log(`# Exercise ${exercise.id}: ${exercise.title}`);
console.log(`\n## Reference on the ${exercise.tests.length} existing tests`);

const sources: [string, string][] = [
  ['main.c', exercise.solution],
  ...(exercise.laterSolution
    ? ([['later.c', exercise.laterSolution]] as [string, string][])
    : []),
];
const references: Program[] = [];

for (const [name, source] of sources) {
  const program = await compile(name, source);

  if (!program.pkg) {
    problem(`${name} doesn't compile:\n${program.messages}`);
    process.exit(1);
  }
  if (program.messages) {
    problem(`${name} compiles with warnings:\n${program.messages}`);
  }
  references.push(program);
}

async function checkReference(input: Input, label: string): Promise<Run> {
  const results: Run[] = [];

  for (const reference of references) {
    const started = performance.now();
    const result = await run(reference, input);
    const ms = performance.now() - started;

    if (result.code !== 0) {
      problem(
        `${reference.name} ends with ${result.code ?? result.reason} on ${label}`,
      );
    } else if (ms > RUN_TIMEOUT_MS / 3) {
      problem(
        `${reference.name} took ${Math.round(ms)}ms on ${label}; the limit is ${RUN_TIMEOUT_MS}ms, and a visitor's machine may be slower`,
      );
    }
    results.push(result);
  }

  if (results.length > 1 && !sameToGrader(results[0], results[1])) {
    problem(`the two reference solutions disagree on ${label}`);
  }

  return results[0];
}

const before = problems;
const seenInputs = new Map<string, string>();

for (const test of exercise.tests) {
  const label = `test ${test.id}`;
  const result = await checkReference(test, label);

  if (result.code === 0 && !passes(result, test.expectedStdout)) {
    problem(
      `main.c fails ${label}: expected ${short(test.expectedStdout)}, got ${short(result.stdout)}`,
    );
  }

  const key = inputKey(test);
  if (seenInputs.has(key)) {
    problem(`${label} has the same input as test ${seenInputs.get(key)}`);
  }
  seenInputs.set(key, test.id);
}
if (problems === before) console.log('  all pass, cleanly');

// --- This machine's compiler -------------------------------------------
//
// Used for two things the site's can't do: running the reference solutions
// under sanitizers, and trying mutants quickly. A mutant that gives a wrong
// answer here is taken as caught; one that passes, or crashes, is tried
// again on the site's compiler, which has the last word.

const work = mkdtempSync(join(tmpdir(), 'kr-probe-'));
process.on('exit', () => rmSync(work, { recursive: true, force: true }));

// macOS headers declare POSIX extras like getline whatever -std says, and
// the book defines its own; plain ANSI C leaves them out, as on the site.
const NATIVE_FLAGS = [
  '-std=c17',
  '-w',
  ...(process.platform === 'darwin' ? ['-D_ANSI_SOURCE'] : []),
];

// The startup file is built once, without the strictness: it needs the
// system's sbrk, getcwd and chdir, which plain ANSI C hides.
writeFileSync(join(work, 'kr_startup.c'), STARTUP_SOURCE);
spawnSync(
  'cc',
  ['-w', '-c', '-o', join(work, 'kr_startup.o'), join(work, 'kr_startup.c')],
  { encoding: 'utf8' },
);

let nativeCount = 0;

/** Builds a program here, or says why it can't be. */
function nativeBuild(
  source: string,
  flags: string[] = [],
): { bin: string } | { error: string } {
  const dir = join(work, `n${nativeCount++}`);
  mkdirSync(dir);
  writeFileSync(join(dir, 'main.c'), source);

  const header = prelude(source);
  if (header) writeFileSync(join(dir, 'kr_prelude.h'), header);

  const built = spawnSync(
    'cc',
    [
      ...NATIVE_FLAGS,
      ...flags,
      ...(header ? ['-include', join(dir, 'kr_prelude.h')] : []),
      '-o',
      join(dir, 'main'),
      join(dir, 'main.c'),
      join(work, 'kr_startup.o'),
      '-lm',
    ],
    { encoding: 'utf8' },
  );

  return built.status === 0
    ? { bin: join(dir, 'main') }
    : { error: built.stderr.trim().split('\n')[0] };
}

function nativeRun(
  bin: string,
  input: Input,
  // A right answer takes milliseconds here; a mutant that loops forever
  // shouldn't hold things up for long.
  timeout = 1000,
): Run & { stderr: string; crashed: boolean } {
  const cwd = join(work, `c${nativeCount++}`);
  mkdirSync(cwd);
  for (const file of input.files ?? []) {
    writeFileSync(join(cwd, file.name), file.content);
  }

  const result = spawnSync(bin, input.args ?? [], {
    argv0: input.program ?? 'main',
    cwd,
    input: input.stdin ?? '',
    timeout,
    maxBuffer: 64 * 1024 * 1024,
    env: {
      ...process.env,
      ASAN_OPTIONS: 'detect_leaks=0:allocator_may_return_null=1',
    },
  });
  rmSync(cwd, { recursive: true, force: true });

  const stdout = (result.stdout ?? Buffer.alloc(0)).toString('utf8');

  return {
    stdout,
    stderr: (result.stderr ?? Buffer.alloc(0)).toString('utf8'),
    code: Buffer.byteLength(stdout) > OUTPUT_LIMIT_BYTES ? null : result.status,
    reason: result.status === null ? 'stopped' : 'exited',
    // Killed, by a signal of its own making (a stray pointer, most likely,
    // which the site wouldn't have stopped) or by the timeout (which says
    // more about how busy this machine is than about the program).
    crashed: result.signal !== null || result.error !== undefined,
  };
}

// --- 2. The reference solutions under this machine's sanitizers --------

console.log("\n## Reference under this machine's sanitizers");
{
  const beforeLint = problems;

  for (const [name, source] of sources) {
    const built = nativeBuild(source, [
      '-g',
      '-fsanitize=address,undefined',
      '-fno-sanitize-recover=all',
    ]);

    if ('error' in built) {
      console.log(
        `  ${name} can't be built here, so it wasn't checked: ${built.error}`,
      );
      continue;
    }

    for (const input of [...exercise.tests, ...candidates] as Input[]) {
      const report = nativeRun(built.bin, input, 20_000).stderr;

      // Only what a sanitizer says: this machine's long is 64 bits and its
      // library differs, so a different answer here proves nothing.
      if (/runtime error:|AddressSanitizer|==ERROR/.test(report)) {
        problem(
          `${name} has undefined behaviour or a memory error on ${'id' in input ? `test ${input.id}` : (input.name ?? describeInput(input))}:\n` +
            report
              .split('\n')
              .filter((line) => line.trim())
              .slice(0, 4)
              .map((line) => `     ${line}`)
              .join('\n'),
        );
      }
    }
  }

  if (problems === beforeLint) console.log('  nothing reported');
}

// --- 3. Wrong solutions on the existing tests --------------------------

type Variant = Program & {
  believedCorrect: boolean;
  /** What was changed, for a mutant. */
  change?: string;
};

/**
 * Small changes to the reference solution, one each: the slips that turn
 * a right program into a wrong one. Spread evenly through the file when
 * there are more than `limit`.
 */
function mutants(
  source: string,
  limit: number,
): { change: string; source: string }[] {
  // Blank out what mustn't be changed, keeping every offset the same.
  const blank = (text: string) => text.replace(/[^\n]/g, ' ');
  const code = source
    .replace(/\/\*[\s\S]*?\*\//g, blank)
    .replace(/\/\/.*$/gm, blank)
    .replace(/"(?:[^"\\\n]|\\.)*"/g, blank)
    .replace(/'(?:[^'\\\n]|\\.)*'/g, blank)
    .replace(/^[ \t]*#.*$/gm, blank);

  const found: { at: number; length: number; to: string }[] = [];
  const each = (pattern: RegExp, to: (match: RegExpExecArray) => string[]) => {
    for (let match; (match = pattern.exec(code));) {
      for (const replacement of to(match)) {
        found.push({
          at: match.index,
          length: match[0].length,
          to: replacement,
        });
      }
    }
  };

  // Comparisons: the boundary moved by one, or the sense reversed.
  each(/(?<![<>=!+\-*/%&|^])(<=|>=|==|!=|<|>)(?![<>=])/g, ([op]) => {
    const swaps: Record<string, string[]> = {
      '<': ['<=', '>='],
      '<=': ['<', '>'],
      '>': ['>=', '<='],
      '>=': ['>', '<'],
      '==': ['!='],
      '!=': ['=='],
    };
    return swaps[op];
  });
  each(/&&|\|\|/g, ([op]) => [op === '&&' ? '||' : '&&']);
  // Arithmetic.
  each(/(?<![+\-*/%=<>!&|^(,])\s([+\-])\s(?![+\-=])/g, ([whole, op]) => [
    whole.replace(op, op === '+' ? '-' : '+'),
  ]);
  each(/\+\+|--/g, ([op]) => [op === '++' ? '--' : '++']);
  // Small constants, off by one either way.
  each(/(?<![\w.])\d+(?![\w.])/g, ([digits]) => {
    const n = Number(digits);
    return n > 100000 ? [] : [String(n + 1), ...(n > 0 ? [String(n - 1)] : [])];
  });
  // A statement left out.
  each(/^[ \t]+[^\n{};]*[^\n{};\s][ \t]*;[ \t]*$/gm, (match) =>
    /^\s*(?:return\b|[a-z_]+ [\w*, \[\]]+;$|else\b|case\b|default\b|do\b)/.test(
      match[0],
    ) ||
    /^\s*(?:unsigned |signed |static |const |struct |enum |union )?(?:int|char|long|short|float|double|void|size_t|FILE|[A-Z]\w*)\b[^=(]*;$/.test(
      match[0],
    )
      ? []
      : [match[0].replace(/\S.*$/, ';')],
  );

  const all = found
    .sort((a, b) => a.at - b.at)
    .map(({ at, length, to }) => {
      const line = source.slice(0, at).split('\n').length;
      const start = source.lastIndexOf('\n', at - 1) + 1;
      const end = source.indexOf('\n', at);
      const mutated = source.slice(0, at) + to + source.slice(at + length);
      const after = mutated.slice(start, mutated.indexOf('\n', start));

      return {
        change: `line ${line}: ${source.slice(start, end).trim()}  =>  ${after.trim()}`,
        source: mutated,
      };
    });

  if (limit >= all.length) return all;

  return Array.from(
    { length: limit },
    (_, i) => all[Math.floor((i * all.length) / limit)],
  );
}

const variants: Variant[] = [];

if (options.variants) {
  const dir = resolve(options.variants);

  for (const file of readdirSync(dir)
    .filter((name) => name.endsWith('.c'))
    .sort()) {
    variants.push({
      ...(await compile(file, readFileSync(join(dir, file), 'utf8'))),
      believedCorrect: file.startsWith('ok-'),
    });
  }
}

// Mutants are tried here first when this machine agrees with the site
// about the reference solution: it's many times quicker.
const nativeReference = nativeBuild(exercise.solution);
const nativeJudge =
  'bin' in nativeReference &&
  exercise.tests.every((test) =>
    passes(nativeRun(nativeReference.bin, test, 10_000), test.expectedStdout),
  );

let uncompilable = 0;
let caughtHere = 0;

for (const [index, mutant] of mutants(
  exercise.solution,
  options.mutants,
).entries()) {
  if (nativeJudge) {
    const built = nativeBuild(mutant.source);

    if ('error' in built) {
      uncompilable++;
      continue;
    }
    // A wrong answer here is one on the site too. A crash isn't: there, a
    // stray pointer mostly goes unnoticed. Nor is running out of time. A
    // mutant that does either has to be tried there.
    let failed = false;
    let crashed = false;
    for (const test of exercise.tests) {
      const result = nativeRun(built.bin, test);
      if (result.crashed) crashed = true;
      else if (!passes(result, test.expectedStdout)) {
        failed = true;
        break;
      }
    }
    if (failed && !crashed) {
      caughtHere++;
      continue;
    }
  }

  const program = await compile(`mutant ${index + 1}`, mutant.source);

  if (program.pkg) {
    variants.push({
      ...program,
      believedCorrect: false,
      change: mutant.change,
    });
  } else {
    uncompilable++;
  }
}

const survivors: Variant[] = [];

if (variants.length || caughtHere) {
  console.log(
    `\n## ${variants.length + caughtHere} variants on the existing tests` +
      (options.mutants && !nativeJudge
        ? " (all on the site's compiler: this machine's disagrees about the reference)"
        : ''),
  );

  let caught = caughtHere;

  for (const variant of variants) {
    if (!variant.pkg) {
      problem(
        `${variant.name} doesn't compile, so it shows nothing:\n${variant.messages}`,
      );
      continue;
    }

    let failed: string | null = null;
    for (const test of exercise.tests) {
      if (!passes(await run(variant, test), test.expectedStdout)) {
        failed = test.id;
        // One is enough to call a wrong solution caught.
        if (!variant.believedCorrect) break;
      }
    }

    if (variant.believedCorrect) {
      if (failed) {
        problem(
          `${variant.name} is believed correct but fails test ${failed}: decide from the description which is wrong`,
        );
      } else {
        console.log(`  ok        ${variant.name}`);
      }
    } else if (failed) {
      caught++;
      if (!variant.change)
        console.log(`  caught    ${variant.name} (test ${failed})`);
    } else {
      console.log(
        `  SURVIVES  ${variant.name}${variant.change ? `  ${variant.change}` : ''}`,
      );
      survivors.push(variant);
    }
  }

  const wrong =
    caughtHere +
    variants.filter((variant) => variant.pkg && !variant.believedCorrect)
      .length;
  console.log(
    `\n  ${caught} of ${wrong} wrong variants caught; ${survivors.length} survive` +
      (uncompilable ? ` (${uncompilable} more mutants didn't compile)` : ''),
  );
}

// --- 4. Candidate inputs -----------------------------------------------

if (candidates.length) {
  console.log(`\n## ${candidates.length} candidate inputs`);

  const correct = variants.filter(
    (variant) => variant.pkg && variant.believedCorrect,
  );
  const useful: {
    candidate: Input;
    label: string;
    kills: string[];
    expected: Run;
  }[] = [];
  const disagreements: { candidate: Input; label: string; variant: string }[] =
    [];
  let duplicates = 0;

  for (const [index, candidate] of candidates.entries()) {
    const label = candidate.name ?? `candidate ${index}`;

    if (seenInputs.has(inputKey(candidate))) {
      duplicates++;
      continue;
    }

    const expected = await checkReference(candidate, label);

    if (
      candidate.expected !== undefined &&
      !passes(expected, candidate.expected)
    ) {
      problem(
        `${label}: you expected ${short(candidate.expected)} but main.c prints ` +
          `${short(expected.stdout)}. Decide from the description which is right.`,
      );
    }

    for (const variant of correct) {
      if (!sameToGrader(await run(variant, candidate), expected)) {
        disagreements.push({ candidate, label, variant: variant.name });
      }
    }

    const kills: string[] = [];
    for (const variant of survivors) {
      if (!sameToGrader(await run(variant, candidate), expected)) {
        kills.push(variant.name);
      }
    }
    if (kills.length) useful.push({ candidate, label, kills, expected });
  }

  if (duplicates)
    console.log(`  ${duplicates} skipped: same input as an existing test`);

  if (disagreements.length) {
    console.log('\n### Solutions believed correct that disagree with main.c');
    for (const { label, candidate, variant } of disagreements.slice(
      0,
      options.show,
    )) {
      problem(`${variant} on ${label}: ${describeInput(candidate)}`);
    }
  }

  // Fewest, shortest inputs that between them catch every catchable
  // survivor: most new catches first, shorter input on a tie.
  const uncaught = new Set(survivors.map((variant) => variant.name));
  const chosen: ((typeof useful)[number] & { newKills: string[] })[] = [];

  for (;;) {
    let best: { item: (typeof useful)[number]; gain: number } | null = null;

    for (const item of useful) {
      const gain = item.kills.filter((name) => uncaught.has(name)).length;

      if (
        gain > 0 &&
        (!best ||
          gain > best.gain ||
          (gain === best.gain &&
            inputSize(item.candidate) < inputSize(best.item.candidate)))
      ) {
        best = { item, gain };
      }
    }

    if (!best) break;
    chosen.push({
      ...best.item,
      newKills: best.item.kills.filter((name) => uncaught.has(name)),
    });
    for (const name of best.item.kills) uncaught.delete(name);
  }

  if (survivors.length) {
    console.log('\n### Smallest set of candidates that catches the survivors');
    if (!chosen.length)
      console.log('  none of the candidates catches a survivor');
    for (const { candidate, label, newKills, expected } of chosen.slice(
      0,
      options.show,
    )) {
      console.log(`\n  ${label}: ${describeInput(candidate)}`);
      console.log(`    main.c prints ${short(expected.stdout, 200)}`);
      console.log(`    catches ${newKills.join(', ')}`);
    }

    console.log('\n### Survivors no candidate catches');
    if (!uncaught.size) console.log('  none');
    for (const variant of survivors.filter(({ name }) => uncaught.has(name))) {
      console.log(
        `  ${variant.name}${variant.change ? `  ${variant.change}` : ''}`,
      );
    }
  }
}

console.log(
  problems
    ? `\n${problems} problem${problems === 1 ? '' : 's'} marked !! above.`
    : '\nNo problems marked.',
);

// Not wasmer.close(): it can hang after a program has been stopped.
process.exit(0);
