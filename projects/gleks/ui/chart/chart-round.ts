/*
 * The arithmetic of a round chart: how much of the turn each value takes, and the shape of its slice in a square of
 * `SIDE` by `SIDE`. From twelve o'clock, clockwise, in RTL as well: a clock is not mirrored either.
 */

export const SIDE = 100;
/** Short of the edge, for the slice under the pointer to grow into. */
export const RADIUS = 48;
const HOLE = 30;

export interface ChartSlice {
  readonly row: number;
  readonly value: number;
  /** Of the turn, from 0 to 1. */
  readonly from: number;
  readonly share: number;
  /** Of the way to the edge. A part of a whole goes all of it. */
  readonly reach?: number;
}

/** A missing value, a zero and one below zero have no slice: there is no part of a whole to draw. */
export function slicesOf(values: readonly (number | null)[]): {
  total: number;
  slices: ChartSlice[];
} {
  let total = 0;
  for (const value of values) if (value !== null && value > 0) total += value;
  const slices: ChartSlice[] = [];
  let sum = 0;
  values.forEach((value, row) => {
    if (value === null || value <= 0) return;
    slices.push({ row, value, from: sum / total, share: value / total });
    sum += value;
  });
  // Without the tail binary fractions leave.
  return { total: Number(total.toPrecision(12)), slices };
}

/**
 * A slice for each row, all of the same turn. The value is the area: by the radius, twice as much would look four times as
 * much. A row with nothing to draw keeps its place.
 */
export function wedgesOf(values: readonly (number | null)[]): readonly ChartSlice[] {
  const most = Math.max(0, ...values.map((value) => value ?? 0));
  if (most === 0) return [];
  const share = 1 / values.length;
  return values.map((value, row) => ({
    row,
    value: value ?? 0,
    from: row * share,
    share,
    reach: Math.sqrt(Math.max(0, value ?? 0) / most),
  }));
}

/** Where a press is on the clock, from 0 to 1, and how far from the middle, in the units of `SIDE`. */
export function turnAt(box: DOMRect, x: number, y: number): { turn: number; away: number } {
  const [dx, dy] = [x - box.left - box.width / 2, y - box.top - box.height / 2];
  const turn = Math.atan2(dx, -dy) / (2 * Math.PI);
  return {
    turn: turn < 0 ? turn + 1 : turn,
    away: (Math.hypot(dx, dy) * SIDE) / Math.min(box.width, box.height),
  };
}

export interface ChartSpot {
  readonly x: number;
  readonly y: number;
}

export function spot(turn: number, radius: number): ChartSpot {
  const angle = turn * 2 * Math.PI;
  return {
    x: +(SIDE / 2 + radius * Math.sin(angle)).toFixed(3),
    y: +(SIDE / 2 - radius * Math.cos(angle)).toFixed(3),
  };
}

const text = ({ x, y }: ChartSpot): string => `${x} ${y}`;

export function slicePath({ from, share, reach = 1 }: ChartSlice, hollow: boolean): string {
  if (reach === 0) return '';
  const edge = +(RADIUS * reach).toFixed(3);
  const hole = hollow ? HOLE : 0;
  const to = from + share;
  // In two halves: an arc from a place to itself is none.
  const middle = from + share / 2;
  const arc = (radius: number, sweep: 0 | 1, ends: readonly number[]): string =>
    ends.map((end) => `A${radius} ${radius} 0 0 ${sweep} ${text(spot(end, radius))}`).join('');
  const outer = `M${text(spot(from, edge))}${arc(edge, 1, [middle, to])}`;
  if (share > 0.99999) {
    return hole ? `${outer}ZM${text(spot(to, hole))}${arc(hole, 0, [middle, from])}Z` : `${outer}Z`;
  }
  return hole
    ? `${outer}L${text(spot(to, hole))}${arc(hole, 0, [middle, from])}Z`
    : `${outer}L${SIDE / 2} ${SIDE / 2}Z`;
}

/** The middle of a slice, where its tooltip points. */
export function middleOf({ from, share, reach = 1 }: ChartSlice, hollow: boolean): ChartSpot {
  return spot(from + share / 2, hollow ? (RADIUS + HOLE) / 2 : RADIUS * reach * 0.62);
}

/**
 * The theme's colour for a slice, by its place in the order.
 *
 * The last slice is beside the first. Of the eight colours only the seventh is too near to the first for that, so
 * seven slices go without the sixth and end with the eighth. `check:chart-palette` holds it.
 */
export function sliceColor(index: number, count: number, palette: number): number {
  return (index % palette) + (count === 7 && index > 4 ? 2 : 1);
}
