/** A column's own `width` and `minWidth`, as the app wrote them. */
export interface GogColumnSizes {
  readonly width: string;
  readonly minWidth: string;
}

const isShare = (length: string) => length.trim().endsWith('%');

/** A column's `width`, no less than its `minWidth`. A `%` cannot go in `max()` on a `<col>`. */
export function boundedColumnWidth({ width, minWidth }: GogColumnSizes): string | null {
  if (!width) return null;
  return minWidth && !isShare(width) && !isShare(minWidth) ? `max(${width}, ${minWidth})` : width;
}

/**
 * The narrowest the table goes for every column to keep its `minWidth`; past that it scrolls. `null`
 * when no column has one. `lead` is what stands beside the columns: checkboxes, numbers, borders.
 *
 * `min-width` on a `<col>` does not do it: under `table-layout: fixed` Firefox and Safari ignore it
 * and Chrome gives the column less than it says. Columns with no `width` get equal parts of what
 * is left, so the widest minimum among them counts for each.
 */
export function tableMinWidth(
  columns: readonly GogColumnSizes[],
  lead: readonly string[],
): string | null {
  if (!columns.some(({ minWidth }) => minWidth)) return null;

  const shares = columns.filter(({ width }) => isShare(width));
  const unsized = columns.filter(({ width }) => !width);
  const parts = [
    ...lead,
    ...columns
      .filter(({ width }) => width && !isShare(width))
      .map((column) => boundedColumnWidth(column)!),
  ];
  const minimums = unsized.map(({ minWidth }) => minWidth).filter(Boolean);
  if (minimums.length) parts.push(`${unsized.length} * max(${minimums.join(', ')})`);

  // The columns above take what the ones in `%` leave of the table.
  const taken = shares.reduce((sum, { width }) => sum + parseFloat(width), 0);
  const rest = Number((1 - taken / 100).toFixed(4));
  const needs = shares
    .filter(({ width, minWidth }) => minWidth && parseFloat(width) > 0)
    .map(({ width, minWidth }) => `${minWidth} * ${100 / parseFloat(width)}`);
  if (parts.length && rest > 0) needs.push(`(${parts.join(' + ')}) / ${rest}`);
  return needs.length ? `max(${needs.join(', ')})` : null;
}
