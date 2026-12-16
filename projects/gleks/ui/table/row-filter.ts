import { getByPath } from '@guildofgleks/ui/shared';

/** The rows with `text` somewhere in one of `fields`, ignoring case. All of them for no text. */
export function filterRows<T>(rows: readonly T[], text: string, fields: readonly string[]): T[] {
  const query = text.trim().toLowerCase();
  if (!query) return [...rows];
  return rows.filter((row) =>
    fields.some((field) => {
      const value = getByPath(row, field);
      // An object has no text of its own: every one of them reads "[object Object]".
      if (value == null || Object.prototype.toString.call(value) === '[object Object]')
        return false;
      return String(value).toLowerCase().includes(query);
    }),
  );
}
