/** What a pick stands for: a day, a whole month or a whole year. */
export type GogDatePrecision = 'day' | 'month' | 'year';

/** Midnight on the first day of `date`'s month or year, or of `date` itself. */
export function floorTo(date: Date, precision: GogDatePrecision): Date {
  return new Date(
    date.getFullYear(),
    precision === 'year' ? 0 : date.getMonth(),
    precision === 'day' ? date.getDate() : 1,
  );
}

/** The first year of `date`'s decade. */
export function decadeOf(date: Date): number {
  return Math.floor(date.getFullYear() / 10) * 10;
}

/**
 * A day pattern without its day, so an app's one `format` serves a month field too: the order of
 * month and year and what stands between them are kept (`MM/dd/yyyy` gives `MM/yyyy`).
 */
export function formatWithout(pattern: string, precision: GogDatePrecision): string {
  if (precision === 'day') return pattern;
  if (precision === 'year') return 'yyyy';
  const separator = pattern.match(/[^A-Za-z\s]+/)?.[0] ?? '.';
  const year = pattern.indexOf('yyyy');
  return year >= 0 && year < pattern.indexOf('MM') ? `yyyy${separator}MM` : `MM${separator}yyyy`;
}
