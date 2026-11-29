import { commandName, definesFunction, prelude, runEnv } from './toolchain';

describe('definesFunction', () => {
  it('finds a definition', () => {
    expect(
      definesFunction('char *strdup(char *s) {\n  return s;\n}\n', 'strdup'),
    ).toBe(true);
  });

  it("isn't fooled by a declaration or a call", () => {
    const source =
      'char *strdup(char *);\nint main() { p = strdup(w); return 0; }\n';

    expect(definesFunction(source, 'strdup')).toBe(false);
  });

  it('finds one whose parameters hold parentheses', () => {
    expect(
      definesFunction(
        'void qsort(void *v[], int l, int r, int (*comp)(void *, void *))\n{\n}\n',
        'qsort',
      ),
    ).toBe(true);
  });

  it("isn't fooled by a call followed by a block", () => {
    // `if (strlen(s)) {`: the brace follows the if's parenthesis, not the call's.
    expect(definesFunction('if (strlen(s)) { n++; }', 'strlen')).toBe(false);
    expect(definesFunction('while (free(p), q) {}', 'free')).toBe(false);
  });

  it("isn't fooled by a longer name, a member, a comment or a string", () => {
    expect(definesFunction('void kr_free(void *p) {}', 'free')).toBe(false);
    expect(definesFunction('void myfree(void *p) {}', 'free')).toBe(false);
    expect(definesFunction('x = a.free(p) {', 'free')).toBe(false);
    expect(definesFunction('/* void free(void *p) { */', 'free')).toBe(false);
    expect(definesFunction('// void free(void *p) {', 'free')).toBe(false);
    expect(definesFunction('s = "void free(void *p) {";', 'free')).toBe(false);
  });
});

describe('prelude', () => {
  it('is nothing for a program that defines no library function', () => {
    expect(
      prelude(
        '#include <stdio.h>\nint main() { printf("hi\\n"); return 0; }\n',
      ),
    ).toBeNull();
  });

  it('renames a library function the program defines, after reading its header', () => {
    expect(prelude('char *strdup(char *s) { return s; }\n')).toBe(
      '#include <string.h>\n#define strdup kr__strdup\n',
    );
  });

  it('handles several at once', () => {
    const before = prelude(
      'void *malloc(unsigned n) { return 0; }\nvoid free(void *p) {}\n',
    );

    expect(before).toContain('#define malloc kr__malloc\n');
    expect(before).toContain('#define free kr__free\n');
  });

  it('gives a program that calls sbrk the one that works here', () => {
    expect(prelude('char *sbrk(int);\ncp = sbrk(nu * sizeof(Header));\n')).toBe(
      '#define sbrk kr__sbrk\n',
    );
  });
});

describe('prelude for system calls', () => {
  it('gives a program that calls lseek the one that works here', () => {
    expect(
      prelude('if (lseek(fp->fd, offset, origin) < 0) return -1;\n'),
    ).toContain('#define lseek kr__lseek\n');
  });

  it('leaves a program that only names it in a comment alone', () => {
    // Not perfect: a mention before a parenthesis counts. A plain mention doesn't.
    expect(prelude('/* like lseek, but for a FILE */\nint x;\n')).toBeNull();
  });
});

describe('commandName', () => {
  it('is the last part of the program name, main by default', () => {
    expect(commandName({ id: 'a', expectedStdout: '' })).toBe('main');
    expect(
      commandName({ id: 'a', expectedStdout: '', program: '/usr/bin/upper' }),
    ).toBe('upper');
  });
});

describe('runEnv', () => {
  it('carries a program name that is a path, and nothing otherwise', () => {
    expect(runEnv({ id: 'a', expectedStdout: '' })).toEqual({});
    expect(runEnv({ id: 'a', expectedStdout: '', program: 'upper' })).toEqual(
      {},
    );
    expect(
      runEnv({ id: 'a', expectedStdout: '', program: '/usr/bin/upper' }),
    ).toEqual({ KR_ARGV0: '/usr/bin/upper' });
  });
});
