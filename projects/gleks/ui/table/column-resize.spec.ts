import { type GogMeasuredColumn, resizeColumns } from './column-resize';

const column = (field: string, width: number, min = 48, max = 4000): GogMeasuredColumn => ({
  field,
  width,
  min,
  max,
});

describe('resizeColumns', () => {
  const columns = [column('a', 100), column('b', 200, 150), column('c', 300)];

  it('expand changes one column and records the rest as they are', () => {
    expect(resizeColumns(columns, 0, 40, 'expand')).toEqual({ a: 140, b: 200, c: 300 });
  });

  it('expand stops at the column’s own limits', () => {
    expect(resizeColumns(columns, 1, -500, 'expand')['b']).toBe(150);
    expect(resizeColumns([column('a', 100, 48, 120)], 0, 500, 'expand')['a']).toBe(120);
  });

  it('fit takes the width from the next column and keeps the sum', () => {
    expect(resizeColumns(columns, 0, 30, 'fit')).toEqual({ a: 130, b: 170, c: 300 });
  });

  it('fit stops where either column runs out', () => {
    expect(resizeColumns(columns, 0, 500, 'fit')).toEqual({ a: 150, b: 150, c: 300 });
    expect(resizeColumns(columns, 0, -500, 'fit')).toEqual({ a: 48, b: 252, c: 300 });
  });

  it('fit leaves the last column alone, and does not jump a column outside its limits', () => {
    expect(resizeColumns(columns, 2, 50, 'fit')).toEqual({ a: 100, b: 200, c: 300 });
    expect(resizeColumns([column('a', 30), column('b', 200)], 0, -5, 'fit')).toEqual({
      a: 30,
      b: 200,
    });
  });
});
