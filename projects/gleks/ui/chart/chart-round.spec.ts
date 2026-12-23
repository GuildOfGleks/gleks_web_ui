import { middleOf, sliceColor, slicePath, slicesOf } from './chart-round';

describe('slicesOf', () => {
  it('gives each value its part of the turn, one after another', () => {
    const { total, slices } = slicesOf([1, 2, 1]);
    expect(total).toBe(4);
    expect(slices.map(({ from, share }) => [from, share])).toEqual([
      [0, 0.25],
      [0.25, 0.5],
      [0.75, 0.25],
    ]);
  });

  it('has no slice for what is not a part, and keeps the rows of the others', () => {
    const { total, slices } = slicesOf([3, null, 0, -2, 1]);
    expect(total).toBe(4);
    expect(slices.map(({ row }) => row)).toEqual([0, 4]);
    expect(slicesOf([0, null])).toEqual({ total: 0, slices: [] });
  });

  it('has no tail of binary fractions', () => {
    expect(slicesOf([0.1, 0.2]).total).toBe(0.3);
  });
});

describe('slicePath', () => {
  const quarter = { row: 0, value: 1, from: 0, share: 0.25 };

  it('starts at twelve and goes clockwise', () => {
    expect(slicePath(quarter, false)).toMatch(/^M50 2A48 48 0 0 1 .*A48 48 0 0 1 98 50L50 50Z$/);
    expect(middleOf({ ...quarter, share: 0.5 }, true)).toEqual({ x: 89, y: 50 });
  });

  it('comes back along the hole', () => {
    expect(slicePath(quarter, true)).toMatch(/L80 50A30 30 0 0 0 .*A30 30 0 0 0 50 20Z$/);
  });

  it('draws a whole turn', () => {
    const whole = slicePath({ ...quarter, share: 1 }, true);
    expect(whole.match(/A/g)).toHaveLength(4);
    expect(whole.match(/M/g)).toHaveLength(2);
    expect(whole).toContain('50 98');
  });
});

describe('sliceColor', () => {
  it('is the order of the theme, but for seven, whose last would be too near to the first', () => {
    const colors = (count: number): number[] =>
      Array.from({ length: count }, (_, i) => sliceColor(i, count, 8));
    expect(colors(8)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(colors(6)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(colors(7)).toEqual([1, 2, 3, 4, 5, 7, 8]);
  });
});
