/** One pane as a drag finds it, in px. */
export interface MeasuredPane {
  readonly size: number;
  readonly min: number;
  readonly max: number;
}

/**
 * The share of each of `count` panes, in percent. A pane without one gets the average of the rest,
 * and what does not add up to 100 is scaled to.
 */
export function shareOut(given: readonly number[], count: number): number[] {
  const known = given.slice(0, count).map((size) => (size > 0 ? size : 0));
  const sum = known.reduce((total, size) => total + size, 0);
  if (!sum) return Array.from({ length: count }, () => 100 / count);
  const sizes = Array.from({ length: count }, (_, i) => known[i] ?? sum / known.length);
  const total = sizes.reduce((all, size) => all + size, 0);
  return sizes.map((size) => (size / total) * 100);
}

/** The shares once the handle after pane `index` has moved by `delta` px. Only its two neighbours change. */
export function moveHandle(
  panes: readonly MeasuredPane[],
  index: number,
  delta: number,
): readonly number[] {
  const before = panes[index];
  const after = panes[index + 1];
  const lowest = Math.max(before.min - before.size, after.size - after.max);
  const highest = Math.min(before.max - before.size, after.size - after.min);
  // Limits that contradict each other leave no way to go.
  const by = lowest > highest ? 0 : Math.min(Math.max(delta, lowest), highest);
  const sizes = panes.map((pane) => pane.size);
  sizes[index] += by;
  sizes[index + 1] -= by;
  const total = sizes.reduce((all, size) => all + size, 0);
  return total ? sizes.map((size) => Math.round((size / total) * 10000) / 100) : sizes;
}
