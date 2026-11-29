import { random } from '../utils';

/**
 * A model of C declarators for the dcl and undcl exercises (5-18 to 5-20).
 * It builds a declaration from the inside out, so it can write the same
 * declaration both ways, as C and as words, without parsing either. The
 * suite checks each main.c agrees with it.
 */

type Random = ReturnType<typeof random>;

/** One step outwards from the name: what the thing so far is. */
export type Modifier =
  | { kind: 'pointer' }
  | { kind: 'array'; size: string }
  /** `params` only where the exercise handles them (5-20). */
  | { kind: 'function'; params: Parameter[] };

export type Parameter = { type: string; name: string; modifiers: Modifier[] };

const TYPES = ['int', 'char', 'void', 'double'];
const NAMES = ['x', 'p', 'fn', 'tab', 'a1', 'argv'];

/**
 * The declarator as C writes it, with parentheses only where they're
 * needed: around a pointer that an array or function is applied to.
 */
export function declarator(name: string, modifiers: Modifier[]): string {
  let text = name;
  let pointer = false;

  for (const modifier of modifiers) {
    if (modifier.kind === 'pointer') {
      text = `*${text}`;
      pointer = true;
      continue;
    }
    if (pointer) text = `(${text})`;
    text +=
      modifier.kind === 'array'
        ? `[${modifier.size}]`
        : `(${modifier.params.map(parameter).join(', ')})`;
    pointer = false;
  }

  return text;
}

/** A parameter as C writes it: its type, then its declarator if it has one. */
const parameter = ({ type, name, modifiers }: Parameter): string =>
  `${type} ${declarator(name, modifiers)}`.trim();

/** The modifiers in words, as dcl prints them, ending with the type. */
export function words(modifiers: Modifier[], type: string): string {
  return [
    ...modifiers.map((modifier) =>
      modifier.kind === 'pointer'
        ? 'pointer to'
        : modifier.kind === 'array'
          ? `array[${modifier.size}] of`
          : modifier.params.length === 0
            ? 'function returning'
            : `function taking (${modifier.params
                .map((p) => words(p.modifiers, p.type))
                .join(', ')}) returning`,
    ),
    type,
  ].join(' ');
}

/** What dcl prints for a declaration: `name:  words`. */
export const described = (
  name: string,
  modifiers: Modifier[],
  type: string,
): string => `${name}:  ${words(modifiers, type)}\n`;

/**
 * Up to `max` random modifiers that make a declaration C allows: no array
 * of functions, and no function returning an array or a function.
 */
export function randomModifiers(
  r: Random,
  max: number,
  options: { parameters?: boolean; qualifiers?: boolean } = {},
): Modifier[] {
  const modifiers: Modifier[] = [];
  const count = r.between(0, max);

  for (let i = 0; i < count; i++) {
    const last = modifiers.at(-1)?.kind ?? 'pointer';
    const kind =
      last === 'function'
        ? 'pointer'
        : r.pick(
            last === 'array'
              ? (['pointer', 'pointer', 'array'] as const)
              : (['pointer', 'pointer', 'array', 'function'] as const),
          );

    modifiers.push(
      kind === 'pointer'
        ? { kind }
        : kind === 'array'
          ? { kind, size: r.pick(['', '', '3', '13', '100']) }
          : {
              kind,
              params: options.parameters
                ? Array.from({ length: r.below(3) }, () =>
                    randomParameter(r, options),
                  )
                : [],
            },
    );
  }

  return modifiers;
}

/** A parameter: a type, and a short declarator whose name may be left out. */
function randomParameter(
  r: Random,
  options: { parameters?: boolean; qualifiers?: boolean },
): Parameter {
  const named = r.oneIn(2);
  let modifiers = randomModifiers(r, 2, { qualifiers: options.qualifiers });

  // With no name, a function's parentheses straight after the type would
  // read as the parameter list's own, so start with a pointer or an array.
  if (!named && modifiers[0]?.kind === 'function') modifiers = [];

  return {
    type: randomType(r, options.qualifiers),
    name: named ? r.pick(NAMES) : '',
    modifiers,
  };
}

/** A data type, sometimes with const or volatile in front. */
export function randomType(r: Random, qualifiers = false): string {
  const qualifier = qualifiers
    ? r.pick(['', '', '', 'const ', 'volatile ', 'const volatile '])
    : '';

  return qualifier + r.pick(TYPES);
}

export const randomName = (r: Random): string => r.pick(NAMES);

/**
 * The same declaration with the blanks between its tokens changed: none
 * where C needs none, sometimes several, sometimes a tab. `()` and `[n]`
 * are left whole, as dcl reads each as one token.
 */
export function respaced(r: Random, text: string): string {
  const tokens = text.match(/\(\)|\[[^\]]*\]|[()*,]|\w+/g) ?? [];

  return tokens
    .map((token, i) => {
      const next = tokens[i + 1];
      if (next === undefined) return token;
      // Two words in a row need something between them.
      const needed = /\w$/.test(token) && /^\w/.test(next);
      return (
        token + (needed ? r.pick([' ', '  ', '\t']) : r.pick(['', '', ' ']))
      );
    })
    .join('');
}
