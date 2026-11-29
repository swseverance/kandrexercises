import { readFileSync } from 'node:fs';
import { CLANG_FORMAT_STYLE, formatC } from './code-formatter';

describe('formatC', () => {
  const wasm = readFileSync(
    'node_modules/@wasm-fmt/clang-format/clang-format.wasm',
  );

  it('formats C as the reference solutions are', async () => {
    expect(
      await formatC(
        '#include <stdio.h>\n#include <ctype.h>\nint main(){printf("hi\\n");return 0;}\nint f(void) { return 1; }\n',
        wasm,
      ),
    ).toBe(
      '#include <stdio.h>\n#include <ctype.h>\nint main() {\n  printf("hi\\n");\n  return 0;\n}\nint f(void) {\n  return 1;\n}\n',
    );
  });

  it("formats what it can of code that isn't valid C", async () => {
    expect(await formatC('int main( {\n', wasm)).toBe('int main( {\n');
  });

  it('uses the settings of .clang-format', () => {
    const settings = Object.fromEntries(
      readFileSync('.clang-format', 'utf8')
        .split('\n')
        .filter((line) => line && !line.startsWith('#'))
        .map((line) => line.split(': ')),
    );

    expect(CLANG_FORMAT_STYLE).toEqual(settings);
  });
});
