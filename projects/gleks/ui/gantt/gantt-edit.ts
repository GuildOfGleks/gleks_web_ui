/** What `gog-gantt` can change, and the arithmetic of it, apart from the component. */

import type { GogGanttLinkType } from './gantt-links';

/** What a reader may be offered: `'resize'` is either end, `'link'` is making one and removing one. */
export type GogGanttChangeKind = 'move' | 'resize' | 'progress' | 'link';

/** What `canPlace` is asked about: a task, and the days it would take. Both ends are included. */
export interface GogGanttPlace<T = unknown> {
  readonly change: 'move' | 'resize';
  readonly task: T;
  readonly start: Date;
  readonly end: Date;
}

/** What the reader asked for, as `saveChange` gets it. A date is the start of its day, and `end` is the last one. */
export type GogGanttChange<T = unknown, L = unknown> =
  | {
      readonly change: 'move' | 'resize';
      readonly task: T;
      readonly start: Date;
      readonly end: Date;
      readonly previousStart: Date;
      readonly previousEnd: Date;
    }
  | {
      readonly change: 'progress';
      readonly task: T;
      readonly progress: number;
      readonly previousProgress: number;
    }
  | {
      readonly change: 'link';
      /** The task that goes first. */
      readonly from: T;
      readonly to: T;
      readonly type: GogGanttLinkType;
    }
  | { readonly change: 'unlink'; readonly link: L };

/** The answer to a change: a promise, or an observable, whose first value or completion is a yes. */
export type GogGanttSaveResult =
  | Promise<unknown>
  | {
      subscribe(observer: {
        next: (value: unknown) => void;
        error: (error: unknown) => void;
        complete: () => void;
      }): unknown;
    };

export type GanttEditMode = 'move' | 'start' | 'end' | 'progress' | 'link';

export interface GanttSpan {
  readonly start: number;
  readonly end: number;
}

/** The days a task takes when `mode` goes by `days`. An end never passes the other one. */
export function shiftSpan(span: GanttSpan, mode: GanttEditMode, days: number): GanttSpan {
  if (mode === 'start') return { ...span, start: Math.min(span.start + days, span.end) };
  if (mode === 'end') return { ...span, end: Math.max(span.end + days, span.start) };
  return { start: span.start + days, end: span.end + days };
}

/** One step of the progress, in percent. By eye nobody means 43. */
export const PROGRESS_STEP = 5;

export const clampProgress = (value: number): number => Math.min(Math.max(value, 0), 100);

/**
 * Calls `save` and tells how it ended, once. An observable is not unsubscribed from, even when the chart is gone: that
 * would abort the request, and the change with it.
 */
export function settleSave(
  save: () => GogGanttSaveResult,
  done: () => void,
  failed: (error: unknown) => void,
): void {
  let open = true;
  const once = (end: () => void): void => {
    if (!open) return;
    open = false;
    end();
  };
  const error = (reason: unknown): void => once(() => failed(reason));
  try {
    const result = save();
    if ('subscribe' in result) {
      result.subscribe({ next: () => once(done), error, complete: () => once(done) });
    } else {
      result.then(() => once(done), error);
    }
  } catch (reason) {
    error(reason);
  }
}
