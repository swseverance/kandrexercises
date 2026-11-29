import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID, Service, signal } from '@angular/core';
import type { Package, Sandbox, Wasmer } from '@wasmer/sdk/browser';
import {
  DEFAULT_PROGRAM,
  ExerciseSource,
  ExerciseTestCaseSource,
} from '../../models/exercise';
import { SubmissionResult, TestResult } from '../../models/exercise-test-case';

/**
 * Where the Wasmer SDK is served from (see the assets in angular.json). It
 * is loaded from there at run time, not bundled: it finds its WebAssembly
 * module and worker script by their paths beside its own.
 */
const SDK_URL = '/wasmer/dist/index.js';

/** The C compiler, from Wasmer's registry. About 110 MB, cached by the browser. */
const COMPILER_PACKAGE = 'clang/clang';

/** As the old grader, plus what the WebAssembly target needs. */
const COMPILE_FLAGS = [
  '-Wall',
  '-std=c17',
  // The default stack is 64 KB, which ordinary recursion overflows.
  '-Wl,-z,stack-size=8388608',
];

const COMPILE_TIMEOUT_MS = 60_000;
/** Far more than a correct solution needs; a loop that never ends hits it. */
const RUN_TIMEOUT_MS = 3_000;
const OUTPUT_LIMIT_BYTES = 64 * 1024;

const WORKSPACE = '/workspace';

/**
 * Compiled into every submission. A program started in a directory can't
 * open files by relative path until it has called chdir itself, so this
 * does that before main runs.
 */
const STARTUP_FILE = `${WORKSPACE}/kr_startup.c`;
const STARTUP_SOURCE = `#include <unistd.h>
__attribute__((constructor)) static void kr_startup(void) {
  char cwd[4096];
  if (getcwd(cwd, sizeof cwd)) chdir(cwd);
}
`;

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

  /** Set while the compiler is being fetched, which the first submission waits for. */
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

  /** The code formatted. For now, the code as it was given. */
  async format(code: string): Promise<string> {
    return code;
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

      const compiled = await sandbox
        .command('clang', [
          ...COMPILE_FLAGS,
          `${dir}/main.c`,
          STARTUP_FILE,
          '-o',
          `${dir}/main.wasm`,
          '-lm',
        ])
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

    this.compilerDownload.set({ percent: null });

    try {
      const sandbox = await wasmer.sandboxes.create({
        packages: [COMPILER_PACKAGE],
        onPackageProgress: ({ download }) =>
          this.compilerDownload.set({
            percent:
              download.percent == null ? null : Math.round(download.percent),
          }),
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
      .command(program.command(commandName(test)), test.args ?? [], { cwd })
      .run({
        check: false,
        stdin: test.stdin ?? '',
        timeoutMs: RUN_TIMEOUT_MS,
        outputBytes: OUTPUT_LIMIT_BYTES,
      });

    const actualStdout = decoder.decode(output.stdout.bytes);
    const stopReason =
      output.reason === 'timeout'
        ? 'timeout'
        : output.stdout.truncated || output.stderr.truncated
          ? 'outputLimit'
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

/**
 * The name a test's program runs under. Wasmer's command names can't hold a
 * path, so "./main" and "/usr/local/bin/upper" run as "main" and "upper".
 */
function commandName(test: ExerciseTestCaseSource): string {
  return (test.program ?? DEFAULT_PROGRAM).split('/').pop() || 'main';
}
