import { type GanttLinkBar, ganttLinkPath, type GogGanttLinkType } from './gantt-links';

const ROW = 40;
const bar = (start: number, end: number, row: number): GanttLinkBar => ({
  start,
  end,
  y: (row + 0.5) * ROW,
});
/** The line without its arrow. */
const line = (from: GanttLinkBar, to: GanttLinkBar, type: GogGanttLinkType): string =>
  ganttLinkPath(from, to, type, ROW).split('M')[1];

describe('ganttLinkPath', () => {
  it('goes from an end to a later start in one turn down', () => {
    expect(line(bar(0, 100, 0), bar(200, 300, 2), 'FS')).toBe('100 20H112V100H200');
  });

  it('goes round between the rows when the next one starts too soon', () => {
    expect(line(bar(0, 100, 0), bar(100, 200, 1), 'FS')).toBe('100 20H112V40H88V60H100');
    // Upwards, on the lower side of the row it goes to.
    expect(line(bar(0, 100, 3), bar(100, 200, 1), 'FS')).toBe('100 140H112V80H88V60H100');
  });

  it('joins two starts before the earlier one, and two ends after the later one', () => {
    const [first, second] = [bar(50, 100, 0), bar(80, 200, 1)];
    expect(line(first, second, 'SS')).toBe('50 20H38V60H80');
    expect(line(first, second, 'FF')).toBe('100 20H212V60H200');
  });

  it('goes from a start to an end', () => {
    expect(line(bar(200, 300, 0), bar(0, 100, 1), 'SF')).toBe('200 20H188V60H100');
    expect(line(bar(50, 300, 0), bar(0, 100, 1), 'SF')).toBe('50 20H38V40H112V60H100');
  });

  it('points the arrow into the bar', () => {
    const [from, to] = [bar(0, 100, 0), bar(200, 300, 1)];
    expect(ganttLinkPath(from, to, 'FS', ROW)).toMatch(/M194 56L200 60L194 64$/);
    expect(ganttLinkPath(from, to, 'FF', ROW)).toMatch(/M306 56L300 60L306 64$/);
  });
});
