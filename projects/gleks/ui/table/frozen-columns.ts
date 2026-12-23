/** The edge a column stays at while the rest scrolls, or `false`. */
export type GogColumnFrozen = 'start' | 'end' | false;

/** The bare attribute and `true` are `'start'`. */
export function frozenAttribute(value: unknown): GogColumnFrozen {
  if (value === 'end') return 'end';
  return value == null || value === false || value === 'false' ? false : 'start';
}

/** Where one cell of every row is held. */
export interface GogTablePin {
  readonly classes: string;
  readonly start: string | null;
  readonly end: string | null;
}

/** What was measured: the cells of one row, and the room they are seen in. */
export interface GogTableRoom {
  readonly widths: readonly number[];
  readonly room: number;
}

export interface GogTablePins {
  /** By the cell's place in its row; empty when nothing is held. */
  readonly cells: readonly (GogTablePin | null)[];
  /** What the held cells cover on each side, in px. */
  readonly start: number;
  readonly end: number;
}

export const NO_PINS: GogTablePins = { cells: [], start: 0, end: 0 };

/** The columns held at the start, then the rest, then the ones held at the end. */
export function frozenLast<C>(columns: readonly C[], edgeOf: (column: C) => GogColumnFrozen): C[] {
  return (['start', false, 'end'] as const).flatMap((edge) =>
    columns.filter((column) => edgeOf(column) === edge),
  );
}

/**
 * Each held cell's distance from its edge: the widths of the held cells before it. Nothing is held
 * where that would leave less than half of the room to the other columns, which on a phone would
 * then be out of reach.
 */
export function pinCells(
  edges: readonly GogColumnFrozen[],
  { widths, room }: GogTableRoom,
): GogTablePins {
  // Measured before the columns changed; the next measurement is on its way.
  if (widths.length !== edges.length) return NO_PINS;
  const sum = (edge: GogColumnFrozen) =>
    widths.reduce((total, width, index) => (edges[index] === edge ? total + width : total), 0);
  const start = sum('start');
  const end = sum('end');
  if (start + end > room / 2) return NO_PINS;

  const lastStart = edges.lastIndexOf('start');
  const firstEnd = edges.indexOf('end');
  let fromStart = 0;
  let fromEnd = end;
  const cells = edges.map((edge, index): GogTablePin | null => {
    if (!edge) return null;
    const classes = ['gog-table__cell--frozen'];
    if (index === lastStart) classes.push('gog-table__cell--frozen-start-edge');
    if (index === firstEnd) classes.push('gog-table__cell--frozen-end-edge');
    if (edge === 'end') fromEnd -= widths[index];
    const pin = {
      classes: classes.join(' '),
      start: edge === 'start' ? `${fromStart}px` : null,
      end: edge === 'end' ? `${fromEnd}px` : null,
    };
    if (edge === 'start') fromStart += widths[index];
    return pin;
  });
  return { cells, start, end };
}
