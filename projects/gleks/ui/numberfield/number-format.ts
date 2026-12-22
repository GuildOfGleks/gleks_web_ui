/** How a number is written, as `gog-numberfield`'s inputs describe it. */
export interface NumberFormatOptions {
  locale: string;
  currency?: string;
  fractionDigits?: number | { min?: number; max?: number };
  grouping: boolean;
  prefix: string;
  suffix: string;
}

export interface NumberText {
  /** The locale's decimal separator, which is the one `plain` writes. */
  readonly decimal: string;
  readonly maxFraction: number;
  /** With everything on: `1 234,50 ₴`. */
  format(value: number): string;
  /** To be edited: `1234,5`. */
  plain(value: number): string;
  /** Reads either, and what people paste; `null` when there is no number in it. */
  parse(text: string): number | null;
  /** To the digits that are shown. */
  round(value: number): number;
}

/** The most that every supported browser takes. With it nothing a caller passes in is cut. */
const ALL_DIGITS = 20;

export function numberText(options: NumberFormatOptions): NumberText {
  const { locale, currency, prefix, suffix } = options;
  const style: Intl.NumberFormatOptions = currency ? { style: 'currency', currency } : {};
  const own = new Intl.NumberFormat(locale, style).resolvedOptions();
  const digits = options.fractionDigits;
  const asked = typeof digits === 'number' ? { min: digits, max: digits } : (digits ?? {});
  const minimumFractionDigits =
    asked.min ?? Math.min(own.minimumFractionDigits ?? 0, asked.max ?? ALL_DIGITS);
  const maximumFractionDigits = Math.max(
    minimumFractionDigits,
    asked.max ?? (currency ? (own.maximumFractionDigits ?? 2) : ALL_DIGITS),
  );

  const formatter = new Intl.NumberFormat(locale, {
    ...style,
    minimumFractionDigits,
    maximumFractionDigits,
    useGrouping: options.grouping,
  });
  const latin = new Intl.NumberFormat('en-US', { useGrouping: false, maximumFractionDigits });
  const parts = new Intl.NumberFormat(locale).formatToParts(-12345.6);
  const decimal = parts.find(({ type }) => type === 'decimal')?.value ?? '.';
  const group = parts.find(({ type }) => type === 'group')?.value ?? '';
  const ownDigits = new Intl.NumberFormat(locale, { useGrouping: false }).format(9876543210);

  /** The locale's digits and signs as `0`-`9`, `-` and, where it is neither `.` nor `,`, `.`. */
  const toLatin = (text: string): string =>
    Array.from(text, (char) => {
      const digit = ownDigits.indexOf(char);
      if (digit !== -1) return String(9 - digit);
      if (char === '\u2212') return '-';
      return char === decimal && char !== ',' ? '.' : char;
    }).join('');

  return {
    decimal,
    maxFraction: maximumFractionDigits,
    format: (value) => prefix + formatter.format(value) + suffix,
    plain: (value) => latin.format(value).replace('.', decimal),
    round: (value) => Number(latin.format(value)),
    parse: (text) => {
      let bare = text.trim();
      if (prefix.trim() && bare.startsWith(prefix.trim())) bare = bare.slice(prefix.trim().length);
      if (suffix.trim() && bare.endsWith(suffix.trim()))
        bare = bare.slice(0, -suffix.trim().length);
      // A word goes with the full stop that shortens it, or `Rs.500` would be a half.
      bare = toLatin(bare).replace(/\p{L}+\.?/gu, '');
      const negative = /^\D*-/.test(bare);
      bare = bare.replace(/[^\d.,]/g, '');
      if (!/\d/.test(bare)) return null;

      const separators = bare.replace(/\d/g, '');
      const last = Math.max(bare.lastIndexOf('.'), bare.lastIndexOf(','));
      const whole = last === -1 ? bare : bare.slice(0, last);
      const rest = last === -1 ? '' : bare.slice(last + 1);
      // `1.234.567`, and `1,234` where a comma is what groups thousands. Anything else that ends in
      // a separator and digits is a fraction, whichever of the two signs it was written with.
      const grouped =
        separators.length > 1
          ? new Set(separators).size === 1
          : separators === group && /^\d{1,3}$/.test(whole) && rest.length === 3;
      const value = Number(
        grouped ? bare.replace(/\D/g, '') : `${whole.replace(/\D/g, '') || '0'}.${rest || '0'}`,
      );
      return negative && value !== 0 ? -value : value;
    },
  };
}

/** `a + b` without the dust of binary fractions: `0.1 + 0.2` is `0.3`. */
export function addDecimals(a: number, b: number): number {
  const places = Math.max(decimalPlaces(a), decimalPlaces(b));
  return Number((a + b).toFixed(Math.min(places, 100)));
}

function decimalPlaces(value: number): number {
  const [mantissa, exponent = '0'] = String(value).split('e');
  return Math.max(0, (mantissa.split('.')[1] ?? '').length - Number(exponent));
}
