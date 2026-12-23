/** Column widths in px, by the column's `field`. */
export type GogColumnWidths = Readonly<Record<string, number>>;

/**
 * Who pays for a wider column: `'expand'` grows the table and leaves the other columns alone,
 * `'fit'` takes it from the next column and keeps the table's width.
 */
export type GogTableResizeMode = 'expand' | 'fit';

/** The narrowest a column goes without a `minWidth`: its padding and a couple of letters. */
export const MIN_COLUMN_WIDTH = 48;
/** The widest without a `maxWidth`. Finite, as a focusable separator has to state its range. */
export const MAX_COLUMN_WIDTH = 4000;

/** One column as the arithmetic sees it. */
export interface GogMeasuredColumn {
  field: string;
  width: number;
  min: number;
  max: number;
}

export const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/**
 * Every column's width after the one at `index` changes by `delta` px. All of them and not only
 * the changed one: under `table-layout: fixed`, a column with no stated width absorbs whatever the
 * others leave, so one left out would move as well.
 */
export function resizeColumns(
  columns: readonly GogMeasuredColumn[],
  index: number,
  delta: number,
  mode: GogTableResizeMode,
): Record<string, number> {
  const widths = Object.fromEntries(columns.map(({ field, width }) => [field, Math.round(width)]));
  const column = columns[index];
  const next = columns[index + 1];
  if (!column || (mode === 'fit' && !next)) return widths;

  const start = widths[column.field];
  if (mode === 'expand') {
    widths[column.field] = Math.round(clamp(start + delta, column.min, column.max));
    return widths;
  }

  const nextStart = widths[next.field];
  const grow = Math.min(column.max - start, nextStart - next.min);
  const shrink = Math.min(start - column.min, next.max - nextStart);
  // A column already outside its own limits gives no room that way, rather than jumping inside them.
  const change = Math.round(clamp(delta, -Math.max(0, shrink), Math.max(0, grow)));
  widths[column.field] = start + change;
  widths[next.field] = nextStart - change;
  return widths;
}
