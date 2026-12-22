import { getByPath, isSameOptionValue } from '@guildofgleks/ui/shared';
import type { GogColumnFilterMatch } from './column';

/** Whether a row has `text` somewhere in one of `fields`, ignoring case. Every row has no text. */
export function rowMatcher<T>(text: string, fields: readonly string[]): (row: T) => boolean {
  const query = text.trim().toLowerCase();
  return (row) =>
    !query ||
    fields.some((field) => {
      const value = getByPath(row, field);
      // An object has no text of its own: every one of them reads "[object Object]".
      if (value == null || Object.prototype.toString.call(value) === '[object Object]')
        return false;
      return String(value).toLowerCase().includes(query);
    });
}

/** What one column asks of a row. */
export interface ColumnCondition {
  readonly field: string;
  readonly value: unknown;
  readonly match: GogColumnFilterMatch;
}

/** A filter with nothing in it, which asks nothing. */
export const isBlankFilter = (value: unknown): boolean =>
  value == null ||
  (typeof value === 'string' && !value.trim()) ||
  (Array.isArray(value) && !value.length);

/** Whether a row meets every condition. */
export function columnMatcher<T>(conditions: readonly ColumnCondition[]): (row: T) => boolean {
  return (row) =>
    conditions.every(({ field, value, match }) => {
      const cell = getByPath(row, field);
      return typeof match === 'function' ? match(cell, value, row) : meets(cell, value, match);
    });
}

function meets(
  cell: unknown,
  filter: unknown,
  match: 'contains' | 'startsWith' | 'equals',
): boolean {
  // Several values, from a multiselect or in the cell: any one will do.
  if (Array.isArray(filter)) return filter.some((one) => meets(cell, one, match));
  if (Array.isArray(cell)) return cell.some((one) => meets(one, filter, match));
  if (cell == null) return false;
  if (typeof filter !== 'string') {
    if (cell instanceof Date && filter instanceof Date) return +cell === +filter;
    return isSameOptionValue(cell, filter);
  }
  if (Object.prototype.toString.call(cell) === '[object Object]') return false;
  const text = String(cell).trim().toLowerCase();
  const query = filter.trim().toLowerCase();
  if (match === 'equals') return text === query;
  return match === 'startsWith' ? text.startsWith(query) : text.includes(query);
}
