import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID, Service, signal } from '@angular/core';
import type { Package, Sandbox, Wasmer } from '@wasmer/sdk/browser';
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
} from '../../exercises/toolchain';
import { ExerciseSource, ExerciseTestCaseSource } from '../../models/exercise';
import { SubmissionResult, TestResult } from '../../models/exercise-test-case';
import { formatC } from './code-formatter';

/**
 * Where the Wasmer SDK is served from (see the assets in angular.json). It
 * is loaded from there at run time, not bundled: it finds its WebAssembly
 * module and worker script by their paths beside its own.
 */
const SDK_URL = '/wasmer/dist/index.js';

const decoder = new TextDecoder();

/** How far along fetching the compiler is: 0 to 100, or null if unknown. */
export type CompilerDownload = { percent: number | null };

/**
 * Formats C code, and compiles and runs it against an exercise's tests, in
 * the browser: the compiler is clang built for WebAssembly, run by Wasmer.
 *
 * Formatting isn't implemented yet.
 */
@Service()
export class ExerciseRunner {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  /**
   * Set while the compiler is being downloaded, which the first submission
   * waits for. Not while it's read back from the browser's cache.
   */
  readonly compilerDownload = signal<CompilerDownload | null>(null);

  private compiler?: Promise<{ wasmer: Wasmer; sandbox: Sandbox }>;
  private runs = 0;

  /**
   * Starts fetching the compiler, so it's there by the first submission.
   * A failure is left for that submission to report, when it tries again.
   */
  preload(): void {
    if (!this.isBrowser) return;

    this.loadCompiler().catch((err) =>
      console.warn('[runner] could not preload the compiler', err),
    );
  }

  /** The code formatted, as the reference solutions are. */
  async format(code: string): Promise<string> {
    await new Promise((res) => setTimeout(res, 1000));

    return formatC(code);
  }

  /**
   * Compiles the code and runs it against each of the exercise's tests.
   * Null when there's nowhere to run it (while prerendering).
   */
  async submit(
    exercise: ExerciseSource,
    code: string,
  ): Promise<SubmissionResult | null> {
    if (!this.isBrowser) return null;

    const { wasmer, sandbox } = await this.loadCompiler();
    const dir = `${WORKSPACE}/run-${++this.runs}`;

    try {
      await sandbox.fs.mkdir(dir, { recursive: true });
      await sandbox.fs.writeText(`${dir}/main.c`, code);

      // Most programs need none; see `prelude`.
      const before = prelude(code);
      if (before) await sandbox.fs.writeText(preludeFile(dir), before);

      const compiled = await sandbox
        .command('clang', compileArgs(dir, before !== null))
        .run({ check: false, timeoutMs: COMPILE_TIMEOUT_MS });

      // The compiler names the file by its full path; the user knows it as main.c.
      const compilerOutput = decoder
        .decode(compiled.stderr.bytes)
        .replaceAll(`${dir}/`, '');

      if (!compiled.ok) {
        return {
          compilationError: compilerOutput || 'The compiler stopped.',
          compilerWarnings: '',
          tests: Object.fromEntries(
            exercise.tests.map((test) => [test.id, NOT_RUN]),
          ),
        };
      }

      const program = await this.install(
        wasmer,
        sandbox,
        await sandbox.fs.readFile(`${dir}/main.wasm`),
        exercise.tests,
      );

      const tests: Record<string, TestResult> = {};

      // One at a time: they share the sandbox's worker.
      for (const test of exercise.tests) {
        tests[test.id] = await this.runTest(sandbox, program, dir, test);
      }

      return { compilationError: '', compilerWarnings: compilerOutput, tests };
    } finally {
      // Best effort: a failed cleanup mustn't hide the result.
      await sandbox.fs.remove(dir, { recursive: true }).catch(() => undefined);
    }
  }

  /**
   * The sandbox holding the compiler, created on first use and kept. A
   * failed attempt isn't kept, so the next submission tries again.
   */
  private loadCompiler(): Promise<{ wasmer: Wasmer; sandbox: Sandbox }> {
    this.compiler ??= this.createCompiler().catch((err) => {
      this.compiler = undefined;
      throw err;
    });

    return this.compiler;
  }

  private async createCompiler(): Promise<{
    wasmer: Wasmer;
    sandbox: Sandbox;
  }> {
    // Wasmer runs programs on workers that share memory with the page, which
    // browsers only allow on a cross-origin isolated page (see _headers).
    if (!globalThis.crossOriginIsolated) {
      throw new Error(
        'This page is not cross-origin isolated, so code cannot be run on it.',
      );
    }

    // A variable, so the bundler leaves this import for the browser.
    const url = SDK_URL;
    const sdk: typeof import('@wasmer/sdk/browser') = await import(
      /* @vite-ignore */ url
    );
    const wasmer = new sdk.Wasmer();

    try {
      const sandbox = await wasmer.sandboxes.create({
        packages: [COMPILER_PACKAGE],
        // Only while bytes are arriving. After the first visit the compiler
        // comes from the browser's cache, and nothing is downloaded.
        onPackageProgress: ({ phase, download }) =>
          this.compilerDownload.set(
            phase === 'downloading' && download.downloadedBytes > 0
              ? {
                  percent:
                    download.percent == null
                      ? null
                      : Math.round(download.percent),
                }
              : null,
          ),
      });

      await sandbox.fs.writeText(STARTUP_FILE, STARTUP_SOURCE);

      return { wasmer, sandbox };
    } finally {
      this.compilerDownload.set(null);
    }
  }

  /**
   * Makes the compiled program runnable in the sandbox, under each name
   * the tests run it by: a program is told its name as argv[0].
   */
  private async install(
    wasmer: Wasmer,
    sandbox: Sandbox,
    wasm: Uint8Array,
    tests: ExerciseTestCaseSource[],
  ): Promise<Package> {
    const names = [...new Set(tests.map(commandName))];

    const program = await wasmer.packages.create({
      modules: { main: wasm },
      commands: Object.fromEntries(
        names.map((name) => [name, { module: 'main' }]),
      ),
      entrypoint: names[0],
    });

    await sandbox.installPackage(program);

    return program;
  }

  /** Runs one test in a directory of its own, holding the test's files. */
  private async runTest(
    sandbox: Sandbox,
    program: Package,
    dir: string,
    test: ExerciseTestCaseSource,
  ): Promise<TestResult> {
    const cwd = `${dir}/${test.id}.d`;

    await sandbox.fs.mkdir(cwd, { recursive: true });
    for (const file of test.files ?? []) {
      await sandbox.fs.writeText(`${cwd}/${file.name}`, file.content);
    }

    const output = await sandbox
      .command(program.command(commandName(test)), test.args ?? [], {
        cwd,
        env: runEnv(test),
      })
      .run({
        check: false,
        stdin: test.stdin ?? '',
        timeoutMs: RUN_TIMEOUT_MS,
        outputBytes: OUTPUT_LIMIT_BYTES,
      })
      // A program that traps (an array index out of bounds, a null or wild
      // pointer, recursion too deep) ends the run with an error, and what
      // it had printed is lost.
      .catch(() => null);

    if (!output) {
      return { ...NOT_RUN, stopReason: 'crashed' };
    }

    const actualStdout = decoder.decode(output.stdout.bytes);
    // Too much output first: a program printing without end also runs out
    // of time, and the output is the more telling of the two.
    const stopReason =
      output.stdout.truncated || output.stderr.truncated
        ? 'outputLimit'
        : output.reason === 'timeout'
          ? 'timeout'
          : null;

    return {
      // As the old grader: the right output, and main returned 0.
      status:
        !stopReason && output.ok && actualStdout === test.expectedStdout
          ? 'passed'
          : 'failed',
      actualStdout,
      actualStderr: decoder.decode(output.stderr.bytes),
      stopReason,
      exitCode: output.exitCode,
    };
  }
}

/** A test's result when the code didn't compile. */
const NOT_RUN: TestResult = {
  status: 'failed',
  actualStdout: '',
  actualStderr: '',
  stopReason: null,
  exitCode: null,
};
