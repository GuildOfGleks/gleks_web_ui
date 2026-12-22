import { getByPath } from '@guildofgleks/ui/shared';

/** A run of one group's rows on a page, by the index of its first. */
export interface GogRowRun<T> {
  value: unknown;
  /** The whole group, or the run alone where the table does not hold the rest. */
  rows: readonly T[];
  /** How many of its rows this page shows. */
  size: number;
  /** Whether it reaches the end of the page. */
  last: boolean;
}

/** Dates are compared by their time and a missing value by being missing. */
function keyOf(row: unknown, field: string): unknown {
  const value = getByPath(row, field);
  return value instanceof Date ? value.getTime() : (value ?? null);
}

/**
 * `rows` by group, each keeping the order it has in `rows`. The groups come in the order `declared`
 * first mentions them, so that sorting the rows does not shuffle the groups as well.
 */
export function groupRows<T>(
  rows: readonly T[],
  field: string,
  declared: readonly T[],
): Map<unknown, T[]> {
  const groups = new Map<unknown, T[]>(declared.map((row) => [keyOf(row, field), []]));
  for (const row of rows) groups.get(keyOf(row, field))?.push(row);
  return groups;
}

/** Where each group starts among the rows of a page, where neighbours with one value are a group. */
export function runsOf<T>(
  page: readonly T[],
  field: string,
  groups: ReadonlyMap<unknown, readonly T[]> | null,
): Map<number, GogRowRun<T>> {
  const runs = new Map<number, GogRowRun<T>>();
  let start = 0;
  for (let index = 1; index <= page.length; index++) {
    const key = keyOf(page[start], field);
    if (index < page.length && keyOf(page[index], field) === key) continue;
    runs.set(start, {
      value: getByPath(page[start], field),
      rows: groups?.get(key) ?? page.slice(start, index),
      size: index - start,
      last: index === page.length,
    });
    start = index;
  }
  return runs;
}
