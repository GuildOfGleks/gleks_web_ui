/**
 * The arithmetic of `gog-gantt`, as pure functions.
 *
 * **A day is an integer here**, the number of days since 1970-01-01. The chart works in whole days, and
 * a `Date` for one drags in an hour and a zone: a day of 23 hours in March, a bar one day short west
 * of Greenwich. A date becomes a number once, on the chart's clock, and everything after is addition.
 */

import { gogFromZonedTime, gogToZonedTime } from '@guildofgleks/ui/shared/date';

/** How much time a chart shows at once; `'fit'` is the whole plan in the width there is. */
export type GogGanttZoom = 'day' | 'week' | 'month' | 'quarter' | 'fit';

export type GanttUnit = 'day' | 'week' | 'month' | 'quarter' | 'year';

const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

const dayNumber = (year: number, month: number, day: number): number =>
  Math.round(Date.UTC(year, month, day) / DAY_MS);

/** The day as a `Date` at midnight UTC, for formatters set to that zone. */
export const utcDateOf = (day: number): Date => new Date(day * DAY_MS);

/**
 * The day `value` is on, or `null` when it cannot be read. `'2026-12-25'` is that day whatever the zone;
 * anything else is an instant, read on `timeZone`'s clock, or on the browser's for `null`.
 */
export function readDay(value: unknown, timeZone: string | null): number | null {
  if (value === null || value === undefined || value === '') return null;
  const only = typeof value === 'string' ? DATE_ONLY.exec(value) : null;
  if (only) {
    const [year, month, day] = [Number(only[1]), Number(only[2]) - 1, Number(only[3])];
    const number = dayNumber(year, month, day);
    // `Date.UTC` rolls the 31st of February over into March.
    return utcDateOf(number).getUTCMonth() === month ? number : null;
  }
  const instant = new Date(value as Date | string | number);
  if (Number.isNaN(instant.getTime())) return null;
  const wall = timeZone ? gogToZonedTime(instant, timeZone) : instant;
  return dayNumber(wall.getFullYear(), wall.getMonth(), wall.getDate());
}

/** The start of `day` on `timeZone`'s clock, as an instant. */
export function instantOf(day: number, timeZone: string | null): Date {
  const utc = utcDateOf(day);
  const wall = new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate());
  return timeZone ? gogFromZonedTime(wall, timeZone) : wall;
}

/** 0 = Sunday. The first day of 1970 was a Thursday. */
export const weekdayOf = (day: number): number => (((day + 4) % 7) + 7) % 7;

/** The first day of the unit `day` is in. */
export function startOfUnit(day: number, unit: GanttUnit, firstDayOfWeek: number): number {
  if (unit === 'day') return day;
  if (unit === 'week') return day - ((weekdayOf(day) - firstDayOfWeek + 7) % 7);
  const date = utcDateOf(day);
  const month = date.getUTCMonth();
  const first = { month, quarter: month - (month % 3), year: 0 }[unit];
  return dayNumber(date.getUTCFullYear(), first, 1);
}

/** The first day of the next unit. */
export function nextUnit(day: number, unit: GanttUnit, firstDayOfWeek: number): number {
  const longest = { day: 1, week: 7, month: 31, quarter: 92, year: 366 }[unit];
  return startOfUnit(startOfUnit(day, unit, firstDayOfWeek) + longest, unit, firstDayOfWeek);
}

/** A stretch of days on the axis: `from` counts from the axis' own start. */
export interface GanttSegment {
  /** The first day of it that is drawn. */
  readonly day: number;
  readonly from: number;
  readonly days: number;
}

/** Cuts `[start, end)` where a unit begins. */
export function segmentsOf(
  start: number,
  end: number,
  unit: GanttUnit,
  firstDayOfWeek: number,
): GanttSegment[] {
  const segments: GanttSegment[] = [];
  for (let day = start; day < end;) {
    const next = Math.min(nextUnit(day, unit, firstDayOfWeek), end);
    segments.push({ day, from: day - start, days: next - day });
    day = next;
  }
  return segments;
}

/** The runs of days in `[start, end)` whose weekday is in `closed`. */
export function closedRuns(
  start: number,
  end: number,
  closed: ReadonlySet<number>,
): GanttSegment[] {
  const runs: GanttSegment[] = [];
  let from: number | null = null;
  for (let day = start; day <= end; day++) {
    const shut = day < end && closed.has(weekdayOf(day));
    if (shut) from ??= day;
    else if (from !== null) {
      runs.push({ day: from, from: from - start, days: day - from });
      from = null;
    }
  }
  return runs;
}

export interface GanttAxis {
  readonly start: number;
  /** Exclusive. */
  readonly end: number;
  readonly days: number;
  /** The lower line of the header, and the grid's lines. */
  readonly minor: GanttUnit;
  readonly major: GanttUnit;
}

const UNITS: Readonly<Record<Exclude<GogGanttZoom, 'fit'>, readonly [GanttUnit, GanttUnit]>> = {
  day: ['day', 'month'],
  week: ['week', 'month'],
  month: ['month', 'year'],
  quarter: ['quarter', 'year'],
};

/** Fewer days than this would leave the end of a usual screen empty at the default widths. */
const LEAST_DAYS: Readonly<Record<Exclude<GogGanttZoom, 'fit'>, number>> = {
  day: 42,
  week: 126,
  month: 365,
  quarter: 1096,
};

/** What a label of the header's lower line needs, in px: "23", "Dec 23", "Dec". */
const LABEL_WIDTH = { day: 24, week: 56, month: 40 };

/** What stands after the last bar, in px: its progress, and a line that goes around it. */
const TAIL_WIDTH = 56;

/** The finest units whose labels fit when a day is `width` px. */
function fitUnits(width: number): Exclude<GogGanttZoom, 'fit'> {
  if (width >= LABEL_WIDTH.day) return 'day';
  if (width * 7 >= LABEL_WIDTH.week) return 'week';
  return width * 30 >= LABEL_WIDTH.month ? 'month' : 'quarter';
}

/**
 * The days to draw for a plan from `first` to `last`, both included. `room` is what `'fit'` has for
 * them, in px.
 */
export function axisOf(
  first: number,
  last: number,
  zoom: GogGanttZoom,
  firstDayOfWeek: number,
  room: number,
): GanttAxis {
  const scale = zoom === 'fit' ? fitUnits(room / (last - first + 1)) : zoom;
  const [minor, major] = UNITS[scale];
  // By the week where the unit is a day: a plan never starts against the very edge of a week.
  const step: GanttUnit = minor === 'day' ? 'week' : minor;
  let start = startOfUnit(first, step, firstDayOfWeek);
  let end = nextUnit(last, step, firstDayOfWeek);
  if (zoom !== 'fit') {
    start = startOfUnit(start - 1, step, firstDayOfWeek);
    end = nextUnit(end, step, firstDayOfWeek);
    const least = start + LEAST_DAYS[scale];
    if (end < least) end = nextUnit(least - 1, step, firstDayOfWeek);
  } else {
    // A plan that ends with its last unit would have the edge cut that off.
    const tail = Math.min(TAIL_WIDTH, room / 4) / (room || 1);
    while (end - last - 1 < (end - start) * tail) end = nextUnit(end, step, firstDayOfWeek);
  }
  return { start, end, days: end - start, minor, major };
}

/** One task with its accessors read. */
export interface GanttItem<T> {
  readonly task: T;
  readonly value: unknown;
  readonly key: string;
  readonly index: number;
  parent: GanttItem<T> | null;
  readonly children: GanttItem<T>[];
  level: number;
  /** Both ends are days included; `null` when neither the task nor what is under it has a date. */
  span: { readonly start: number; readonly end: number } | null;
  /** The span is its children's: it has no dates of its own. */
  summary: boolean;
}

export interface GanttRead<T> {
  readonly key: (task: T) => unknown;
  readonly parent: (task: T) => unknown;
  readonly start: (task: T) => number | null;
  readonly end: (task: T) => number | null;
}

export interface GanttTree<T> {
  /** In the order given. */
  readonly items: readonly GanttItem<T>[];
  readonly roots: readonly GanttItem<T>[];
}

/**
 * A flat list as a tree. Siblings keep the order given. A task whose parent is not in the list, or is
 * somewhere under the task itself, stands at the top: a mistake in the data must not hide work.
 */
export function ganttTree<T>(tasks: readonly T[], read: GanttRead<T>): GanttTree<T> {
  const items = tasks.map((task, index): GanttItem<T> => {
    const value = read.key(task);
    const start = read.start(task);
    const end = read.end(task);
    const only = start ?? end;
    return {
      task,
      value,
      key: String(value),
      index,
      parent: null,
      children: [],
      level: 1,
      // An end before the start is a mistake too: the task is drawn on its first day.
      span:
        only === null ? null : { start: start ?? only, end: Math.max(end ?? only, start ?? only) },
      summary: false,
    };
  });
  const byKey = new Map<string, GanttItem<T>>();
  for (const item of items) if (!byKey.has(item.key)) byKey.set(item.key, item);

  for (const item of items) {
    const value = read.parent(item.task);
    if (value === null || value === undefined) continue;
    const parent = byKey.get(String(value)) ?? null;
    let above = parent;
    while (above && above !== item) above = above.parent;
    if (!above) item.parent = parent;
  }
  const roots: GanttItem<T>[] = [];
  for (const item of items) (item.parent?.children ?? roots).push(item);

  const settle = (item: GanttItem<T>, level: number): void => {
    item.level = level;
    for (const child of item.children) settle(child, level + 1);
    if (item.span) return;
    const spans = item.children.flatMap((child) => child.span ?? []);
    if (!spans.length) return;
    item.span = {
      start: spans.reduce((least, span) => Math.min(least, span.start), Infinity),
      end: spans.reduce((most, span) => Math.max(most, span.end), -Infinity),
    };
    item.summary = true;
  };
  for (const root of roots) settle(root, 1);
  return { items, roots };
}
