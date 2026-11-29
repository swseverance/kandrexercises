/**
 * Formats C the way the reference solutions are formatted, in the browser:
 * clang-format compiled to WebAssembly, about 1 MB to download, fetched the
 * first time it's asked for.
 */

/**
 * The same settings as the repository's .clang-format, which formats the
 * reference solutions (code-formatter.spec.ts checks the two agree).
 */
export const CLANG_FORMAT_STYLE: Record<string, string> = {
  BasedOnStyle: 'LLVM',
  SortIncludes: 'Never',
  AllowShortFunctionsOnASingleLine: 'None',
  AlignEscapedNewlines: 'Left',
};

const STYLE = `{${Object.entries(CLANG_FORMAT_STYLE)
  .map(([key, value]) => `${key}: ${value}`)
  .join(', ')}}`;

/** Where the build puts the formatter (see angular.json). */
const WASM_URL = '/clang-format/clang-format.wasm';

type Formatter = typeof import('@wasm-fmt/clang-format/web');

let formatter: Promise<Formatter> | undefined;

/**
 * The code formatted. `wasm` is the formatter itself, for where it can't be
 * fetched (tests).
 */
export async function formatC(
  code: string,
  wasm: BufferSource | string = WASM_URL,
): Promise<string> {
  formatter ??= (async () => {
    const module = await import('@wasm-fmt/clang-format/web');
    await module.default(wasm);
    return module;
  })();
  // A failed download shouldn't be the answer to every later attempt.
  formatter.catch(() => (formatter = undefined));

  return (await formatter).format(code, 'main.c', STYLE);
}
