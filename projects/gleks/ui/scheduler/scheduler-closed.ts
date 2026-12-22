/**
 * The time `gog-scheduler` draws as closed and lets nothing be put in: what is outside
 * `workingHours`, and the `blocked` intervals. Pure functions over wall dates, in minutes of the day,
 * for the reasons `scheduler-layout.ts` gives.
 */

import { addDays, isAfterDay, startOfDay } from '@guildofgleks/ui/shared/date';

import { MINUTES_PER_DAY, lastDayOf, minuteOfDay } from './scheduler-layout';

/** Time that is taken or closed: a holiday, maintenance, a room out of use. */
export interface GogSchedulerBlocked {
  /** A `Date`, an ISO string or a timestamp. */
  start: Date | string | number;
  /** Exclusive. */
  end: Date | string | number;
  /** Drawn on it in the hour grid and the timeline, and read out with its slots and days. */
  label?: string;
  /** The `resourceValue` it is about. Unset, it is about all of them. */
  resource?: unknown;
}

/**
 * Hours that are open, on some days of the week. A day may have several, with a break between them; a
 * day that is in none is closed.
 */
export interface GogSchedulerWorkingHours {
  /** 0 = Sunday … 6 = Saturday. */
  days: readonly number[];
  /** `'08:30'`, on the scheduler's clock. */
  start: string;
  /** `'17:00'`; `'24:00'` is the end of the day. */
  end: string;
}

/** `GogSchedulerWorkingHours`, read. */
export interface OpenHours {
  days: ReadonlySet<number>;
  from: number;
  to: number;
}

/** `GogSchedulerBlocked`, read and put on the wall clock. */
export interface BlockedInterval {
  start: Date;
  end: Date;
  label: string;
  resource: unknown;
}

/** A closed stretch of one day, in minutes of the day. */
export interface ClosedRange {
  from: number;
  to: number;
  label: string;
  /** From `blocked`; otherwise it is outside `workingHours`. */
  blocked: boolean;
}

/** Leaves out what cannot be read, and hours that end before they start. */
export function readWorkingHours(hours: readonly GogSchedulerWorkingHours[]): OpenHours[] {
  return hours.flatMap(({ days, start, end }) => {
    const from = minuteOf(start);
    const to = minuteOf(end);
    return from === null || to === null || to <= from ? [] : [{ days: new Set(days), from, to }];
  });
}

function minuteOf(time: string): number | null {
  const match = /^(\d{1,2}):(\d{2})/.exec(time);
  if (!match) return null;
  const minute = Number(match[1]) * 60 + Number(match[2]);
  return Number(match[2]) < 60 && minute <= MINUTES_PER_DAY ? minute : null;
}

/**
 * What is closed on `day`, by start; ranges may overlap. `resources` are the ones asked about: an
 * interval of another resource is not theirs, and with none only the intervals of everybody count.
 */
export function closedRanges(
  day: Date,
  hours: readonly OpenHours[],
  blocked: readonly BlockedInterval[],
  resources: readonly unknown[] = [],
): ClosedRange[] {
  const ranges: ClosedRange[] = [];

  if (hours.length > 0) {
    const open = hours
      .filter(({ days }) => days.has(day.getDay()))
      .sort((a, b) => a.from - b.from || a.to - b.to);
    let from = 0;
    for (const hour of open) {
      if (hour.from > from) ranges.push({ from, to: hour.from, label: '', blocked: false });
      from = Math.max(from, hour.to);
    }
    if (from < MINUTES_PER_DAY) {
      ranges.push({ from, to: MINUTES_PER_DAY, label: '', blocked: false });
    }
  }

  const next = addDays(day, 1);
  for (const interval of blocked) {
    if (interval.start >= next || interval.end <= day) continue;
    if (interval.resource !== null && !resources.includes(interval.resource)) continue;
    ranges.push({
      from: minuteOfDay(interval.start, day),
      to: minuteOfDay(interval.end, day),
      label: interval.label,
      blocked: true,
    });
  }
  return ranges.sort((a, b) => a.from - b.from);
}

/** Whether any of `[from, to)` is closed. */
export function isRangeClosed(ranges: readonly ClosedRange[], from: number, to: number): boolean {
  const end = Math.max(to, from + 1);
  return ranges.some((range) => range.from < end && range.to > from);
}

/** Whether the whole day is closed, by one range or by several together. */
export function isDayClosed(ranges: readonly ClosedRange[]): boolean {
  let covered = 0;
  for (const range of ranges) {
    if (range.from > covered) return false;
    covered = Math.max(covered, range.to);
  }
  return covered >= MINUTES_PER_DAY;
}

/**
 * Whether an event may be here. One shorter than a day needs all its time open. An all-day event, or
 * one a day long or more, may run across closed days (a two-week leave has weekends in it) but not
 * start or end on one.
 */
export function isSpanOpen(
  span: { start: Date; end: Date; allDay: boolean },
  rangesOn: (day: Date) => readonly ClosedRange[],
): boolean {
  const first = startOfDay(span.start);
  const last = lastDayOf(span);
  if (span.allDay || span.end.getTime() - span.start.getTime() >= MINUTES_PER_DAY * 60_000) {
    return !isDayClosed(rangesOn(first)) && !isDayClosed(rangesOn(last));
  }
  for (let day = first; !isAfterDay(day, last); day = addDays(day, 1)) {
    const from = minuteOfDay(span.start, day);
    if (isRangeClosed(rangesOn(day), from, minuteOfDay(span.end, day))) return false;
  }
  return true;
}
