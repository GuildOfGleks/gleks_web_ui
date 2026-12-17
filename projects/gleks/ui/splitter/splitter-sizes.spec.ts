import { moveHandle, shareOut } from './splitter-sizes';

const pane = (size: number, min = 0, max = Infinity) => ({ size, min, max });

describe('shareOut', () => {
  it('splits evenly with nothing to go by', () => {
    expect(shareOut([], 4)).toEqual([25, 25, 25, 25]);
    expect(shareOut([0, 0], 2)).toEqual([50, 50]);
  });

  it('keeps what is given, scaled to 100', () => {
    expect(shareOut([30, 70], 2)).toEqual([30, 70]);
    expect(shareOut([1, 3], 2)).toEqual([25, 75]);
  });

  it('gives a pane without a size the average, and ignores sizes without a pane', () => {
    expect(shareOut([40, 60], 3).map(Math.round)).toEqual([27, 40, 33]);
    expect(shareOut([40, 40, 20], 2)).toEqual([50, 50]);
  });
});

describe('moveHandle', () => {
  it('moves the edge between two panes and leaves the others', () => {
    expect(moveHandle([pane(100), pane(200), pane(100)], 0, 50)).toEqual([37.5, 37.5, 25]);
  });

  it('stops at either neighbour’s limit', () => {
    expect(moveHandle([pane(200, 150), pane(200)], 0, -100)).toEqual([37.5, 62.5]);
    expect(moveHandle([pane(200), pane(200, 150)], 0, 100)).toEqual([62.5, 37.5]);
    expect(moveHandle([pane(200, 0, 220), pane(200)], 0, 100)).toEqual([55, 45]);
    expect(moveHandle([pane(200), pane(200, 0, 220)], 0, -100)).toEqual([45, 55]);
  });

  it('does not move where the limits contradict each other', () => {
    expect(moveHandle([pane(200, 300), pane(200, 300)], 0, 50)).toEqual([50, 50]);
  });
});
