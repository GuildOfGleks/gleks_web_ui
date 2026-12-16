/**
 * `order`, plus whatever `others` has and it does not, each put after the neighbour it follows in
 * `others`. So a column added since an order was saved turns up where the template declares it, and
 * one that is hidden for now keeps its place in the saved order.
 */
export function mergeOrder(order: readonly string[], others: readonly string[]): string[] {
  const merged = [...new Set(order)];
  others.forEach((field, index) => {
    if (merged.includes(field)) return;
    merged.splice(index === 0 ? 0 : merged.indexOf(others[index - 1]) + 1, 0, field);
  });
  return merged;
}

/** The declared fields in the order the reader asked for; a field with no column is skipped. */
export function applyOrder(order: readonly string[], declared: readonly string[]): string[] {
  return mergeOrder(
    order.filter((field) => declared.includes(field)),
    declared,
  );
}

/** `fields` with the one at `from` moved to the gap `gap`, counted before it is taken out. */
export function moveToGap(fields: readonly string[], from: number, gap: number): string[] {
  const moved = [...fields];
  const [field] = moved.splice(from, 1);
  moved.splice(gap > from ? gap - 1 : gap, 0, field);
  return moved;
}
