import {
  type BlockedInterval,
  closedRanges,
  isDayClosed,
  isRangeClosed,
  isSpanOpen,
  readWorkingHours,
} from './scheduler-closed';

/** Monday 15 June 2026 is day 15; local fields, so the specs hold in any runner zone. */
const at = (day: number, hour = 0, minute = 0) => new Date(2026, 5, day, hour, minute);
const blocked = (start: Date, end: Date, resource: unknown = null): BlockedInterval => ({
  start,
  end,
  label: 'Closed',
  resource,
});
const WEEKDAYS = readWorkingHours([
  { days: [1, 2, 3, 4, 5], start: '08:00', end: '12:00' },
  { days: [1, 2, 3, 4, 5], start: '13:00', end: '17:00' },
]);

describe('scheduler closed time', () => {
  it('reads hours, and leaves out what makes no sense', () => {
    expect(readWorkingHours([{ days: [1], start: '08:30', end: '24:00' }])[0]).toMatchObject({
      from: 510,
      to: 1440,
    });
    expect(
      readWorkingHours([
        { days: [1], start: 'nine', end: '17:00' },
        { days: [1], start: '17:00', end: '08:00' },
        { days: [1], start: '08:00', end: '25:00' },
      ]),
    ).toEqual([]);
  });

  it('closes what is outside the hours, the break included, and a day with none', () => {
    expect(closedRanges(at(15), WEEKDAYS, []).map(({ from, to }) => [from, to])).toEqual([
      [0, 480],
      [720, 780],
      [1020, 1440],
    ]);
    expect(isDayClosed(closedRanges(at(15), WEEKDAYS, []))).toBe(false);
    expect(isDayClosed(closedRanges(at(20), WEEKDAYS, []))).toBe(true);
    expect(closedRanges(at(20), [], [])).toEqual([]);
  });

  it('cuts a blocked interval to the day, and to the resource it is about', () => {
    const interval = blocked(at(15, 22), at(17, 6), 'loft');
    const on = (day: number, resources: unknown[]) =>
      closedRanges(at(day), [], [interval], resources).map(({ from, to }) => [from, to]);
    expect(on(15, ['loft'])).toEqual([[1320, 1440]]);
    expect(on(16, ['atrium', 'loft'])).toEqual([[0, 1440]]);
    expect(on(17, ['loft'])).toEqual([[0, 360]]);
    expect(on(16, ['atrium'])).toEqual([]);
    expect(on(16, [])).toEqual([]);
  });

  it('counts a day closed by several ranges together', () => {
    const ranges = closedRanges(at(15), WEEKDAYS, [blocked(at(15, 7), at(15, 18))]);
    expect(isDayClosed(ranges)).toBe(true);
  });

  it('touches, without overlapping, at the ends', () => {
    const ranges = closedRanges(at(15), WEEKDAYS, []);
    expect(isRangeClosed(ranges, 480, 720)).toBe(false);
    expect(isRangeClosed(ranges, 690, 721)).toBe(true);
  });

  it('needs all of a timed event open, and only the ends of a long one', () => {
    const open = (start: Date, end: Date, allDay = false) =>
      isSpanOpen({ start, end, allDay }, (day) => closedRanges(day, WEEKDAYS, []));
    expect(open(at(15, 9), at(15, 12))).toBe(true);
    expect(open(at(15, 11), at(15, 14))).toBe(false);
    expect(open(at(15, 16), at(16, 9))).toBe(false);
    // Friday to Monday, across the weekend; then ending on the Sunday.
    expect(open(at(19), at(23), true)).toBe(true);
    expect(open(at(19), at(22), true)).toBe(false);
  });
});
