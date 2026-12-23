import { type ChartBar, barsOf, chartScale, extentsOf, spansOf } from './chart-scale';
import type { GogChartSeriesType } from './chart-types';

describe('chartScale', () => {
  it.each([
    [
      [3, 7, 12],
      [0, 5, 10, 15],
    ],
    [
      [0.1, 0.3],
      [0, 0.1, 0.2, 0.3],
    ],
    [[98], [0, 20, 40, 60, 80, 100]],
    [
      [-4, 6],
      [-4, -2, 0, 2, 4, 6],
    ],
    [
      [-30, -12],
      [-30, -20, -10, 0],
    ],
    [[1234567], [0, 500000, 1000000, 1500000]],
  ])('holds zero and %j on round numbers', (values, ticks) => {
    expect(chartScale(values).ticks).toEqual(ticks);
  });

  it('gives whole numbers whole steps', () => {
    expect(chartScale([1, 2]).ticks).toEqual([0, 1, 2]);
  });

  it('is a scale with nothing on it', () => {
    expect(chartScale([])).toEqual({ min: 0, max: 1, ticks: [0, 1] });
    expect(chartScale([0, 0]).max).toBe(1);
  });

  it('leaves zero out for lines, where it would flatten them', () => {
    expect(chartScale([92, 95, 97], false).ticks).toEqual([92, 93, 94, 95, 96, 97]);
    expect(chartScale([-97, -92], false).max).toBe(-92);
    expect(chartScale([10, 60], false).min).toBe(0);
    expect(chartScale([92], false).min).toBe(0);
    expect(chartScale([], false)).toEqual({ min: 0, max: 1, ticks: [0, 1] });
  });
});

describe('spansOf', () => {
  it('stacks bars on bars and areas on areas, and a line on nothing', () => {
    const [row] = spansOf(
      [{ values: [2, 3, 4, 5, 6] }],
      ['bar', 'area', 'line', 'bar', 'area'],
      true,
    );
    expect(row.map((span) => [span!.from, span!.to])).toEqual([
      [0, 2],
      [0, 3],
      [4, 4],
      [2, 7],
      [3, 9],
    ]);
  });

  it('keeps a zero on the side of its series', () => {
    const rows = [{ values: [5, -3, -1] }, { values: [5, -3, 0] }];
    const spans = spansOf(rows, ['area', 'area', 'area'], true);
    expect(spans[1][2]).toEqual({ value: 0, from: -3, to: -3 });
  });

  it('is what the scale has to reach', () => {
    const rows = [{ values: [2, 3, -4] }, { values: [null, 1, -1] }];
    const kinds: GogChartSeriesType[] = ['bar', 'bar', 'bar'];
    expect([...extentsOf(spansOf(rows, kinds, false))]).toEqual([2, 3, -4, 1, -1]);
    expect(Math.max(...extentsOf(spansOf(rows, kinds, true)))).toBe(5);
  });
});

describe('barsOf', () => {
  const scale = { min: -10, max: 10, ticks: [] };
  const draw = (values: (number | null)[], stacked: boolean, line = -1): ChartBar[] => {
    const kinds = values.map((_, i): GogChartSeriesType => (i === line ? 'line' : 'bar'));
    return barsOf(spansOf([{ values }], kinds, stacked)[0], kinds, scale, stacked);
  };

  it('stands bars on zero, up and down', () => {
    expect(draw([10, -5], false)).toEqual([
      { series: 0, slot: 0, start: 0.5, size: 0.5, end: 'high', gap: null },
      { series: 1, slot: 1, start: 0.25, size: 0.25, end: 'low', gap: null },
    ]);
  });

  it('draws nothing for a missing value or a zero, and keeps its place', () => {
    expect(draw([null, 0, 5], false).map(({ series, slot }) => [series, slot])).toEqual([[2, 2]]);
  });

  it('leaves no place for a line', () => {
    expect(draw([1, 2, 3], false, 1).map(({ series, slot }) => [series, slot])).toEqual([
      [0, 0],
      [2, 1],
    ]);
  });

  it('stacks either side of zero apart, and ends only the outermost', () => {
    const bars = draw([2, -3, 4, null, -1], true);
    expect(bars.map(({ series, end, gap }) => [series, end, gap])).toEqual([
      [0, null, null],
      [1, null, null],
      [2, 'high', 'low'],
      [4, 'low', 'high'],
    ]);
    expect(bars[2].start).toBeCloseTo(0.6);
    expect(bars[3].start).toBeCloseTo(0.3);
  });
});
