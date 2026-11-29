import { DEFAULT_PROGRAM, ExerciseTestCaseSource } from '../models/exercise';

/**
 * How C code is compiled and run: by clang built for WebAssembly, under
 * Wasmer. The site does it in the browser and the solutions suite does it
 * in Node, and both take everything from here, so the reference solutions
 * are checked against exactly what a visitor's code runs on.
 */

/** The C compiler, from Wasmer's registry. About 110 MB, cached after first use. */
export const COMPILER_PACKAGE = 'clang/clang';

export const COMPILE_TIMEOUT_MS = 60_000;
/** Far more than a correct solution needs; a loop that never ends hits it. */
export const RUN_TIMEOUT_MS = 3_000;
export const OUTPUT_LIMIT_BYTES = 64 * 1024;

/** The sandbox directory files written from outside appear in. */
export const WORKSPACE = '/workspace';

/**
 * Compiled into every program. A program started in a directory can't open
 * files by relative path until it has called chdir itself, so this does
 * that before main runs.
 */
export const STARTUP_FILE = `${WORKSPACE}/kr_startup.c`;
export const STARTUP_SOURCE = `#include <unistd.h>
__attribute__((constructor)) static void kr_startup(void) {
  char cwd[4096];
  if (getcwd(cwd, sizeof cwd)) chdir(cwd);
}
`;

/** clang's arguments to compile `dir`/main.c into `dir`/main.wasm. */
export function compileArgs(dir: string): string[] {
  return [
    '-Wall',
    '-std=c17',
    // The default stack is 64 KB, which ordinary recursion overflows.
    '-Wl,-z,stack-size=8388608',
    `${dir}/main.c`,
    STARTUP_FILE,
    '-o',
    `${dir}/main.wasm`,
    '-lm',
  ];
}

/**
 * The name a test's program runs under. Wasmer's command names can't hold a
 * path, so "./main" and "/usr/local/bin/upper" run as "main" and "upper".
 */
export function commandName(test: ExerciseTestCaseSource): string {
  return (test.program ?? DEFAULT_PROGRAM).split('/').pop() || 'main';
}
