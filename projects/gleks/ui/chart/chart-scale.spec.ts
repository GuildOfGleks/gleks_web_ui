import { barsOf, chartScale, extentsOf } from './chart-scale';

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
});

describe('barsOf', () => {
  const scale = { min: -10, max: 10, ticks: [] };

  it('stands bars on zero, up and down', () => {
    expect(barsOf([10, -5], scale, false)).toEqual([
      { series: 0, value: 10, start: 0.5, size: 0.5, end: 'high', gap: null },
      { series: 1, value: -5, start: 0.25, size: 0.25, end: 'low', gap: null },
    ]);
  });

  it('draws nothing for a missing value or a zero', () => {
    expect(barsOf([null, 0, 5], scale, false).map(({ series }) => series)).toEqual([2]);
  });

  it('stacks either side of zero apart, and ends only the outermost', () => {
    const bars = barsOf([2, -3, 4, null, -1], scale, true);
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

describe('extentsOf', () => {
  const rows = [{ values: [2, 3, -4] }, { values: [null, 1, -1] }];
  it('is each value, or the sums of a stack', () => {
    expect([...extentsOf(rows, false)]).toEqual([2, 3, -4, 1, -1]);
    expect([...extentsOf(rows, true)]).toEqual([5, -4, 1, -1]);
  });
});
