/*
 * The arithmetic of a round chart: how much of the turn each value takes, and the shape of its slice in a square of
 * `SIDE` by `SIDE`. From twelve o'clock, clockwise, in RTL as well: a clock is not mirrored either.
 */

export const SIDE = 100;
/** Short of the edge, for the slice under the pointer to grow into. */
const RADIUS = 48;
const HOLE = 30;

export interface ChartSlice {
  readonly row: number;
  readonly value: number;
  /** Of the turn, from 0 to 1. */
  readonly from: number;
  readonly share: number;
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

export interface ChartSpot {
  readonly x: number;
  readonly y: number;
}

function spot(turn: number, radius: number): ChartSpot {
  const angle = turn * 2 * Math.PI;
  return {
    x: +(SIDE / 2 + radius * Math.sin(angle)).toFixed(3),
    y: +(SIDE / 2 - radius * Math.cos(angle)).toFixed(3),
  };
}

const text = ({ x, y }: ChartSpot): string => `${x} ${y}`;

export function slicePath({ from, share }: ChartSlice, hollow: boolean): string {
  const hole = hollow ? HOLE : 0;
  const to = from + share;
  // In two halves: an arc from a place to itself is none.
  const middle = from + share / 2;
  const arc = (radius: number, sweep: 0 | 1, ends: readonly number[]): string =>
    ends.map((end) => `A${radius} ${radius} 0 0 ${sweep} ${text(spot(end, radius))}`).join('');
  const outer = `M${text(spot(from, RADIUS))}${arc(RADIUS, 1, [middle, to])}`;
  if (share > 0.99999) {
    return hole ? `${outer}ZM${text(spot(to, hole))}${arc(hole, 0, [middle, from])}Z` : `${outer}Z`;
  }
  return hole
    ? `${outer}L${text(spot(to, hole))}${arc(hole, 0, [middle, from])}Z`
    : `${outer}L${SIDE / 2} ${SIDE / 2}Z`;
}

/** The middle of a slice, where its tooltip points. */
export function middleOf({ from, share }: ChartSlice, hollow: boolean): ChartSpot {
  return spot(from + share / 2, hollow ? (RADIUS + HOLE) / 2 : RADIUS * 0.62);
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
