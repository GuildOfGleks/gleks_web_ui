/** A number over `max` as `99+`. Words pass through: capping only makes sense for a count. */
export function badgeText(value: string | number | null | undefined, max: number): string {
  const text = value === null || value === undefined ? '' : String(value).trim();
  return text !== '' && Number(text) > max ? `${max}+` : text;
}
