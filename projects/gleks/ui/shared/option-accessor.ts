/**
 * How a collection-driven component reads one field off a consumer's own object.
 *
 * A `string` is a property name, or a dot-path into a nested one (`'profile.city'`). A function
 * is anything else. This is what lets `gog-select` / `gog-multiselect` take a consumer's real
 * DTO instead of forcing everything through a `{ id, name }` shape first.
 */
export type GogOptionAccessor<TOption, TResult> = string | ((option: TOption) => TResult);

/** Resolves `field` against `source`, following dot-paths (e.g. `"address.city"`). */
export function getByPath(source: unknown, field: string): unknown {
  if (!field.includes('.')) return (source as Record<string, unknown> | null)?.[field];

  let value: unknown = source;
  for (const key of field.split('.')) {
    if (value == null) return undefined;
    value = (value as Record<string, unknown>)[key];
  }
  return value;
}

/** Applies an accessor — a property path or a function — to one option. */
export function readOption<TOption, TResult>(
  option: TOption,
  accessor: GogOptionAccessor<TOption, TResult>,
): TResult {
  return typeof accessor === 'function'
    ? accessor(option)
    : (getByPath(option, accessor) as TResult);
}

/** A string, a number or a boolean: an option with no fields to read, so it is its own text and value. */
function isPlainOption(option: unknown): boolean {
  return typeof option === 'string' || typeof option === 'number' || typeof option === 'boolean';
}

/** An option's text. A property path means nothing to a plain option; a function still gets it. */
export function readOptionLabel<TOption>(
  option: TOption,
  accessor: GogOptionAccessor<TOption, string>,
): string {
  return typeof accessor !== 'function' && isPlainOption(option)
    ? String(option)
    : readOption(option, accessor);
}

/** The value an option stands for: what the accessor reads, or the option itself for `null` or a plain one. */
export function readOptionValue<TOption, TResult>(
  option: TOption,
  accessor: GogOptionAccessor<TOption, TResult> | null,
): TOption | TResult {
  if (accessor === null) return option;
  return typeof accessor !== 'function' && isPlainOption(option)
    ? option
    : readOption(option, accessor);
}

/**
 * Whether two resolved option values refer to the same option.
 *
 * Primitives are compared as strings, so a `formControl` holding `'1'` still matches an option
 * whose value is the number `1` — the library behaved this way before option values could be
 * anything, and forms routinely stringify. Objects are compared by identity instead: coercing
 * them would make every plain object equal to every other (`"[object Object]"`).
 */
export function isSameOptionValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a == null || b == null) return false;
  if (typeof a === 'object' || typeof b === 'object') return false;
  return String(a) === String(b);
}
