import { boundedColumnWidth, tableMinWidth } from './column-min-width';

const column = (width = '', minWidth = '') => ({ width, minWidth });

describe('boundedColumnWidth', () => {
  it('keeps a width above its minimum', () => {
    expect(boundedColumnWidth(column('50px', '8rem'))).toBe('max(50px, 8rem)');
    expect(boundedColumnWidth(column('50px'))).toBe('50px');
    expect(boundedColumnWidth(column('', '8rem'))).toBeNull();
  });

  it('leaves a share alone, which max() would turn into no width at all', () => {
    expect(boundedColumnWidth(column('20%', '8rem'))).toBe('20%');
  });
});

describe('tableMinWidth', () => {
  it('is nothing while no column has a minimum', () => {
    expect(tableMinWidth([column('50px'), column()], ['40px'])).toBeNull();
  });

  it('counts the widest minimum for every column without a width', () => {
    expect(tableMinWidth([column('12rem'), column(), column('', '8rem')], ['40px'])).toBe(
      'max((40px + 12rem + 2 * max(8rem)) / 1)',
    );
  });

  it('leaves room for the columns in %, and keeps their minimums', () => {
    expect(tableMinWidth([column('50%', '100px'), column('', '80px')], [])).toBe(
      'max(100px * 2, (1 * max(80px)) / 0.5)',
    );
  });

  it('divides by nothing when the shares fill the table', () => {
    expect(tableMinWidth([column('100%', '100px'), column('', '80px')], [])).toBe('max(100px * 1)');
  });
});
