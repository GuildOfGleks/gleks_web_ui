import { applyOrder, mergeOrder, moveToGap } from './column-order';

describe('column order', () => {
  it('puts a column the order does not name after the one it is declared after', () => {
    expect(applyOrder(['c', 'a'], ['a', 'b', 'c'])).toEqual(['c', 'a', 'b']);
    expect(applyOrder(['c', 'b'], ['a', 'b', 'c'])).toEqual(['a', 'c', 'b']);
  });

  it('skips a field with no column, and a repeated one', () => {
    expect(applyOrder(['x', 'b', 'a', 'b'], ['a', 'b'])).toEqual(['b', 'a']);
  });

  it('keeps a hidden column beside its neighbour when an order is saved over', () => {
    expect(mergeOrder(['b', 'a'], ['a', 'hidden', 'b'])).toEqual(['b', 'a', 'hidden']);
  });

  it('moves to a gap counted before the column is taken out', () => {
    expect(moveToGap(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'a', 'c']);
    expect(moveToGap(['a', 'b', 'c'], 0, 3)).toEqual(['b', 'c', 'a']);
    expect(moveToGap(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
  });
});
