/** The routing of `gog-gantt`'s links, as pure functions. In px, from the first row's start edge. */

/**
 * What waits for what: `'FS'`, the second starts when the first finishes; `'SS'`, they start together;
 * `'FF'`, they finish together; `'SF'`, the second finishes when the first starts.
 */
export type GogGanttLinkType = 'FS' | 'SS' | 'FF' | 'SF';

export const GANTT_LINK_TYPES: readonly GogGanttLinkType[] = ['FS', 'SS', 'FF', 'SF'];

/** How far a line goes straight out of a bar before it turns. */
const STUB = 12;
/** The arrow's length, and half its width. */
const ARROW = 6;
const ARROW_HALF = 4;

/** Whether the link takes hold of the first task's end, and of the second one's. */
export const leavesEnd = (type: GogGanttLinkType): boolean => type[0] === 'F';
export const entersEnd = (type: GogGanttLinkType): boolean => type[1] === 'F';

/** A bar as a link sees it: its two edges and the middle of its row. */
export interface GanttLinkBar {
  readonly start: number;
  readonly end: number;
  readonly y: number;
}

/**
 * The line from one bar to another as an SVG path, with its arrow. Only right angles: out of the bar, along,
 * and into the other. When the way straight there would cross either bar, it goes round
 * between the rows, on the first bar's side of the second.
 */
export function ganttLinkPath(
  from: GanttLinkBar,
  to: GanttLinkBar,
  type: GogGanttLinkType,
  rowHeight: number,
): string {
  const x1 = leavesEnd(type) ? from.end : from.start;
  const x2 = entersEnd(type) ? to.end : to.start;
  // Away from the bar on both sides: 1 is towards later days.
  const out = leavesEnd(type) ? 1 : -1;
  const into = entersEnd(type) ? 1 : -1;
  const a = x1 + out * STUB;
  const b = x2 + into * STUB;

  let way: string;
  if (out === into) {
    way = `H${out === 1 ? Math.max(a, b) : Math.min(a, b)}V${to.y}`;
  } else if (out === 1 ? a <= b : a >= b) {
    way = `H${a}V${to.y}`;
  } else {
    const between = to.y - (Math.sign(to.y - from.y) * rowHeight) / 2;
    way = `H${a}V${between}H${b}V${to.y}`;
  }
  const back = x2 + into * ARROW;
  return `M${x1} ${from.y}${way}H${x2}M${back} ${to.y - ARROW_HALF}L${x2} ${to.y}L${back} ${to.y + ARROW_HALF}`;
}
