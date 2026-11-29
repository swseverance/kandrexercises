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
 * Compiled into every program.
 *
 * A program started in a directory can't open files by relative path until
 * it has called chdir itself, so this does that before main runs.
 *
 * It also holds two system calls that programs get in place of the C
 * library's (see `prelude`), because here those don't behave as UNIX's do:
 *
 * - sbrk only grows memory by whole 64 KB pages and aborts for anything
 *   else, which is no use to an allocator like the book's, asking for a
 *   few kilobytes at a time. This one takes pages from it and hands them
 *   out in whatever sizes are asked for.
 * - lseek to before the start of a file fails, as it should, but a seek
 *   from the current position moves there first, so every later one is
 *   wrong. This one checks where a seek would land before making it.
 *
 * Last, a program can only be run here under a plain name, and that is
 * what it finds in argv[0]. A test that runs it by a path ("./main",
 * "/usr/local/bin/upper") passes the path in KR_ARGV0 (see `runEnv`), and
 * the __main_void here, which the C library calls to fetch the arguments
 * for a main that takes them, puts it in argv[0].
 */
export const STARTUP_FILE = `${WORKSPACE}/kr_startup.c`;
export const STARTUP_SOURCE = `/* A program's prelude is put in front of this file too. */
#undef sbrk
#undef lseek
#include <errno.h>
#include <stdint.h>
#include <stdlib.h>
#include <unistd.h>

__attribute__((constructor)) static void kr_startup(void) {
  char cwd[4096];
  if (getcwd(cwd, sizeof cwd)) chdir(cwd);
}

#ifdef __wasi__ /* not when the probe builds this for another system */
#include <wasi/api.h>

int __main_argc_argv(int, char **);

__attribute__((weak)) int __main_void(void) {
  __wasi_size_t argc, size;
  char **argv, *buf, *name;

  if (__wasi_args_sizes_get(&argc, &size) != 0)
    return 1;
  argv = malloc((argc + 1) * sizeof *argv);
  buf = malloc(size ? size : 1);
  if (!argv || !buf || __wasi_args_get((uint8_t **)argv, (uint8_t *)buf) != 0)
    return 1;
  argv[argc] = 0;
  if (argc > 0 && (name = getenv("KR_ARGV0")) != 0)
    argv[0] = name;
  return __main_argc_argv(argc, argv);
}
#endif

void *kr__sbrk(intptr_t increment) {
  static char *brk, *limit;
  char *old;

  if (increment < 0)
    return (void *)-1; /* memory is never given back */
  if (brk == 0 || (uintptr_t)increment > (uintptr_t)(limit - brk)) {
    uintptr_t pages;
    char *more;

    if (increment == 0)
      return sbrk(0);
    if ((uintptr_t)increment > UINTPTR_MAX - 65535)
      return (void *)-1;
    pages = ((uintptr_t)increment + 65535) & ~(uintptr_t)65535;
    if ((more = sbrk(pages)) == (char *)-1)
      return (void *)-1;
    if (more != limit) /* not next to what was left: start afresh */
      brk = more;
    limit = more + pages;
  }
  old = brk;
  brk += increment;
  return old;
}

off_t kr__lseek(int fd, off_t offset, int whence) {
  off_t base = 0, here;

  if (whence == SEEK_CUR || whence == SEEK_END) {
    if ((here = lseek(fd, 0, SEEK_CUR)) < 0)
      return -1;
    base = here;
    if (whence == SEEK_END) {
      if ((base = lseek(fd, 0, SEEK_END)) < 0)
        return -1;
      lseek(fd, here, SEEK_SET); /* back, until the seek is known good */
    }
  } else if (whence != SEEK_SET) {
    errno = EINVAL;
    return -1;
  }
  if (base + offset < 0) {
    errno = EINVAL;
    return -1;
  }
  return lseek(fd, base + offset, SEEK_SET);
}
`;

/**
 * Functions of the C library that the book has its readers write their
 * own versions of, and the header that declares each.
 *
 * On Linux a program's own definition quietly took the library's place.
 * Here it can't: a different signature from the header's is an error (the
 * book's \`char *strdup(char *)\`, its three-argument qsort), and a second
 * malloc or calloc is a duplicate symbol. So when a program defines one of
 * these, its version is given another name behind its back.
 */
const REDEFINABLE: Record<string, string> = {
  // <stdlib.h>
  malloc: 'stdlib.h',
  calloc: 'stdlib.h',
  realloc: 'stdlib.h',
  free: 'stdlib.h',
  qsort: 'stdlib.h',
  bsearch: 'stdlib.h',
  atoi: 'stdlib.h',
  atof: 'stdlib.h',
  atol: 'stdlib.h',
  // <string.h>
  strdup: 'string.h',
  strcpy: 'string.h',
  strncpy: 'string.h',
  strcat: 'string.h',
  strncat: 'string.h',
  strcmp: 'string.h',
  strncmp: 'string.h',
  strlen: 'string.h',
  strchr: 'string.h',
  strrchr: 'string.h',
  strstr: 'string.h',
};

/** Whether C source defines (not just declares or calls) a function. */
export function definesFunction(source: string, name: string): boolean {
  // Comments and string literals can hold anything, braces included.
  const code = source
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/.*$/gm, ' ')
    .replace(/"(?:[^"\\\n]|\\.)*"/g, '""')
    .replace(/'(?:[^'\\\n]|\\.)*'/g, "''");
  const mention = new RegExp(`(?<![\\w.>])${name}\\s*\\(`, 'g');

  for (let match; (match = mention.exec(code));) {
    // From the opening parenthesis to its partner, then what follows: a
    // definition has a body there.
    let depth = 1;
    let i = mention.lastIndex;

    for (; i < code.length && depth > 0; i++) {
      if (code[i] === '(') depth++;
      else if (code[i] === ')') depth--;
    }

    if (depth === 0 && /^\s*\{/.test(code.slice(i))) {
      return true;
    }
  }

  return false;
}

/** Whether C source mentions a function just before a parenthesis. */
const calls = (source: string, name: string): boolean =>
  new RegExp(`(?<![\\w.>])${name}\\s*\\(`).test(source);

/**
 * What to put in front of a program so it compiles as it would have on
 * Linux, or null if it needs nothing (most programs).
 *
 * For each library function the program defines itself, the header is read
 * first, under the library's name, and then the name is pointed at the
 * program's own: its definition and every call it makes use that from then
 * on, while the library keeps its own for its own use.
 */
export function prelude(source: string): string | null {
  const lines: string[] = [];

  for (const [name, header] of Object.entries(REDEFINABLE)) {
    if (definesFunction(source, name)) {
      lines.push(`#include <${header}>`, `#define ${name} kr__${name}`);
    }
  }

  // Called, not defined: see STARTUP_SOURCE.
  if (calls(source, 'sbrk')) {
    lines.push('#define sbrk kr__sbrk');
  }
  if (calls(source, 'lseek')) {
    // The header first, as it makes lseek a macro of its own.
    lines.push(
      '#include <unistd.h>',
      '#undef lseek',
      'off_t kr__lseek(int, off_t, int);',
      '#define lseek kr__lseek',
    );
  }

  return lines.length > 0 ? `${lines.join('\n')}\n` : null;
}

/** Where a program's prelude goes, when it has one. */
export const preludeFile = (dir: string) => `${dir}/kr_prelude.h`;

/**
 * clang's arguments to compile `dir`/main.c into `dir`/main.wasm.
 * `withPrelude` when `preludeFile(dir)` has been written.
 */
export function compileArgs(dir: string, withPrelude = false): string[] {
  return [
    '-Wall',
    '-std=c17',
    // The default stack is 64 KB, which ordinary recursion overflows.
    '-Wl,-z,stack-size=8388608',
    // Stop a program that indexes past the end of an array or follows a
    // null pointer, where it would otherwise carry on, often with the right
    // answer. The checks trap, as the full sanitizers' libraries don't
    // exist here; an overrun through a pointer isn't caught.
    '-fsanitize=bounds,null',
    '-fsanitize-trap=bounds,null',
    ...(withPrelude ? ['-include', preludeFile(dir)] : []),
    `${dir}/main.c`,
    STARTUP_FILE,
    '-o',
    `${dir}/main.wasm`,
    '-lm',
  ];
}

/**
 * The name a test's program runs under. Wasmer's command names can't hold a
 * path, so "./main" and "/usr/local/bin/upper" run as "main" and "upper",
 * and `runEnv` gets the whole of it to the program.
 */
export function commandName(test: ExerciseTestCaseSource): string {
  return (test.program ?? DEFAULT_PROGRAM).split('/').pop() || 'main';
}

/**
 * The environment a test's program runs in: its name, when that's a path,
 * for the startup file to put in argv[0].
 */
export function runEnv(test: ExerciseTestCaseSource): Record<string, string> {
  return test.program?.includes('/') ? { KR_ARGV0: test.program } : {};
}
