/**
 * A model of one printf conversion, for the minprintf exercise (7-3): the
 * flags `-`, `+`, blank, `0` and `#`, a width and a precision, and the
 * conversions d i o x X u c s f e E g G. The suite checks main.c, which
 * hands each conversion to the C library, agrees with it.
 */

type Spec = {
  flags: string;
  width: number;
  /** null when the specification gives none. */
  precision: number | null;
  conversion: string;
};

const SPEC = /^%([-+ 0#]*)(\d*)(?:\.(\d*))?([a-zA-Z%])/;

function parse(text: string): Spec {
  const [, flags, width, precision, conversion] = SPEC.exec(text)!;

  return {
    flags,
    width: Number(width || 0),
    precision: precision === undefined ? null : Number(precision || 0),
    conversion,
  };
}

/** Pads `sign + prefix + digits` to the width, as the flags say. */
function pad(spec: Spec, sign: string, digits: string, zeros: boolean): string {
  const room = spec.width - sign.length - digits.length;

  if (room <= 0) return sign + digits;
  if (spec.flags.includes('-')) return sign + digits + ' '.repeat(room);
  if (zeros) return sign + '0'.repeat(room) + digits;
  return ' '.repeat(room) + sign + digits;
}

const signOf = (spec: Spec, negative: boolean): string =>
  negative
    ? '-'
    : spec.flags.includes('+')
      ? '+'
      : spec.flags.includes(' ')
        ? ' '
        : '';

function integer(spec: Spec, value: number): string {
  const { conversion, flags, precision } = spec;
  const signed = conversion === 'd' || conversion === 'i';
  const magnitude = signed ? Math.abs(value) : value >>> 0;
  let digits =
    conversion === 'o'
      ? magnitude.toString(8)
      : conversion === 'x'
        ? magnitude.toString(16)
        : conversion === 'X'
          ? magnitude.toString(16).toUpperCase()
          : String(magnitude);

  // A precision is the least number of digits; 0 of them print for zero.
  if (precision !== null) {
    digits = magnitude === 0 && precision === 0 ? '' : digits;
    digits = digits.padStart(precision, '0');
  }

  let prefix = '';
  if (flags.includes('#')) {
    if (conversion === 'o' && !digits.startsWith('0')) digits = `0${digits}`;
    if ((conversion === 'x' || conversion === 'X') && magnitude !== 0) {
      prefix = `0${conversion}`;
    }
  }

  // The 0 flag is ignored when there's a precision.
  return pad(
    spec,
    (signed ? signOf(spec, value < 0) : '') + prefix,
    digits,
    flags.includes('0') && precision === null,
  );
}

/** `mantissa e±dd`, with at least two exponent digits, as C prints it. */
function exponential(x: number, digits: number, upper: boolean): string {
  const [mantissa, exponent] = x.toExponential(digits).split('e');
  const e = Number(exponent);
  const text = `${mantissa}e${e < 0 ? '-' : '+'}${String(Math.abs(e)).padStart(2, '0')}`;

  return upper ? text.toUpperCase() : text;
}

function float(spec: Spec, value: number): string {
  const { conversion, flags } = spec;
  const alternate = flags.includes('#');
  const lower = conversion.toLowerCase();
  const magnitude = Math.abs(value);
  let precision = spec.precision ?? 6;
  let digits: string;

  if (lower === 'f') {
    digits = magnitude.toFixed(precision);
  } else if (lower === 'e') {
    digits = exponential(magnitude, precision, conversion === 'E');
  } else {
    // %g: the shorter of the two styles, at `precision` significant digits.
    if (precision === 0) precision = 1;
    const e =
      magnitude === 0
        ? 0
        : Number(magnitude.toExponential(precision - 1).split('e')[1]);

    digits =
      e >= -4 && e < precision
        ? magnitude.toFixed(precision - 1 - e)
        : exponential(magnitude, precision - 1, conversion === 'G');
    // Trailing zeros go, and the point with them, unless # keeps them.
    if (!alternate && digits.includes('.')) {
      digits = digits.replace(/\.?0+(?=$|[eE])/, '');
    }
  }

  // # keeps a decimal point even with no digits after it.
  if (alternate && !digits.includes('.')) {
    digits = digits.replace(/^(\d+)/, '$1.');
  }

  return pad(
    spec,
    signOf(spec, value < 0 || Object.is(value, -0)),
    digits,
    flags.includes('0'),
  );
}

/**
 * What printf prints for a format holding at most one conversion besides
 * `%%`, given that conversion's value as the exercise's input writes it.
 */
export function sprintf(format: string, value: string): string {
  let output = '';

  for (let i = 0; i < format.length; i++) {
    const match = format[i] === '%' ? SPEC.exec(format.slice(i)) : null;

    if (!match) {
      output += format[i];
      continue;
    }

    const spec = parse(match[0]);
    i += match[0].length - 1;

    if ('diouxX'.includes(spec.conversion)) {
      output += integer(spec, Number(value) | 0);
    } else if ('feEgG'.includes(spec.conversion)) {
      output += float(spec, Number(value));
    } else if (spec.conversion === 'c') {
      output += pad(spec, '', value[0] ?? '', false);
    } else if (spec.conversion === 's') {
      output += pad(
        spec,
        '',
        spec.precision === null ? value : value.slice(0, spec.precision),
        false,
      );
    } else {
      output += spec.conversion; // %%
    }
  }

  return output;
}
