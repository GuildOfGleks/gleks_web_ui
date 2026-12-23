import {
  axisOf,
  closedRuns,
  type GanttRead,
  ganttTree,
  instantOf,
  nextUnit,
  readDay,
  segmentsOf,
  startOfUnit,
  utcDateOf,
  weekdayOf,
} from './gantt-layout';

const day = (iso: string): number => readDay(iso, null)!;
const iso = (number: number): string => utcDateOf(number).toISOString().slice(0, 10);

interface Task {
  id: number;
  parent?: number | null;
  start?: string;
  end?: string;
}
const READ: GanttRead<Task> = {
  key: (task) => task.id,
  parent: (task) => task.parent,
  start: (task) => readDay(task.start, null),
  end: (task) => readDay(task.end, null),
};

describe('readDay', () => {
  it('reads a date with no hour as that day in every zone', () => {
    for (const zone of [null, 'UTC', 'America/Los_Angeles', 'Asia/Tokyo']) {
      expect(iso(readDay('2026-12-25', zone)!)).toBe('2026-12-25');
    }
  });

  it('reads an instant on the zone’s clock', () => {
    const late = '2026-12-25T23:30:00Z';
    expect(iso(readDay(late, 'UTC')!)).toBe('2026-12-25');
    expect(iso(readDay(new Date(late), 'Asia/Tokyo')!)).toBe('2026-12-26');
    expect(iso(readDay(Date.parse(late), 'America/New_York')!)).toBe('2026-12-25');
  });

  it('gives null for what is not a date', () => {
    for (const value of [null, undefined, '', 'soon', '2026-02-31']) {
      expect(readDay(value, 'UTC')).toBeNull();
    }
  });

  it('gives back the start of the day in the zone', () => {
    const at = instantOf(day('2026-12-25'), 'Asia/Tokyo');
    expect(at.toISOString()).toBe('2026-12-24T15:00:00.000Z');
  });
});

describe('units', () => {
  it('knows the weekday, before 1970 too', () => {
    expect(weekdayOf(day('2026-12-23'))).toBe(3);
    expect(weekdayOf(day('1969-12-28'))).toBe(0);
  });

  it('starts a week on the day it is told to', () => {
    expect(iso(startOfUnit(day('2026-12-23'), 'week', 1))).toBe('2026-12-21');
    expect(iso(startOfUnit(day('2026-12-23'), 'week', 0))).toBe('2026-12-20');
    expect(iso(startOfUnit(day('2026-12-20'), 'week', 1))).toBe('2026-12-14');
  });

  it('steps over months, quarters and years of any length', () => {
    expect(iso(nextUnit(day('2027-01-31'), 'month', 1))).toBe('2027-02-01');
    expect(iso(nextUnit(day('2027-02-01'), 'month', 1))).toBe('2027-03-01');
    expect(iso(nextUnit(day('2026-12-23'), 'quarter', 1))).toBe('2027-01-01');
    expect(iso(nextUnit(day('2027-01-01'), 'year', 1))).toBe('2028-01-01');
  });

  it('cuts a stretch where a unit begins, with no day lost', () => {
    const [start, end] = [day('2026-11-20'), day('2027-02-10')];
    const months = segmentsOf(start, end, 'month', 1);
    expect(months.map((segment) => iso(segment.day))).toEqual([
      '2026-11-20',
      '2026-12-01',
      '2027-01-01',
      '2027-02-01',
    ]);
    expect(months.reduce((sum, segment) => sum + segment.days, 0)).toBe(end - start);
  });

  it('joins closed days that touch', () => {
    const runs = closedRuns(day('2026-12-20'), day('2027-01-03'), new Set([0, 6]));
    expect(runs.map((run) => [iso(run.day), run.days])).toEqual([
      ['2026-12-20', 1],
      ['2026-12-26', 2],
      ['2027-01-02', 1],
    ]);
  });
});

describe('axisOf', () => {
  const [first, last] = [day('2026-12-21'), day('2027-01-08')];

  it('leaves a unit clear on both sides, and fills a screen', () => {
    const axis = axisOf(first, last, 'week', 1, 800);
    expect(iso(axis.start)).toBe('2026-12-14');
    expect(axis.days).toBeGreaterThanOrEqual(126);
    expect((axis.end - axis.start) % 7).toBe(0);
  });

  it('draws only the plan’s own units with fit, as fine as the labels allow', () => {
    const wide = axisOf(first, last, 'fit', 1, 800);
    expect([wide.minor, iso(wide.start), iso(wide.end)]).toEqual([
      'day',
      '2026-12-21',
      '2027-01-11',
    ]);
    expect(axisOf(first, last, 'fit', 1, 200).minor).toBe('week');
    expect(axisOf(first, first + 700, 'fit', 1, 400).minor).toBe('quarter');
  });

  it('keeps room with fit for what stands after a bar that ends with the last unit', () => {
    const axis = axisOf(first, day('2027-01-10'), 'fit', 1, 800);
    expect(iso(axis.end)).toBe('2027-01-18');
    // Before anything is measured.
    expect(axisOf(first, first, 'fit', 1, 0).days).toBe(92);
  });
});

describe('ganttTree', () => {
  it('nests a flat list and keeps siblings in the order given', () => {
    const { roots } = ganttTree(
      [{ id: 3, parent: 1 }, { id: 2 }, { id: 1 }, { id: 4, parent: 1 }],
      READ,
    );
    expect(roots.map((item) => item.task.id)).toEqual([2, 1]);
    expect(roots[1].children.map((item) => item.task.id)).toEqual([3, 4]);
    expect(roots[1].children[0].level).toBe(2);
  });

  it('loses no task to an unknown parent or a circle', () => {
    const { roots, items } = ganttTree(
      [
        { id: 1, parent: 99 },
        { id: 2, parent: 3 },
        { id: 3, parent: 2 },
        { id: 4, parent: 4 },
      ],
      READ,
    );
    expect(roots.map((item) => item.task.id)).toEqual([1, 3, 4]);
    expect(items.every((item) => item.level > 0)).toBe(true);
    expect(roots[1].children.map((item) => item.task.id)).toEqual([2]);
  });

  it('spans what is under a parent with no dates, and only then', () => {
    const { items } = ganttTree(
      [
        { id: 1 },
        { id: 2, parent: 1, start: '2026-12-10', end: '2026-12-12' },
        { id: 3, parent: 1, start: '2026-12-01' },
        { id: 4, start: '2026-12-05', end: '2026-12-06' },
        { id: 5, parent: 4, start: '2026-12-01', end: '2026-12-31' },
        { id: 6 },
      ],
      READ,
    );
    expect(items[0].span).toEqual({ start: day('2026-12-01'), end: day('2026-12-12') });
    expect(items[0].summary).toBe(true);
    expect(items[2].span).toEqual({ start: day('2026-12-01'), end: day('2026-12-01') });
    expect(items[3].span).toEqual({ start: day('2026-12-05'), end: day('2026-12-06') });
    expect(items[3].summary).toBe(false);
    expect(items[5].span).toBeNull();
  });

  it('draws a task that ends before it starts on its first day', () => {
    const { items } = ganttTree([{ id: 1, start: '2026-12-10', end: '2026-12-01' }], READ);
    expect(items[0].span).toEqual({ start: day('2026-12-10'), end: day('2026-12-10') });
  });
});
