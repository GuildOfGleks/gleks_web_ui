/*
 * The arithmetic of a chart, apart from the component and from what draws it: a scale with round numbers, and
 * where each bar stands on it. Places and sizes are fractions of the plot, never px.
 */

import type { GogChartSeriesType } from './chart-types';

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
 * A scale that holds every value, with about `count` steps of 1, 2 or 5. Whole numbers get whole steps, since half a
 * person is nothing.
 *
 * With `zero` it is always there: the length of a bar is what is read. Without, for lines alone, it is left out where
 * reaching down to it would flatten the lines into less than half of the plot.
 */
export function chartScale(values: Iterable<number>, zero = true, count = 5): ChartScale {
  let min = Infinity;
  let max = -Infinity;
  let whole = true;
  for (const value of values) {
    if (value < min) min = value;
    if (value > max) max = value;
    if (whole && !Number.isInteger(value)) whole = false;
  }
  const away = Math.max(min, -max);
  if (zero || min >= max || away <= max - min) {
    min = Math.min(0, min);
    max = Math.max(0, max);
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

/** What one value covers on the scale. A line covers nothing, and stands at `to`. */
export interface ChartSpan {
  readonly value: number;
  readonly from: number;
  readonly to: number;
}

/**
 * Where each value of each row stands, before there is a scale. In a stack the bars are on top of each other and so are
 * the areas, the values below zero apart from those above; lines are never stacked.
 */
export function spansOf(
  rows: readonly { readonly values: readonly (number | null)[] }[],
  kinds: readonly GogChartSeriesType[],
  stacked: boolean,
): (ChartSpan | null)[][] {
  // A zero belongs with the rest of its series, or its area would jump over to the other side.
  const negative = kinds.map(
    (_, series) =>
      rows.some(({ values }) => (values[series] ?? 0) < 0) &&
      !rows.some(({ values }) => (values[series] ?? 0) > 0),
  );
  return rows.map(({ values }) => {
    const reach = { bar: { high: 0, low: 0 }, area: { high: 0, low: 0 } };
    return values.map((value, series) => {
      if (value === null) return null;
      const kind = kinds[series];
      if (kind === 'line') return { value, from: value, to: value };
      if (!stacked) return { value, from: 0, to: value };
      const side = value < 0 || (value === 0 && negative[series]) ? 'low' : 'high';
      const from = reach[kind][side];
      const to = clean(from + value);
      reach[kind][side] = to;
      return { value, from, to };
    });
  });
}

/** What the scale has to reach. */
export function* extentsOf(spans: readonly (readonly (ChartSpan | null)[])[]): Generator<number> {
  for (const row of spans) for (const span of row) if (span) yield span.to;
}

export interface ChartBar {
  readonly series: number;
  /** Its place among those beside it. */
  readonly slot: number;
  /** From the low end of the scale, as fractions of it. */
  readonly start: number;
  readonly size: number;
  /** The end away from zero. In a stack only the outermost has one, and only it is rounded. */
  readonly end: 'high' | 'low' | null;
  /** The side towards zero, where the bar before it in the stack touches. */
  readonly gap: 'high' | 'low' | null;
}

/** The bars of one row. A missing value and a zero have none, and neither has a line. */
export function barsOf(
  row: readonly (ChartSpan | null)[],
  kinds: readonly GogChartSeriesType[],
  scale: ChartScale,
  stacked: boolean,
): ChartBar[] {
  const bars: ChartBar[] = [];
  const outermost = { high: -1, low: -1 };
  let slot = 0;
  row.forEach((span, series) => {
    if (kinds[series] !== 'bar') return;
    const place = stacked ? 0 : slot++;
    if (!span?.value) return;
    const side = span.value > 0 ? 'high' : 'low';
    const [a, b] = [placeOf(span.from, scale), placeOf(span.to, scale)];
    if (stacked && outermost[side] >= 0) {
      bars[outermost[side]] = { ...bars[outermost[side]], end: null };
    }
    outermost[side] = bars.length;
    bars.push({
      series,
      slot: place,
      start: Math.min(a, b),
      size: Math.abs(b - a),
      end: side,
      gap: span.from !== 0 ? (side === 'high' ? 'low' : 'high') : null,
    });
  });
  return bars;
}
