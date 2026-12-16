import { addDecimals, type NumberFormatOptions, numberText } from './number-format';

const make = (locale: string, options: Partial<NumberFormatOptions> = {}) =>
  numberText({ locale, grouping: true, prefix: '', suffix: '', ...options });
/** Whichever spaces this ICU writes. */
const spaced = (text: string) => text.replace(/\s/g, ' ');

describe('numberText', () => {
  it('writes a number as the locale does, and plainly', () => {
    const uk = make('uk-UA', { currency: 'UAH' });
    expect(spaced(uk.format(1234.5))).toBe('1 234,50 ₴');
    expect(uk.plain(1234.5)).toBe('1234,5');
    expect(make('en-US', { currency: 'USD' }).format(-1234.5)).toBe('-$1,234.50');
    expect(make('en-US', { currency: 'JPY' }).format(1234.5)).toBe('¥1,235');
    expect(make('en-US', { prefix: '~', suffix: ' kg' }).format(1234)).toBe('~1,234 kg');
    expect(make('en-US', { grouping: false }).format(1234)).toBe('1234');
  });

  it('shows every digit unless told how many', () => {
    expect(make('en-US').format(0.1234567)).toBe('0.1234567');
    expect(make('en-US', { fractionDigits: 2 }).format(1)).toBe('1.00');
    expect(make('en-US', { fractionDigits: { max: 2 } }).format(1.239)).toBe('1.24');
    expect(make('en-US', { fractionDigits: { min: 1 } }).format(1)).toBe('1.0');
    expect(make('en-US', { currency: 'USD', fractionDigits: { max: 0 } }).format(1.2)).toBe('$1');
    expect(make('en-US', { currency: 'USD', fractionDigits: { min: 3 } }).format(1)).toBe('$1.000');
  });

  it('reads back what it writes', () => {
    for (const locale of [
      'en-US',
      'de-DE',
      'uk-UA',
      'fr-CH',
      'de-CH',
      'en-IN',
      'sv-SE',
      'ar-EG',
      'fa-IR',
    ]) {
      for (const options of [{}, { currency: 'EUR' }, { prefix: 'no. ', suffix: ' m2' }]) {
        const number = make(locale, options);
        for (const value of [0, 5, -5, 1234, 1234.5, -1234567.25]) {
          expect(number.parse(number.format(value)), `${locale} ${number.format(value)}`).toBe(
            value,
          );
          expect(number.parse(number.plain(value)), `${locale} ${number.plain(value)}`).toBe(value);
        }
      }
    }
  });

  it('reads what people paste', () => {
    const en = make('en-US');
    const de = make('de-DE');
    const cases: [ReturnType<typeof make>, string, number | null][] = [
      [en, '1,234.50', 1234.5],
      [en, '1.234,50', 1234.5],
      [en, '1,234', 1234],
      [en, '1,5', 1.5],
      [en, '1.234', 1.234],
      [en, '1,234,567', 1234567],
      [de, '1.234', 1234],
      [de, '1,234', 1.234],
      [de, '1.5', 1.5],
      [en, ' \u2212 12 ', -12],
      [en, '.5', 0.5],
      [en, 'Rs.500', 500],
      [en, '1 234,50 kr.', 1234.5],
      [en, '-', null],
      [en, 'abc', null],
      [en, '', null],
    ];
    for (const [number, text, value] of cases) expect(number.parse(text), text).toBe(value);
  });

  it('adds without binary dust', () => {
    expect(addDecimals(0.1, 0.2)).toBe(0.3);
    expect(addDecimals(1e-7, 1e-7)).toBe(2e-7);
    expect(addDecimals(99, 1)).toBe(100);
  });
});
