import { frozenAttribute, frozenLast, type GogColumnFrozen, pinCells } from './frozen-columns';

describe('frozen columns', () => {
  it('reads the bare attribute and `true` as the start', () => {
    expect(['', true, 'start', 'true'].map(frozenAttribute)).toEqual(Array(4).fill('start'));
    expect([false, null, undefined, 'false'].map(frozenAttribute)).toEqual(Array(4).fill(false));
    expect(frozenAttribute('end')).toBe('end');
  });

  it('puts each column at its edge, in the order given', () => {
    const edges: Record<string, GogColumnFrozen> = { a: 'end', b: false, c: 'start', d: 'start' };
    expect(frozenLast(['a', 'b', 'c', 'd'], (name) => edges[name])).toEqual(['c', 'd', 'b', 'a']);
  });

  it('holds a cell at the widths of the held ones before it', () => {
    const { cells, start, end } = pinCells(['start', 'start', false, 'end', 'end'], {
      widths: [48, 100, 700, 60, 40],
      room: 600,
    });
    expect(cells.map((cell) => cell?.start ?? cell?.end)).toEqual([
      '0px',
      '48px',
      undefined,
      '40px',
      '0px',
    ]);
    expect([start, end]).toEqual([148, 100]);
    expect(cells.map((cell) => /start-edge|end-edge/.exec(cell?.classes ?? '')?.[0])).toEqual([
      undefined,
      'start-edge',
      undefined,
      'end-edge',
      undefined,
    ]);
  });

  it('holds nothing that leaves the rest less than half of the room', () => {
    const edges: GogColumnFrozen[] = ['start', false];
    expect(pinCells(edges, { widths: [150, 600], room: 300 }).cells).toHaveLength(2);
    expect(pinCells(edges, { widths: [151, 600], room: 300 }).cells).toEqual([]);
  });

  it('holds nothing by a measurement of other columns', () => {
    expect(pinCells(['start', false], { widths: [10], room: 300 }).cells).toEqual([]);
  });
});
