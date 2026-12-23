import { cornerOf, nameAt, shapeOf } from './chart-radar';

describe('shapeOf', () => {
  it('goes around all the sides and closes', () => {
    const { line, area, alone } = shapeOf([1, 1, 1, 1]);
    expect(line).toBe('M50 10L90 50L50 90L10 50Z');
    expect(area).toBe(line);
    expect(alone).toBe('');
  });

  it('opens at a missing value, and is not cut at twelve', () => {
    const { line, area } = shapeOf([1, 1, null, 1]);
    expect(line).toBe('M10 50L50 10L90 50');
    expect(area).toBe('');
  });

  it('has a dot for a value between two gaps', () => {
    expect(shapeOf([null, 1, null, 0.5])).toEqual({
      line: '',
      area: '',
      alone: 'M90 50h0M30 50h0',
    });
    expect(shapeOf([null, null]).line).toBe('');
  });
});

describe('nameAt', () => {
  it('stands outside the end of its side', () => {
    expect(cornerOf(1, 4, 1)).toEqual({ x: 90, y: 50 });
    expect(nameAt(0, 4, 'top')).toMatchObject({ x: 0, y: -43, backX: -50, backY: -100, lean: 0.5 });
    expect(nameAt(1, 4, 'right')).toMatchObject({ x: 43, backX: 0, backY: -50, away: 43, lean: 1 });
    expect(nameAt(3, 4, 'left')).toMatchObject({ x: -43, backX: -100, away: 43, lean: 1 });
  });
});
