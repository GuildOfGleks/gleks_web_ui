/*
 * The arithmetic of a chart, apart from the component and from what draws it: a scale with round numbers, and
 * where each bar stands on it. Places and sizes are fractions of the plot, never px.
 */

export interface ChartScale {
  readonly min: number;
  readonly max: number;
  readonly ticks: readonly number[];
}

/** Without the tail binary fractions leave: `0.1 * 3`. */
const clean = (value: number): number => Number(value.toPrecision(12));

function roundStep(raw: number): number {
  const power = 10 ** Math.floor(Math.log10(raw));
  const lead = raw / power;
  return (lead <= 1 ? 1 : lead <= 2 ? 2 : lead <= 5 ? 5 : 10) * power;
}

/**
 * A scale that holds zero and every value, with about `count` steps of 1, 2 or 5. Zero is always on it: the length
 * of a bar is what is read. Whole numbers get whole steps, since half a person is nothing.
 */
export function chartScale(values: Iterable<number>, count = 5): ChartScale {
  let min = 0;
  let max = 0;
  let whole = true;
  for (const value of values) {
    if (value < min) min = value;
    if (value > max) max = value;
    if (whole && !Number.isInteger(value)) whole = false;
  }
  if (min === max) max = 1;
  const rounded = roundStep((max - min) / count);
  const step = whole ? Math.max(1, rounded) : rounded;
  const first = Math.floor(clean(min / step));
  const last = Math.ceil(clean(max / step));
  const ticks = Array.from({ length: last - first + 1 }, (_, i) => clean((first + i) * step));
  return { min: ticks[0], max: ticks[ticks.length - 1], ticks };
}

/** Where a value stands, from the low end of the scale: 0 to 1. */
export function placeOf(value: number, scale: ChartScale): number {
  return (value - scale.min) / (scale.max - scale.min);
}

export interface ChartBar {
  readonly series: number;
  readonly value: number;
  /** From the low end of the scale, as fractions of it. */
  readonly start: number;
  readonly size: number;
  /** The end away from zero. In a stack only the outermost has one, and only it is rounded. */
  readonly end: 'high' | 'low' | null;
  /** The side towards zero, where the bar before it in the stack touches. */
  readonly gap: 'high' | 'low' | null;
}

/** The bars of one row. A missing value and a zero have none. */
export function barsOf(
  values: readonly (number | null)[],
  scale: ChartScale,
  stacked: boolean,
): ChartBar[] {
  const bars: ChartBar[] = [];
  const reach = { high: 0, low: 0 };
  const outermost: { high: number; low: number } = { high: -1, low: -1 };
  values.forEach((value, series) => {
    if (!value) return;
    const side = value > 0 ? 'high' : 'low';
    const from = stacked ? reach[side] : 0;
    const to = from + value;
    reach[side] = to;
    const [a, b] = [placeOf(from, scale), placeOf(to, scale)];
    if (stacked && outermost[side] >= 0) {
      bars[outermost[side]] = { ...bars[outermost[side]], end: null };
    }
    outermost[side] = bars.length;
    bars.push({
      series,
      value,
      start: Math.min(a, b),
      size: Math.abs(b - a),
      end: side,
      gap: stacked && from !== 0 ? (side === 'high' ? 'low' : 'high') : null,
    });
  });
  return bars;
}

/** What the scale has to reach: each value, or in a stack the sums on either side of zero. */
export function* extentsOf(
  rows: readonly { readonly values: readonly (number | null)[] }[],
  stacked: boolean,
): Generator<number> {
  for (const { values } of rows) {
    let [above, below] = [0, 0];
    for (const value of values) {
      if (value === null) continue;
      if (!stacked) yield value;
      else if (value > 0) above += value;
      else below += value;
    }
    if (stacked) {
      yield clean(above);
      yield clean(below);
    }
  }
}
