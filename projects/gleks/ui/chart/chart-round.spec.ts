import { middleOf, sliceColor, slicePath, slicesOf, turnAt, wedgesOf } from './chart-round';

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

describe('wedgesOf', () => {
  it('gives every row the same turn, and the value to the area', () => {
    const wedges = wedgesOf([4, 1, null, -2]);
    expect(wedges.map(({ from, share }) => [from, share])).toEqual([
      [0, 0.25],
      [0.25, 0.25],
      [0.5, 0.25],
      [0.75, 0.25],
    ]);
    // A quarter of the value: half of the radius.
    expect(wedges.map(({ reach }) => reach)).toEqual([1, 0.5, 0, 0]);
    expect(slicePath(wedges[1], false)).toContain('A24 24');
    expect(slicePath(wedges[2], false)).toBe('');
  });

  it('is nothing with nothing to compare', () => {
    expect(wedgesOf([0, null])).toEqual([]);
    expect(wedgesOf([])).toEqual([]);
  });
});

describe('turnAt', () => {
  it('reads the clock', () => {
    const box = { left: 0, top: 0, width: 200, height: 100 } as DOMRect;
    expect(turnAt(box, 100, 0)).toEqual({ turn: 0, away: 50 });
    expect(turnAt(box, 125, 50)).toEqual({ turn: 0.25, away: 25 });
    expect(turnAt(box, 75, 50).turn).toBe(0.75);
  });
});
