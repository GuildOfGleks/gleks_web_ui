import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  contentChildren,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  NgZone,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

import { GogButtonComponent } from '@guildofgleks/ui/button';
import { GogButtonToggleGroupComponent } from '@guildofgleks/ui/button-toggle';
import {
  GogContextMenuComponent,
  GogContextMenuContentDirective,
  GogContextMenuTriggerDirective,
} from '@guildofgleks/ui/context-menu';
import { GogIconComponent } from '@guildofgleks/ui/icon';
import { GogMenuItemDirective } from '@guildofgleks/ui/menu';
import { GogProgressbarComponent } from '@guildofgleks/ui/progressbar';
import { GogScrollComponent } from '@guildofgleks/ui/scroll';
import {
  getByPath,
  GOG_CONFIG,
  GOG_FOCUSABLE,
  type GogOptionAccessor,
  type GogSeverity,
  type GogSize,
  gogWarnIfUnnamed,
  nextGogControlId,
  readOption,
  resolveConfigured,
} from '@guildofgleks/ui/shared';
import { gogResolveTimeZone, localeFirstDayOfWeek } from '@guildofgleks/ui/shared/date';
import { GogVirtualWindow } from '@guildofgleks/ui/shared/virtual';
import { GogTooltipDirective } from '@guildofgleks/ui/tooltip';

import {
  clampProgress,
  type GanttEditMode,
  type GanttSpan,
  type GogGanttChange,
  type GogGanttChangeKind,
  type GogGanttPlace,
  type GogGanttSaveResult,
  PROGRESS_STEP,
  settleSave,
  shiftSpan,
} from './gantt-edit';
import {
  axisOf,
  closedRuns,
  type GanttItem,
  type GanttSegment,
  ganttTree,
  type GanttUnit,
  type GogGanttZoom,
  instantOf,
  readDay,
  segmentsOf,
  utcDateOf,
} from './gantt-layout';
import {
  entersEnd,
  GANTT_LINK_TYPES,
  type GanttLinkBar,
  ganttLinkPath,
  type GogGanttLinkType,
  leavesEnd,
} from './gantt-links';
import {
  type GogGanttBarContext,
  GogGanttBarDirective,
  type GogGanttCellContext,
  GogGanttColumnComponent,
  GogGanttTooltipDirective,
} from './gantt-slots';

type DateValue = Date | string | number | null | undefined;

const DEFAULT_LOCALE = 'en-US';
const SEVERITIES: readonly GogSeverity[] = ['accent', 'success', 'danger', 'warning', 'info'];
const ZOOMS: readonly GogGanttZoom[] = ['day', 'week', 'month', 'quarter', 'fit'];

/** One arrow key's step on the divider, in px, and the larger one with Shift. */
const STEP = 10;
const LARGE_STEP = 50;
/** What stays of the list and of the days, however far the divider goes. */
const LEAST_LIST = 96;
const LEAST_DAYS_WIDTH = 96;
const DEFAULT_ROOM = 800;
/** With `virtualize`, the rows drawn until there is a height to work out how many are in sight. */
const SEED_ROWS = 30;

const CHANGES: readonly GogGanttChangeKind[] = ['move', 'resize', 'progress', 'link'];
/** How far a press must travel before it is a drag rather than a click, in px. */
const DRAG_THRESHOLD = 4;
/** How near the days' edge a drag scrolls them, and by how much a frame, in px. */
const SCROLL_EDGE = 24;
const SCROLL_STEP = 8;
/** What Shift makes of one step in the menu's edits: a week of days, and this many steps of progress. */
const LARGE_PROGRESS = 4;
/** Where along the other bar a new link takes its end and not its start. */
const END_PART = 2 / 3;

const DEFAULT_LABELS = {
  today: 'Today',
  dayView: 'Day',
  weekView: 'Week',
  monthView: 'Month',
  quarterView: 'Quarter',
  fitView: 'All',
  ganttZooms: 'Scale',
  ganttTask: 'Task',
  ganttDays: 'Schedule',
  ganttList: 'Task list width',
  ganttProgress: (percent: number): string => `${percent}% done`,
  ganttNoDates: 'No dates',
  ganttWaitsFor: (tasks: string, type: GogGanttLinkType): string =>
    ({
      FS: `waits for ${tasks}`,
      SS: `starts with ${tasks}`,
      FF: `finishes with ${tasks}`,
      SF: `finishes once ${tasks} starts`,
    })[type],
  ganttFollowedBy: (tasks: string): string => `followed by ${tasks}`,
  quarter: (quarter: number): string => `Q${quarter}`,
  expandAll: 'Expand all',
  collapseAll: 'Collapse all',
  loadingTasks: 'Loading tasks',
  moveEvent: 'Move',
  resizeEvent: 'Change end',
  cancel: 'Cancel',
  placeUnavailable: 'Not available here',
  ganttActions: 'Task actions',
  ganttChangeStart: 'Change start',
  ganttChangeProgress: 'Change progress',
  ganttLink: 'Link to…',
  ganttUnlink: (task: string): string => `Remove the link to "${task}"`,
  ganttLinkType: (type: GogGanttLinkType): string =>
    ({
      FS: 'Finish to start',
      SS: 'Start to start',
      FF: 'Finish to finish',
      SF: 'Start to finish',
    })[type],
  ganttEditing: (task: string, change: GanttEditMode, value: string): string =>
    ({
      move: `Moving "${task}": ${value}`,
      start: `Changing the start of "${task}": ${value}`,
      end: `Changing the end of "${task}": ${value}`,
      progress: `Progress of "${task}": ${value}`,
      link: `Linking "${task}": choose the task that comes after it`,
    })[change],
  ganttEditHint: 'Arrow keys, with Shift for more. Enter saves, Escape cancels.',
  ganttStep: (change: GanttEditMode, more: boolean): string =>
    change === 'progress' ? (more ? 'More' : 'Less') : more ? 'Later' : 'Earlier',
  ganttSave: 'Save',
  ganttSaving: 'Saving',
  ganttSaved: (task: string): string => `${task}: saved`,
  ganttNotSaved: (task: string): string => `${task}: not saved, and put back`,
};

interface Bar<T> {
  /** Days from the axis' start to its first one, and how many it covers. */
  readonly from: number;
  readonly days: number;
  readonly milestone: boolean;
  readonly summary: boolean;
  readonly variant: GogSeverity;
  readonly color: string | null;
  readonly progress: number | null;
  /** What is written beside it: the progress, the days it is dragged to, or that it is being saved. */
  readonly note: string | null;
  readonly waiting: boolean;
  /** Its name in full, for assistive tech. */
  readonly name: string;
  readonly hint: string;
  readonly context: GogGanttBarContext<T>;
}

/** A link whose two tasks are both in the list. */
interface Relation<T, L> {
  /** `null` for one that is being saved, and is not the app's yet. */
  readonly link: L | null;
  readonly index: number;
  readonly type: GogGanttLinkType;
  /** Being made or removed: the server has not answered. */
  readonly waiting: boolean;
  readonly from: GanttItem<T>;
  readonly to: GanttItem<T>;
}

/** A change the reader is making, by dragging or from the menu. Nothing has been asked for yet. */
interface Edit {
  readonly mode: GanttEditMode;
  /** The task's key; for a link, that of the task that goes first. */
  readonly key: string;
  /** From the menu: with arrow keys and buttons, and not with the pointer held. */
  readonly byMenu: boolean;
  readonly origin: GanttSpan | null;
  readonly originProgress: number;
  /** All the days it has been over. The axis keeps them: one that shrank would move the days under the pointer. */
  readonly reach: GanttSpan | null;
  readonly span: GanttSpan | null;
  readonly progress: number | null;
  /** A link's other end, when the pointer is on one, and where the pointer is, in days and px. */
  readonly to: string | null;
  readonly type: GogGanttLinkType;
  readonly point: { readonly day: number; readonly y: number } | null;
  readonly allowed: boolean;
}

/** A change the server has not answered. What it changed is drawn as asked until it does. */
interface Waiting<T, L> {
  readonly id: number;
  readonly change: GogGanttChange<T, L>;
  readonly key?: string;
  readonly span?: GanttSpan | null;
  readonly reach?: GanttSpan | null;
  readonly progress?: number | null;
  readonly from?: string;
  readonly to?: string;
}

/** A press on a bar or on one of its handles that may become a drag. */
interface Press<T> {
  readonly pointerId: number;
  readonly mode: GanttEditMode;
  readonly item: GanttItem<T>;
  /** For a link: out of the bar's end, or of its start. */
  readonly fromEnd: boolean;
  /** Where on the days it was pressed. */
  readonly day: number;
  readonly startX: number;
  readonly startY: number;
  x: number;
  y: number;
  started: boolean;
  frame: number;
  readonly listeners: AbortController;
}

/** What the menu offers for a task. */
interface MenuTarget<T, L> {
  readonly item: GanttItem<T>;
  readonly kinds: ReadonlySet<GogGanttChangeKind>;
  readonly links: readonly { readonly relation: Relation<T, L>; readonly title: string }[];
}

/** What a link is drawn by, in px. */
interface Scale {
  readonly day: number;
  readonly row: number;
  /** From the middle of a milestone's day to the diamond's tip. */
  readonly tip: number;
}

interface Row<T> {
  readonly item: GanttItem<T>;
  readonly id: string;
  readonly title: string;
  readonly open: boolean;
  readonly position: number;
  readonly count: number;
  readonly bar: Bar<T> | null;
  readonly cells: readonly GogGanttCellContext<T>[];
}

interface HeaderCell extends GanttSegment {
  readonly label: string;
}

/**
 * A plan of work, drawn along the days: a tree of tasks on the left, their bars on the right.
 * `docs/gantt.md` has the argument.
 *
 * ```html
 * <gog-gantt ariaLabel="Project plan" [tasks]="tasks()" taskParent="parentId" [(zoom)]="zoom">
 *   <gog-gantt-column field="lead" header="Assignee" />
 * </gog-gantt>
 * ```
 *
 * **It draws the plan and does not make it.** Nothing is sorted, moved or computed but the span of a
 * parent that has no dates of its own; what depends on what, and what is critical, the server says.
 *
 * **It offers changes and makes none.** With `readonly` off and a `saveChange`, bars can be dragged,
 * stretched and linked, and a menu does the same from the keyboard. What was asked for is drawn as waiting
 * until `saveChange` answers; then the chart draws `tasks` again, whatever they have become.
 *
 * **It works in whole days, and the end is the last one, included** — as a finish date is said.
 * `gog-scheduler` works in hours, and its end is exclusive.
 */
@Component({
  selector: 'gog-gantt',
  imports: [
    GogButtonComponent,
    GogButtonToggleGroupComponent,
    GogContextMenuComponent,
    GogContextMenuContentDirective,
    GogContextMenuTriggerDirective,
    GogIconComponent,
    GogMenuItemDirective,
    GogProgressbarComponent,
    GogScrollComponent,
    GogTooltipDirective,
    NgTemplateOutlet,
  ],
  templateUrl: './gantt.component.html',
  styleUrl: './gantt.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'hostClasses()',
    '[attr.aria-busy]': 'loading() ? "true" : null',
    // On the host, where the day's width is worked out from both.
    '[style.--gog-gantt-list-width]': 'listWidth()',
    '[style.--gog-gantt-days]': 'axis()?.days ?? 1',
    '(keydown.escape)': 'onEscape($event)',
  },
})
export class GogGanttComponent<T = unknown, L = unknown> {
  /** A flat list; siblings are drawn in the order given. Never changed. */
  readonly tasks = input<readonly T[]>([]);
  /** Unique in the list. What `taskParent` and `expanded` hold. */
  readonly taskKey = input<GogOptionAccessor<T, unknown>>('id');
  /** The parent's key. One that is not in the list, or that makes a circle, puts the task at the top. */
  readonly taskParent = input<GogOptionAccessor<T, unknown>>('parent');
  readonly taskTitle = input<GogOptionAccessor<T, string | null | undefined>>('title');
  /** The first day. `'2026-12-21'` is that day in every zone; anything with an hour is an instant. */
  readonly taskStart = input<GogOptionAccessor<T, DateValue>>('start');
  /** **The last day, included.** */
  readonly taskEnd = input<GogOptionAccessor<T, DateValue>>('end');
  /** 0 to 100. */
  readonly taskProgress = input<GogOptionAccessor<T, number | null | undefined>>('progress');
  /** A diamond on the task's day. */
  readonly taskMilestone = input<GogOptionAccessor<T, boolean | null | undefined>>('milestone');
  /** The bar's colour. Anything that is not a `GogSeverity` is `'accent'`. */
  readonly taskVariant = input<GogOptionAccessor<T, GogSeverity | null | undefined>>('variant');
  /** A CSS colour, such as a status' from the server; it wins over `taskVariant`. */
  readonly taskColor = input<GogOptionAccessor<T, string | null | undefined> | null>(null);

  /** `true` on a task that cannot be changed while the rest can. */
  readonly taskReadonly = input<GogOptionAccessor<T, boolean | null | undefined>>('readonly');

  /** What waits for what, by the tasks' keys. One to a task that is not in sight is not drawn. */
  readonly links = input<readonly L[]>([]);
  /** The key of the task that goes first. */
  readonly linkFrom = input<GogOptionAccessor<L, unknown>>('from');
  readonly linkTo = input<GogOptionAccessor<L, unknown>>('to');
  /** Anything that is not a `GogGanttLinkType` is `'FS'`: the second starts when the first finishes. */
  readonly linkType = input<GogOptionAccessor<L, GogGanttLinkType | null | undefined>>('type');

  /** Over the first column. Unset, falls back to `GOG_CONFIG.labels.ganttTask`, then to `'Task'`. */
  readonly titleHeader = input<string | undefined>(undefined);
  /** The first column's width: any CSS length. */
  readonly titleWidth = input('16rem');

  /** How much time is shown: `'fit'` is the whole plan in the width there is. */
  readonly zoom = model<GogGanttZoom>('week');
  /** The toolbar's switch, in this order; one or none hides it. */
  readonly zooms = input<readonly GogGanttZoom[]>(ZOOMS);
  /** The keys of the tasks that are open; `null` is all of them. */
  readonly expanded = model<readonly unknown[] | null>(null);
  /** Weekdays shaded where days can be told apart, 0 = Sunday: `[0, 6]`. A bar still counts them. */
  readonly closedDays = input<readonly number[]>([]);
  /** Off, and with a `saveChange`, the reader can change the plan. */
  readonly readonly = input(true, { transform: booleanAttribute });
  /** What the reader is offered, of the four. Without `'link'` no link can be made or removed. */
  readonly changes = input<readonly GogGanttChangeKind[]>(CHANGES);
  /** Says no to days a task may not take, as it is dragged over them. */
  readonly canPlace = input<((place: GogGanttPlace<T>) => boolean) | null>(null);
  /**
   * Asks the server for a change. Until it answers, the chart draws what was asked for as waiting, and the task takes no
   * other change. Put the new `tasks` in place before the answer ends: that is what is drawn next. An error
   * puts the task back and comes out of `gogSaveError`.
   */
  readonly saveChange = input<((change: GogGanttChange<T, L>) => GogGanttSaveResult) | null>(null);
  /** The tasks are being fetched: a bar on the toolbar, and the chart inert and dim. */
  readonly loading = input(false, { transform: booleanAttribute });
  /**
   * Draws only the rows in sight, for a plan of many hundreds. The chart needs a height for it, which it has unless
   * `--gog-gantt-max-height` was taken away. The browser's own search finds only what is drawn.
   */
  readonly virtualize = input(false, { transform: booleanAttribute });
  readonly size = input<GogSize>('md');
  /** Unset, falls back to `GOG_CONFIG.datepicker.locale`, then to `'en-US'`. */
  readonly locale = input<string | undefined>(undefined);
  /** 0 = Sunday. Unset, `GOG_CONFIG.datepicker.firstDayOfWeek`, then the locale's own. */
  readonly firstDayOfWeek = input<number | undefined>(undefined);
  /** IANA zone the days are read in. Unset, `GOG_CONFIG.datepicker.timeZone`, then the browser's. */
  readonly timeZone = input<string | undefined>(undefined);
  /** Names the chart for assistive tech. */
  readonly ariaLabel = input('');

  /** A task was pressed, on its bar or in the list, or Enter on its row. */
  readonly gogTaskClick = output<T>();
  /** A link's line was pressed. For the pointer alone: the lines are not in the tab order. */
  readonly gogLinkClick = output<L>();
  /** `saveChange` failed. The chart has put back what it drew, and said so to assistive tech. */
  readonly gogSaveError = output<{ change: GogGanttChange<T, L>; error: unknown }>();

  protected readonly columns = contentChildren(GogGanttColumnComponent);
  private readonly barSlot = contentChild<GogGanttBarDirective<T>>(GogGanttBarDirective);
  private readonly tooltipSlot =
    contentChild<GogGanttTooltipDirective<T>>(GogGanttTooltipDirective);
  protected readonly barTemplate = computed(() => this.barSlot()?.templateRef ?? null);
  protected readonly tooltipTemplate = computed(() => this.tooltipSlot()?.templateRef ?? null);

  private readonly config = inject(GOG_CONFIG);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly scroller = viewChild.required('scroller', {
    read: ElementRef<HTMLElement>,
  });
  private readonly canvas = viewChild.required<ElementRef<HTMLElement>>('canvas');
  private readonly grid = viewChild.required<ElementRef<HTMLElement>>('grid');
  private readonly uid = nextGogControlId('gog-gantt');
  private readonly injector = inject(Injector);
  private readonly ngZone = inject(NgZone);

  protected readonly labels = computed(() => {
    const configured = Object.entries(this.config.labels ?? {}).filter(
      ([name, value]) => name in DEFAULT_LABELS && value !== undefined,
    );
    return { ...DEFAULT_LABELS, ...Object.fromEntries(configured) } as typeof DEFAULT_LABELS;
  });

  private readonly resolvedLocale = computed(() =>
    resolveConfigured(this.locale(), this.config.datepicker?.locale, DEFAULT_LOCALE),
  );
  private readonly zone = computed(() =>
    gogResolveTimeZone(resolveConfigured(this.timeZone(), this.config.datepicker?.timeZone, '')),
  );
  private readonly weekStart = computed(() =>
    resolveConfigured(
      this.firstDayOfWeek(),
      this.config.datepicker?.firstDayOfWeek,
      localeFirstDayOfWeek(this.resolvedLocale()),
    ),
  );
  private readonly formats = computed(() => {
    const format = (options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat =>
      new Intl.DateTimeFormat(this.resolvedLocale(), { ...options, timeZone: 'UTC' });
    return {
      dates: format({ dateStyle: 'medium' }),
      day: format({ day: 'numeric' }),
      week: format({ day: 'numeric', month: 'short' }),
      month: format({ month: 'short' }),
      monthOfYear: format({ month: 'long', year: 'numeric' }),
      year: format({ year: 'numeric' }),
      list: new Intl.ListFormat(this.resolvedLocale(), { type: 'conjunction' }),
    };
  });

  /**
   * The same few days come up in every task and at every step of a drag, and `Intl` is slow: it was 60% of the time a drag
   * took. So each is worked out once for a locale and a zone.
   */
  private readonly instants = computed(() => {
    const zone = this.zone();
    const known = new Map<number, number>();
    return (day: number): Date => {
      let time = known.get(day);
      if (time === undefined) known.set(day, (time = instantOf(day, zone).getTime()));
      // A new one each time: a `Date` can be changed by whoever is given it.
      return new Date(time);
    };
  });
  private readonly ranges = computed(() => {
    const { dates } = this.formats();
    const known = new Map<string, string>();
    return (start: number, end: number): string => {
      const key = `${start} ${end}`;
      let text = known.get(key);
      if (text === undefined) {
        known.set(key, (text = dates.formatRange(utcDateOf(start), utcDateOf(end))));
      }
      return text;
    };
  });

  /** Known in the browser only, so that a page rendered yesterday hydrates as it was rendered. */
  protected readonly today = signal<number | null>(null);

  // ── What is being changed ─────────────────────────────────────────────────────

  protected readonly editing = computed(
    () => !this.readonly() && this.saveChange() !== null && !this.loading(),
  );
  /** Every way a link can be made leaves a dot at the bars' ends, which the percent makes way for. */
  protected readonly linking = computed(() => this.editing() && this.changes().includes('link'));
  protected readonly edit = signal<Edit | null>(null);
  protected readonly menuEdit = computed(() => (this.edit()?.byMenu ? this.edit() : null));
  private readonly waiting = signal<readonly Waiting<T, L>[]>([]);
  private saves = 0;
  private press: Press<T> | null = null;
  /** Set when a drag ends, so that the click the same press makes is not also a press. */
  private suppressClick = false;
  /** The task whose handles are drawn: the one the pointer was last on. */
  private readonly hovered = signal<string | null>(null);
  /** At the scale of `'fit'`, growing days would run away from the pointer, so they wait for the drop. */
  private readonly heldPlan = signal<{ first: number; last: number } | null>(null);
  /** The last answer, for assistive tech. */
  private readonly said = signal('');

  /** The tasks drawn as asked for and not as given. */
  private readonly held = computed(() => {
    const edit = this.edit();
    const held = new Map<string, { span?: GanttSpan | null; progress?: number | null }>();
    for (const { key, span, progress } of this.waiting()) {
      if (key !== undefined) held.set(key, { span, progress });
    }
    if (edit && edit.mode !== 'link') held.set(edit.key, edit);
    return held;
  });

  private readonly tree = computed(() => {
    const held = this.held();
    const zone = this.zone();
    const [key, parent] = [this.taskKey(), this.taskParent()];
    const [start, end] = [this.taskStart(), this.taskEnd()];
    return ganttTree(this.tasks(), {
      key: (task) => readOption(task, key),
      parent: (task) => readOption(task, parent),
      start: (task) =>
        held.get(String(readOption(task, key)))?.span?.start ??
        readDay(readOption(task, start), zone),
      end: (task) =>
        held.get(String(readOption(task, key)))?.span?.end ?? readDay(readOption(task, end), zone),
    });
  });
  private readonly byKey = computed(
    () => new Map(this.tree().items.map((item) => [item.key, item])),
  );
  /** The width the days have, in px, for `'fit'` to choose its units by; a guess until measured. */
  private readonly room = signal(DEFAULT_ROOM);
  protected readonly nested = computed(() => this.tree().roots.length < this.tree().items.length);

  /** The plan's first and last day. All of it, not only the open rows: closing a branch must not move the days. */
  private readonly plan = computed(
    () => {
      const held = this.heldPlan();
      if (held) return held;
      let first = Infinity;
      let last = -Infinity;
      const reaches = [this.edit(), ...this.waiting()].map((held) => held?.reach);
      const spans = this.tree().items.map((item) => item.span);
      for (const span of [...spans, ...reaches]) {
        if (!span) continue;
        first = Math.min(first, span.start);
        last = Math.max(last, span.end);
      }
      return first > last ? null : { first, last };
    },
    { equal: (a, b) => a?.first === b?.first && a?.last === b?.last },
  );

  /** The days drawn, or `null` before there is a date to start from. */
  protected readonly axis = computed(() => {
    const today = this.today();
    const plan = this.plan() ?? (today === null ? null : { first: today, last: today });
    if (!plan) return null;
    return axisOf(plan.first, plan.last, this.zoom(), this.weekStart(), this.room());
  });

  private readonly headerOf = (unit: GanttUnit): HeaderCell[] => {
    const axis = this.axis();
    if (!axis) return [];
    return segmentsOf(axis.start, axis.end, unit, this.weekStart()).map((segment) => ({
      ...segment,
      label: this.unitLabel(segment.day, unit, unit === axis.major),
    }));
  };
  protected readonly majorCells = computed(() => this.headerOf(this.axis()?.major ?? 'month'));
  protected readonly minorCells = computed(() => this.headerOf(this.axis()?.minor ?? 'week'));
  protected readonly closedCells = computed(() => {
    const axis = this.axis();
    if (!axis || (axis.minor !== 'day' && axis.minor !== 'week')) return [];
    return closedRuns(axis.start, axis.end, new Set(this.closedDays()));
  });
  /** Days from the axis' start to today, or `null` when it is not among them. */
  protected readonly todayAt = computed(() => {
    const [axis, today] = [this.axis(), this.today()];
    return axis && today !== null && today >= axis.start && today < axis.end
      ? today - axis.start
      : null;
  });

  private readonly relations = computed(() => {
    const byKey = this.byKey();
    const leaving = new Set(
      this.waiting().flatMap(({ change }) => (change.change === 'unlink' ? [change.link] : [])),
    );
    const [from, to, type] = [this.linkFrom(), this.linkTo(), this.linkType()];
    return this.links().flatMap((link, index): Relation<T, L>[] => {
      const first = byKey.get(String(readOption(link, from)));
      const second = byKey.get(String(readOption(link, to)));
      if (!first || !second || first === second) return [];
      const read = readOption(link, type);
      const known = read && GANTT_LINK_TYPES.includes(read) ? read : 'FS';
      return [{ link, index, type: known, from: first, to: second, waiting: leaving.has(link) }];
    });
  });
  /** The links asked for and not answered. */
  private readonly askedRelations = computed(() =>
    this.waiting().flatMap(({ id, change, from, to }): Relation<T, L>[] => {
      const [first, second] = [this.byKey().get(from ?? ''), this.byKey().get(to ?? '')];
      if (change.change !== 'link' || !first || !second) return [];
      const { type } = change;
      return [{ link: null, index: -id, type, from: first, to: second, waiting: true }];
    }),
  );

  /** What each task waits for and what follows it, in words: the lines say it to the eye alone. */
  private readonly linkNames = computed(() => {
    const labels = this.labels();
    const list = this.formats().list;
    const names = new Map<GanttItem<T>, string>();
    const waits = new Map<GanttItem<T>, Map<GogGanttLinkType | null, string[]>>();
    const note = (item: GanttItem<T>, type: GogGanttLinkType | null, other: GanttItem<T>): void => {
      const byType = waits.get(item) ?? new Map<GogGanttLinkType | null, string[]>();
      waits.set(item, byType);
      byType.set(type, [...(byType.get(type) ?? []), this.titleOf(other)]);
    };
    for (const { type, from, to } of this.relations()) note(to, type, from);
    for (const { from, to } of this.relations()) note(from, null, to);
    for (const [item, byType] of waits) {
      const parts = [...byType].map(([type, titles]) =>
        type
          ? labels.ganttWaitsFor(list.format(titles), type)
          : labels.ganttFollowedBy(list.format(titles)),
      );
      names.set(item, parts.join(', '));
    }
    return names;
  });

  private readonly expandedKeys = computed(() => {
    const expanded = this.expanded();
    return expanded && new Set(expanded.map(String));
  });

  protected readonly rows = computed(() => {
    const expanded = this.expandedKeys();
    const fields = this.columns().map((column) => column.field());
    const rows: Row<T>[] = [];
    const add = (siblings: readonly GanttItem<T>[]): void => {
      siblings.forEach((item, index) => {
        const open = item.children.length > 0 && (expanded?.has(item.key) ?? true);
        const title = this.titleOf(item);
        rows.push({
          item,
          id: `${this.uid}-row-${item.index}`,
          title,
          open,
          position: index + 1,
          count: siblings.length,
          bar: this.barOf(item, title),
          cells: fields.map((field) => ({
            $implicit: item.task,
            value: field ? getByPath(item.task, field) : undefined,
          })),
        });
        if (open) add(item.children);
      });
    };
    add(this.tree().roots);
    return rows;
  });

  /** Measured, in the browser: a path cannot be told in a day's width, which is a CSS length. */
  private readonly scale = signal<Scale | null>(null, {
    equal: (a, b) => a?.day === b?.day && a?.row === b?.row && a?.tip === b?.tip,
  });

  // ── Only the rows in sight ────────────────────────────────────────────────────

  private readonly scrollTop = signal(0);
  /** What of the scroller is under the header. */
  private readonly rowsHeight = signal(0);
  private readonly window = new GogVirtualWindow({
    count: computed(() => this.rows().length),
    rowHeight: computed(() => this.scale()?.row ?? 0),
    viewportHeight: this.rowsHeight,
    scrollTop: this.scrollTop,
    overscan: 8,
  });
  private readonly range = computed(
    () => {
      const count = this.rows().length;
      if (!this.virtualize()) return { start: 0, end: count };
      const measured = this.scale() !== null && this.rowsHeight() > 0;
      return measured ? this.window.range() : { start: 0, end: Math.min(count, SEED_ROWS) };
    },
    { equal: (a, b) => a.start === b.start && a.end === b.end },
  );
  protected readonly shownRows = computed(() => {
    const { start, end } = this.range();
    return this.rows().slice(start, end);
  });
  /** The room of the rows that are not drawn, in px, or `null` when all are. */
  protected readonly spacers = computed(() => {
    const row = this.scale()?.row;
    if (!this.virtualize() || !row) return null;
    const { start, end } = this.range();
    return { before: start * row, after: (this.rows().length - end) * row };
  });
  /** With the tab stop's own row not drawn, the grid takes its place. */
  protected readonly gridTabIndex = computed(() => {
    if (!this.virtualize()) return null;
    const active = this.activeRow();
    return active && !this.shownRows().includes(active) ? 0 : -1;
  });
  protected readonly firstIndex = computed(() => this.range().start);
  protected readonly rowCount = computed(() => this.rows().length + 1);

  /** The links between two tasks that are both in the list and both have a bar. */
  private readonly drawnRelations = computed(() => {
    const shown = new Map<GanttItem<T>, number>();
    this.rows().forEach((row, index) => {
      if (row.bar) shown.set(row.item, index);
    });
    return [...this.relations(), ...this.askedRelations()].flatMap((relation) => {
      const [from, to] = [shown.get(relation.from), shown.get(relation.to)];
      return from === undefined || to === undefined ? [] : [{ ...relation, rows: [from, to] }];
    });
  });

  /** The tasks with a line at their end, whose percent makes way for it. */
  protected readonly linkedEnds = computed(() => {
    const ends = new Set<GanttItem<T>>();
    for (const { type, from, to } of this.drawnRelations()) {
      if (leavesEnd(type)) ends.add(from);
      if (entersEnd(type)) ends.add(to);
    }
    return ends;
  });

  /** A row's bar as a link sees it, in px. */
  private edgesOf(row: number, scale: Scale): GanttLinkBar {
    const { from, days, milestone } = this.rows()[row].bar!;
    const y = (row + 0.5) * scale.row;
    if (!milestone) return { start: from * scale.day, end: (from + days) * scale.day, y };
    const middle = (from + 0.5) * scale.day;
    return { start: middle - scale.tip, end: middle + scale.tip, y };
  }

  protected readonly linkPaths = computed(() => {
    const scale = this.scale();
    if (!scale) return [];
    const { start, end } = this.range();
    return (
      this.drawnRelations()
        // Any part of it in sight will do: a long one passes the rows of others.
        .filter(({ rows: [from, to] }) => Math.max(from, to) >= start && Math.min(from, to) < end)
        .map(({ link, index, type, waiting, rows: [from, to] }) => ({
          link,
          index,
          waiting,
          path: ganttLinkPath(this.edgesOf(from, scale), this.edgesOf(to, scale), type, scale.row),
        }))
    );
  });

  /** The link being drawn: to the pointer, or, on a bar that will do, as it would be. */
  protected readonly draftPath = computed(() => {
    const [edit, scale, axis] = [this.edit(), this.scale(), this.axis()];
    if (edit?.mode !== 'link' || !edit.point || !scale || !axis) return null;
    const rows = this.rows();
    const from = rows.findIndex((row) => row.bar && row.item.key === edit.key);
    if (from < 0) return null;
    const bar = this.edgesOf(from, scale);
    const to = rows.findIndex((row) => row.bar && row.item.key === edit.to);
    if (to >= 0 && edit.allowed) {
      return ganttLinkPath(bar, this.edgesOf(to, scale), edit.type, scale.row);
    }
    const x = leavesEnd(edit.type) ? bar.end : bar.start;
    return `M${x} ${bar.y}L${(edit.point.day - axis.start) * scale.day} ${edit.point.y}`;
  });

  /** What of a bar the pointer can take hold of, on the one row it is over. */
  protected readonly handles = computed(() => {
    const item = this.byKey().get(this.hovered() ?? '');
    if (!item || !this.editing() || this.menuEdit()) return null;
    const kinds = this.edit() ? new Set<GogGanttChangeKind>() : this.kindsOf(item);
    return {
      key: item.key,
      resize: kinds.has('resize'),
      progress: kinds.has('progress'),
      link: kinds.has('link'),
    };
  });

  /** In the live region: the change being made from the menu, or how the last one ended. */
  protected readonly statusText = computed(() => {
    const edit = this.menuEdit();
    const item = edit && this.byKey().get(edit.key);
    if (!edit || !item) return this.said();
    const text = this.labels().ganttEditing(this.titleOf(item), edit.mode, this.editValue(edit));
    return edit.allowed ? text : `${text}. ${this.labels().placeUnavailable}`;
  });
  protected readonly linkTypes = computed(() =>
    GANTT_LINK_TYPES.map((id) => ({ id, name: this.labels().ganttLinkType(id) })),
  );

  private readonly activeKey = signal<string | null>(null);
  /** The row that is the tab stop: the one last used, or the nearest parent of it still in sight. */
  protected readonly activeRow = computed(() => {
    const rows = this.rows();
    const key = this.activeKey();
    let item = this.tree().items.find((candidate) => candidate.key === key) ?? null;
    const shown = new Map(rows.map((row) => [row.item, row]));
    while (item && !shown.has(item)) item = item.parent;
    return (item && shown.get(item)) ?? rows[0] ?? null;
  });

  /** Whether there is nothing left to open, which makes the toolbar's button close. */
  protected readonly allOpen = computed(() => {
    const expanded = this.expandedKeys();
    return this.tree().items.every(
      (item) => !item.children.length || (expanded?.has(item.key) ?? true),
    );
  });

  protected readonly zoomOptions = computed(() => {
    const labels = this.labels();
    const names: Record<GogGanttZoom, string> = {
      day: labels.dayView,
      week: labels.weekView,
      month: labels.monthView,
      quarter: labels.quarterView,
      fit: labels.fitView,
    };
    return this.zooms().map((id) => ({ id, name: names[id] }));
  });

  /** Where the reader put the divider, in px from the list's edge. */
  private readonly listSize = signal<number | null>(null);
  /** What the columns ask for, or as much as the reader gave them; half the chart until then. */
  protected readonly listWidth = computed(() => {
    const columns = this.columns().map((column) => column.width());
    const all = `calc(${[this.titleWidth(), ...columns].join(' + ')})`;
    const size = this.listSize();
    return size === null
      ? `min(${all}, 50cqi)`
      : `min(${all}, max(${LEAST_LIST}px, ${size}px), calc(100cqi - ${LEAST_DAYS_WIDTH}px))`;
  });
  private drag: { pointerId: number; start: number; size: number; direction: 1 | -1 } | null = null;

  protected readonly hostClasses = computed(() => {
    const classes = ['gog-gantt', `gog-gantt--${this.size()}`, `gog-gantt--zoom-${this.zoom()}`];
    if (this.loading()) classes.push('gog-gantt--loading');
    const edit = this.edit();
    if (edit && !edit.byMenu) classes.push('gog-gantt--dragging', `gog-gantt--drag-${edit.mode}`);
    if (edit?.byMenu && edit.mode === 'link') classes.push('gog-gantt--picking');
    if (edit?.allowed === false) classes.push('gog-gantt--refused');
    return classes.join(' ');
  });

  /** The day in the middle of what is in sight, which a change of scale keeps there. */
  private centre: number | null = null;
  /**
   * Where the chart itself scrolled to. An edge may have stopped it short of `centre`, and taking that
   * for the reader's choice would lose the day after one coarse scale.
   */
  private placedAt: number | null = null;

  constructor() {
    const zone = this.ngZone;
    const destroyRef = inject(DestroyRef);
    let midnight: ReturnType<typeof setTimeout> | undefined;
    const readToday = (): void => {
      const now = readDay(new Date(), this.zone());
      this.today.set(now);
      if (now === null) return;
      // Outside the zone: a timer hours long would keep the app from ever being stable.
      zone.runOutsideAngular(() => {
        const wait = instantOf(now + 1, this.zone()).getTime() - Date.now();
        midnight = setTimeout(readToday, Math.max(wait, 1000));
      });
    };
    afterNextRender(() => {
      readToday();
      gogWarnIfUnnamed(this.grid().nativeElement, 'gog-gantt', 'Give it an `ariaLabel`.');
      const scroller = this.viewport();
      const remember = (): void => {
        this.rememberCentre();
        if (this.virtualize()) this.followScroll();
      };
      zone.runOutsideAngular(() =>
        scroller.addEventListener('scroll', remember, { passive: true }),
      );
      // Not where there is no layout to measure.
      const resized =
        typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => this.readSizes());
      resized?.observe(scroller);
      const list = this.grid().nativeElement.querySelector('.gog-gantt__list');
      if (list) resized?.observe(list);
      // Its size is the days' width and the rows' height, whatever changed them.
      resized?.observe(this.canvas().nativeElement);
      destroyRef.onDestroy(() => {
        resized?.disconnect();
        clearTimeout(midnight);
        scroller.removeEventListener('scroll', remember);
      });
    });
    // A milestone may come into sight only now, and with it the size its links are drawn by.
    afterRenderEffect(() => {
      if (!this.shownRows().some((row) => row.bar?.milestone)) return;
      if (untracked(() => this.virtualize() && this.scale()?.tip === 0)) this.readScale();
    });
    // A drag also ends in a click, on whatever is under the pointer.
    const onClick = (event: Event): void => {
      if (!this.suppressClick) return;
      event.stopPropagation();
      event.preventDefault();
    };
    this.host.addEventListener('click', onClick, true);
    destroyRef.onDestroy(() => {
      this.destroyed = true;
      this.endPress();
      this.host.removeEventListener('click', onClick, true);
    });
    // Nothing can be asked for any more: the tasks are being fetched, or the app took the right away.
    effect(() => {
      if (!this.editing()) untracked(() => this.cancelEdit());
    });
    // New days or a new scale: the day the reader had in the middle stays there. Until they scroll it
    // is today, or the end of the plan nearest to it: a finished plan must not open on empty days.
    afterRenderEffect(() => {
      const [axis, plan, today] = [this.axis(), this.plan(), this.today()];
      if (!axis || today === null) return;
      const opening = plan ? Math.min(Math.max(today, plan.first), plan.last) : today;
      untracked(() => {
        this.readScale();
        this.scrollToDay(this.centre ?? opening + 0.5);
        this.placedAt = Math.abs(this.viewport().scrollLeft);
      });
    });
  }

  private destroyed = false;

  private followScroll(): void {
    this.scrollTop.set(this.viewport().scrollTop);
    // A row that goes takes the focus with it, and the keyboard would be left with nothing. The grid keeps it.
    const grid = this.grid().nativeElement;
    const focused = grid.ownerDocument.activeElement?.closest('.gog-gantt__row');
    if (
      focused &&
      grid.contains(focused) &&
      !this.shownRows().some(({ id }) => id === focused.id)
    ) {
      grid.focus({ preventScroll: true });
    }
  }

  /** The keyboard on the grid itself, whose row has been scrolled away: back to that row, and on from there. */
  protected onGridKeydown(event: KeyboardEvent): void {
    const row = this.activeRow();
    if (event.target !== event.currentTarget || !row) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (!/^(Arrow|Home$|End$|Enter$)/.test(event.key)) return;
    event.preventDefault();
    const rows = this.rows();
    const to = { Home: rows[0], End: rows[rows.length - 1] }[event.key] ?? row;
    this.focusRow(to);
  }

  /** Opens every task. */
  expandAll(): void {
    this.expanded.set(null);
  }

  collapseAll(): void {
    this.expanded.set([]);
  }

  /** Puts today in the middle, if the plan reaches it. */
  scrollToToday(): void {
    const today = this.today();
    if (this.todayAt() !== null && today !== null) this.scrollToDay(today + 0.5, 'smooth');
  }

  protected selectZoom(value: unknown): void {
    this.zoom.set(value as GogGanttZoom);
  }

  protected toggle(row: Row<T>, open = !row.open): void {
    if (!row.item.children.length || row.open === open) return;
    const parents = this.tree().items.filter((item) => item.children.length);
    const expanded = this.expanded() ?? parents.map((item) => item.value);
    const others = expanded.filter((value) => String(value) !== row.item.key);
    this.expanded.set(open ? [...others, row.item.value] : others);
  }

  protected onToggleClick(row: Row<T>, event: MouseEvent): void {
    if (!row.item.children.length) return;
    event.stopPropagation();
    this.toggle(row);
  }

  protected onRowFocus(row: Row<T>): void {
    this.activeKey.set(row.item.key);
  }

  protected onRowClick(row: Row<T>, event: MouseEvent): void {
    // A button or a link in a custom cell has its own business; the bar and the row are ours.
    const inner = (event.target as Element).closest(GOG_FOCUSABLE);
    const ours = inner === event.currentTarget || inner?.classList.contains('gog-gantt__bar');
    if (inner && !ours) return;
    // The empty days beside a bar are not the task.
    if ((event.target as Element).classList.contains('gog-gantt__days')) return;
    const edit = this.menuEdit();
    if (edit) {
      if (edit.mode === 'link') this.pickLink(row.item);
      return;
    }
    this.gogTaskClick.emit(row.item.task);
  }

  protected onKeydown(row: Row<T>, event: KeyboardEvent): void {
    const target = event.target as Element;
    const onRow = target === event.currentTarget;
    if (!onRow && !target.classList.contains('gog-gantt__bar')) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (this.onEditKeydown(row, event)) return;
    const rows = this.rows();
    const index = rows.indexOf(row);
    const rtl = getComputedStyle(this.host).direction === 'rtl';
    switch (event.key) {
      case 'ArrowDown':
        this.focusRow(rows[index + 1]);
        break;
      case 'ArrowUp':
        this.focusRow(rows[index - 1]);
        break;
      case 'Home':
        this.focusRow(rows[0]);
        break;
      case 'End':
        this.focusRow(rows[rows.length - 1]);
        break;
      case rtl ? 'ArrowLeft' : 'ArrowRight':
        if (row.open) this.focusRow(rows[index + 1]);
        else this.toggle(row, true);
        break;
      case rtl ? 'ArrowRight' : 'ArrowLeft':
        if (row.open) this.toggle(row, false);
        else this.focusRow(rows.find((other) => other.item === row.item.parent));
        break;
      case 'Enter':
        // On a bar it is the button's own click.
        if (!onRow) return;
        this.gogTaskClick.emit(row.item.task);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  protected onDividerDown(event: PointerEvent): void {
    if (event.button !== 0 || this.drag) return;
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    this.drag = {
      pointerId: event.pointerId,
      start: event.clientX,
      size: this.measuredList(),
      direction: getComputedStyle(this.host).direction === 'rtl' ? -1 : 1,
    };
  }

  protected onDividerMove(event: PointerEvent): void {
    const drag = this.drag;
    if (drag?.pointerId !== event.pointerId) return;
    this.listSize.set(drag.size + (event.clientX - drag.start) * drag.direction);
  }

  protected onDividerUp(event: PointerEvent): void {
    if (this.drag?.pointerId !== event.pointerId) return;
    this.drag = null;
    // What it came to between the limits, so that the next arrow key moves it from there.
    if (this.listSize() !== null) this.listSize.set(this.measuredList());
  }

  protected onDividerKeydown(event: KeyboardEvent): void {
    const rtl = getComputedStyle(this.host).direction === 'rtl';
    const step = (event.shiftKey ? LARGE_STEP : STEP) * (rtl ? -1 : 1);
    const delta = { ArrowLeft: -step, ArrowRight: step }[event.key];
    if (delta === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const all = this.measuredList(true);
    this.listSize.set(Math.min(Math.max(this.measuredList() + delta, LEAST_LIST), all));
  }

  // ── Changing the plan ─────────────────────────────────────────────────────────

  /** What of `changes` this task takes now. */
  private kindsOf(item: GanttItem<T>): ReadonlySet<GogGanttChangeKind> {
    const kinds = new Set<GogGanttChangeKind>();
    const locked = readOption(item.task, this.taskReadonly()) === true || this.isWaiting(item.key);
    if (!this.editing() || locked) return kinds;
    const milestone = readOption(item.task, this.taskMilestone()) === true;
    for (const kind of this.changes()) {
      if (kind !== 'link') {
        // A bracket is where its tasks are, and with no dates there is nothing to take hold of.
        if (!item.span || item.summary) continue;
        if (milestone && kind !== 'move') continue;
        if (kind === 'progress' && this.progressOf(item.task) === null) continue;
      }
      kinds.add(kind);
    }
    return kinds;
  }

  private isWaiting(key: string): boolean {
    return this.waiting().some((other) => other.key === key);
  }

  private progressOf(task: T): number | null {
    const read = Number(readOption(task, this.taskProgress()) ?? NaN);
    return Number.isNaN(read) ? null : Math.round(clampProgress(read));
  }

  private startEdit(item: GanttItem<T>, mode: GanttEditMode, byMenu: boolean): void {
    // The days may grow while it lasts, and what is in sight must not move.
    this.placedAt = null;
    this.rememberCentre();
    const progress = mode === 'progress' ? (this.progressOf(item.task) ?? 0) : null;
    this.said.set('');
    this.edit.set({
      mode,
      key: item.key,
      byMenu,
      origin: item.span,
      originProgress: progress ?? 0,
      reach: item.span,
      span: mode === 'progress' || mode === 'link' ? null : item.span,
      progress,
      to: null,
      type: 'FS',
      point: null,
      allowed: true,
    });
  }

  private moveEdit(edit: Edit, span: GanttSpan): void {
    if (edit.span?.start === span.start && edit.span.end === span.end) return;
    const task = this.byKey().get(edit.key)?.task;
    if (task === undefined) return;
    const zone = this.zone();
    const allowed =
      this.canPlace()?.({
        change: edit.mode === 'move' ? 'move' : 'resize',
        task,
        start: instantOf(span.start, zone),
        end: instantOf(span.end, zone),
      }) ?? true;
    const reach = {
      start: Math.min(edit.reach?.start ?? span.start, span.start),
      end: Math.max(edit.reach?.end ?? span.end, span.end),
    };
    this.edit.set({ ...edit, span, reach, allowed });
  }

  /** What an edit has come to, in words. */
  private editValue({ mode, span, progress }: Edit): string {
    if (mode === 'progress') return `${progress}%`;
    if (!span) return '';
    return this.ranges()(span.start, span.end);
  }

  /** Whether a link may go from one to the other: one between two tasks is enough. A circle is the server's to refuse. */
  private canLink(from: GanttItem<T> | undefined, to: GanttItem<T> | undefined): boolean {
    if (!from || !to || from.key === to.key || !this.kindsOf(to).has('link')) return false;
    return ![...this.relations(), ...this.askedRelations()].some(
      (relation) => relation.from.key === from.key && relation.to.key === to.key,
    );
  }

  /** Asks for what the edit came to. `false`: it may not be, and the edit goes on. */
  private commitEdit(edit: Edit): boolean {
    if (!edit.allowed) return false;
    this.edit.set(null);
    const item = this.byKey().get(edit.key);
    const { mode, key, origin, span, progress, originProgress, type } = edit;
    // The task may have gone from `tasks` meanwhile.
    if (!item) return true;
    const { task } = item;
    if (mode === 'link') {
      const other = this.byKey().get(edit.to ?? '');
      if (!other) return true;
      const ends = { from: key, to: other.key };
      this.save({ change: 'link', from: task, to: other.task, type }, ends, [item, other]);
    } else if (mode === 'progress') {
      if (progress === null || progress === originProgress) return true;
      const change = { change: mode, task, progress, previousProgress: originProgress } as const;
      this.save(change, { key, progress }, [item]);
    } else if (span && origin && (span.start !== origin.start || span.end !== origin.end)) {
      const zone = this.zone();
      this.save(
        {
          change: mode === 'move' ? 'move' : 'resize',
          task,
          start: instantOf(span.start, zone),
          end: instantOf(span.end, zone),
          previousStart: instantOf(origin.start, zone),
          previousEnd: instantOf(origin.end, zone),
        },
        { key, span, reach: edit.reach },
        [item],
      );
    }
    return true;
  }

  private save(
    change: GogGanttChange<T, L>,
    held: Omit<Waiting<T, L>, 'id' | 'change'>,
    items: readonly GanttItem<T>[],
  ): void {
    const save = this.saveChange();
    if (!save) return;
    const id = ++this.saves;
    const title = this.formats().list.format(items.map((item) => this.titleOf(item)));
    this.said.set('');
    this.waiting.update((waiting) => [...waiting, { ...held, id, change }]);
    const end = (text: string): void => {
      this.waiting.update((waiting) => waiting.filter((other) => other.id !== id));
      this.said.set(text);
    };
    settleSave(
      () => save(change),
      () => end(this.labels().ganttSaved(title)),
      (error) => {
        // An output of a component that is gone throws.
        if (this.destroyed) return;
        end(this.labels().ganttNotSaved(title));
        this.gogSaveError.emit({ change, error });
      },
    );
  }

  private cancelEdit(): void {
    if (this.press?.started) this.swallowNextClick();
    this.endPress();
    this.edit.set(null);
  }

  protected onEscape(event: Event): void {
    const edit = this.edit();
    if (!edit) return;
    // Ours, and not the dialog's the chart may be in.
    event.stopPropagation();
    event.preventDefault();
    if (edit.byMenu) this.closeMenuEdit();
    else this.cancelEdit();
  }

  // ── … from the menu, for the keyboard and touch

  /** What a right-click, a long press or the menu key is on. `null` leaves the browser's own menu. */
  protected readonly resolveMenuTarget = (element: HTMLElement): MenuTarget<T, L> | null => {
    const id = element.closest('.gog-gantt__row')?.id;
    const item = this.rows().find((row) => row.id === id)?.item;
    if (!item || this.edit()?.byMenu) return null;
    const kinds = this.kindsOf(item);
    const links = !kinds.has('link')
      ? []
      : this.relations().flatMap((relation) => {
          if (relation.waiting || (relation.from !== item && relation.to !== item)) return [];
          const other = relation.from === item ? relation.to : relation.from;
          return this.kindsOf(other).has('link') ? [{ relation, title: this.titleOf(other) }] : [];
        });
    return kinds.size ? { item, kinds, links } : null;
  };

  /** For the menu's template to know what it is handed. */
  protected readonly menuTargets: readonly MenuTarget<T, L>[] = [];

  /** A pen held still opens the menu, and is not a drag after that. */
  protected onMenuOpened(): void {
    if (!this.edit()?.byMenu) this.cancelEdit();
  }

  protected startMenuEdit({ item }: MenuTarget<T, L>, mode: GanttEditMode): void {
    const current = this.byKey().get(item.key);
    if (!current) return;
    this.startEdit(current, mode, true);
    this.focusTask(item.key);
  }

  protected unlink({ relation }: MenuTarget<T, L>['links'][number]): void {
    const { link, from, to } = relation;
    if (link !== null) this.save({ change: 'unlink', link }, {}, [from, to]);
  }

  /** One step of the menu's edit: a day or a week, 5% or 20%. */
  protected nudge(direction: 1 | -1, large = false): void {
    const edit = this.menuEdit();
    if (!edit) return;
    if (edit.mode === 'progress') {
      const step = direction * PROGRESS_STEP * (large ? LARGE_PROGRESS : 1);
      this.edit.set({ ...edit, progress: clampProgress((edit.progress ?? 0) + step) });
    } else if (edit.span) {
      this.moveEdit(edit, shiftSpan(edit.span, edit.mode, direction * (large ? 7 : 1)));
      afterNextRender(
        () =>
          this.rowElement(edit.key)
            ?.querySelector('.gog-gantt__bar')
            ?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }),
        { injector: this.injector },
      );
    }
  }

  protected selectLinkType(type: unknown): void {
    const edit = this.menuEdit();
    if (edit) this.edit.set({ ...edit, type: type as GogGanttLinkType });
  }

  protected saveMenuEdit(): void {
    const edit = this.menuEdit();
    if (edit && this.commitEdit(edit)) this.focusTask(edit.key);
  }

  protected closeMenuEdit(): void {
    const edit = this.menuEdit();
    this.cancelEdit();
    if (edit) this.focusTask(edit.key);
  }

  private pickLink(item: GanttItem<T>): void {
    const edit = this.menuEdit();
    if (!edit) return;
    const allowed = this.canLink(this.byKey().get(edit.key), item);
    if (allowed) this.commitEdit({ ...edit, to: item.key, allowed });
    else this.edit.set({ ...edit, allowed });
  }

  /** Whether the key was the menu edit's. While a link's other end is chosen, the arrows still go between tasks. */
  private onEditKeydown(row: Row<T>, event: KeyboardEvent): boolean {
    const edit = this.menuEdit();
    if (!edit) return false;
    if (edit.mode === 'link') {
      if (event.key !== 'Enter') return false;
      event.preventDefault();
      this.pickLink(row.item);
      return true;
    }
    const forward = getComputedStyle(this.host).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      this.nudge(event.key === forward ? 1 : -1, event.shiftKey);
    } else if (event.key === 'Enter') {
      this.saveMenuEdit();
    } else if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) {
      return false;
    }
    event.preventDefault();
    return true;
  }

  private rowElement(key: string): HTMLElement | null {
    const row = this.rows().find((candidate) => candidate.item.key === key);
    return row ? this.grid().nativeElement.querySelector(`#${row.id}`) : null;
  }

  private focusTask(key: string): void {
    // After the menu has closed, and given focus back to where it was opened.
    afterNextRender(
      () => this.focusRow(this.rows().find((candidate) => candidate.item.key === key)),
      { injector: this.injector },
    );
  }

  // ── … with a mouse or a pen

  protected onBarEnter(row: Row<T>, event: PointerEvent): void {
    if (this.editing() && event.pointerType !== 'touch') this.hovered.set(row.item.key);
  }

  /** Nothing happens until the pointer has gone some way, so that a click stays a click. */
  protected onDaysDown(row: Row<T>, event: PointerEvent): void {
    if (!this.editing() || this.edit() || this.press) return;
    // A finger scrolls, and held still it opens the menu.
    if (event.button !== 0 || event.pointerType === 'touch') return;
    const part = (event.target as Element).closest<HTMLElement>('[data-edit]')?.dataset['edit'];
    if (!part) return;
    const mode = (part.startsWith('link') ? 'link' : part) as GanttEditMode;
    const kind = mode === 'start' || mode === 'end' ? 'resize' : mode;
    if (!this.kindsOf(row.item).has(kind)) return;
    const [x, y] = [event.clientX, event.clientY];
    const listeners = new AbortController();
    const { signal } = listeners;
    this.press = {
      pointerId: event.pointerId,
      mode,
      item: row.item,
      fromEnd: part === 'link-end',
      day: this.dayAt(x),
      startX: x,
      startY: y,
      x,
      y,
      started: false,
      frame: 0,
      listeners,
    };
    // Only while it is down, and outside the zone: a pointer passing over the chart must cost nothing.
    const doc = this.host.ownerDocument;
    this.ngZone.runOutsideAngular(() => {
      doc.addEventListener('pointermove', (move) => this.onPressMove(move), { signal });
      doc.addEventListener('pointerup', (up) => this.onPressUp(up), { signal });
      doc.addEventListener(
        'pointercancel',
        ({ pointerId }) => pointerId === this.press?.pointerId && this.cancelEdit(),
        { signal },
      );
    });
  }

  private onPressMove(event: PointerEvent): void {
    const press = this.press;
    if (press?.pointerId !== event.pointerId) return;
    [press.x, press.y] = [event.clientX, event.clientY];
    if (!press.started) {
      if (Math.hypot(press.x - press.startX, press.y - press.startY) < DRAG_THRESHOLD) return;
      press.started = true;
      try {
        // For the moves outside the window.
        this.host.setPointerCapture?.(event.pointerId);
      } catch {
        // A pointer that is already gone cannot be captured.
      }
      this.host.ownerDocument.getSelection?.()?.removeAllRanges();
      if (this.zoom() === 'fit') this.heldPlan.set(this.plan());
      this.startEdit(press.item, press.mode, false);
      const frame = (): void => {
        if (this.scrollAtEdge(press)) this.followPress(press);
        press.frame = requestAnimationFrame(frame);
      };
      press.frame = requestAnimationFrame(frame);
    }
    this.followPress(press);
  }

  private onPressUp(event: PointerEvent): void {
    const press = this.press;
    if (press?.pointerId !== event.pointerId) return;
    this.endPress();
    if (!press.started) return;
    this.swallowNextClick();
    const edit = this.edit();
    // The app's own function, so back in its zone.
    this.ngZone.run(() => {
      if (!edit || !this.commitEdit(edit)) this.edit.set(null);
    });
  }

  private endPress(): void {
    this.press?.listeners.abort();
    if (this.press?.frame) cancelAnimationFrame(this.press.frame);
    this.press = null;
    this.heldPlan.set(null);
  }

  private swallowNextClick(): void {
    this.suppressClick = true;
    setTimeout(() => (this.suppressClick = false));
  }

  private followPress(press: Press<T>): void {
    const edit = this.edit();
    const axis = this.axis();
    if (!edit || !axis) return;
    let day = this.dayAt(press.x);
    if (this.heldPlan()) day = Math.min(Math.max(day, axis.start), axis.end);
    if (press.mode === 'link') {
      this.followLink(press, edit, day);
    } else if (press.mode === 'progress') {
      const { start, end } = edit.origin!;
      const part = ((day - start) / (end - start + 1)) * 100;
      const progress = clampProgress(Math.round(part / PROGRESS_STEP) * PROGRESS_STEP);
      if (progress !== edit.progress) this.edit.set({ ...edit, progress });
    } else {
      this.moveEdit(edit, shiftSpan(edit.origin!, press.mode, Math.round(day - press.day)));
    }
  }

  private followLink(press: Press<T>, edit: Edit, day: number): void {
    const under = this.host.ownerDocument.elementsFromPoint?.(press.x, press.y) ?? [];
    const bar = under.find(
      (element) => element.classList.contains('gog-gantt__bar') && this.host.contains(element),
    );
    const id = bar?.closest('.gog-gantt__row')?.id;
    const to = this.rows().find((row) => row.id === id)?.item;
    const span = to?.span;
    const entersEnd = !!span && (day - span.start) / (span.end - span.start + 1) > END_PART;
    const other = to && to.key !== edit.key ? to : undefined;
    this.edit.set({
      ...edit,
      to: other?.key ?? null,
      type: `${press.fromEnd ? 'F' : 'S'}${entersEnd ? 'F' : 'S'}`,
      point: { day, y: press.y - this.rowsTop() },
      allowed: !other || this.canLink(press.item, other),
    });
  }

  /** Where the first row begins, drawn or not. The header itself stays in place, so it does not say. */
  private rowsTop(): number {
    const grid = this.grid().nativeElement;
    const head = grid.querySelector<HTMLElement>('.gog-gantt__head')?.offsetHeight ?? 0;
    return grid.getBoundingClientRect().top + head;
  }

  /** The day under a point, with its fraction. */
  private dayAt(x: number): number {
    const days = this.grid().nativeElement.querySelector('.gog-gantt__row .gog-gantt__days');
    const axis = this.axis();
    if (!days || !axis) return 0;
    const rect = days.getBoundingClientRect();
    const from = getComputedStyle(this.host).direction === 'rtl' ? rect.right - x : x - rect.left;
    return axis.start + (from / (rect.width || 1)) * axis.days;
  }

  /** With the pointer held at an edge of the days, they go on. */
  private scrollAtEdge({ mode, x, y }: Press<T>): boolean {
    const scroller = this.viewport();
    const rect = scroller.getBoundingClientRect();
    const list = this.measuredList();
    const rtl = getComputedStyle(this.host).direction === 'rtl';
    const [left, right] = [rect.left + (rtl ? 0 : list), rect.right - (rtl ? list : 0)];
    const [was, wasTop] = [scroller.scrollLeft, scroller.scrollTop];
    if (x < left + SCROLL_EDGE) scroller.scrollLeft -= SCROLL_STEP;
    else if (x > right - SCROLL_EDGE) scroller.scrollLeft += SCROLL_STEP;
    if (mode === 'link') {
      const head = this.grid().nativeElement.querySelector<HTMLElement>('.gog-gantt__head');
      if (y < rect.top + (head?.offsetHeight ?? 0)) scroller.scrollTop -= SCROLL_STEP;
      else if (y > rect.bottom - SCROLL_EDGE) scroller.scrollTop += SCROLL_STEP;
    }
    if (scroller.scrollLeft !== was) {
      this.placedAt = null;
      this.rememberCentre();
    }
    return scroller.scrollLeft !== was || scroller.scrollTop !== wasTop;
  }

  protected at(days: number): string {
    return `calc(var(--gog-gantt-day) * ${days})`;
  }

  protected indentOf(row: Row<T>): string {
    return `calc(${row.item.level - 1} * var(--gog-gantt-indent) + var(--gog-gantt-cell-padding-x))`;
  }

  private titleOf(item: GanttItem<T>): string {
    return readOption(item.task, this.taskTitle()) ?? '';
  }

  private barOf(item: GanttItem<T>, title: string): Bar<T> | null {
    const { span, task, summary } = item;
    const axis = this.axis();
    if (!span || !axis) return null;
    const labels = this.labels();
    const milestone = !summary && readOption(task, this.taskMilestone()) === true;
    // A milestone is one day, whatever its other date says.
    const end = milestone ? span.start : span.end;
    const held = this.held().get(item.key);
    const progress = milestone ? null : (held?.progress ?? this.progressOf(task));
    const waiting = this.isWaiting(item.key);
    const edit = this.edit();
    const variant = readOption(task, this.taskVariant());
    const color = this.taskColor();
    const instant = this.instants();
    const dates = this.ranges()(span.start, end);
    const hint = [dates, progress === null ? '' : labels.ganttProgress(progress)]
      .filter(Boolean)
      .join(', ');
    let note = progress === null ? null : `${progress}%`;
    if (waiting) note = labels.ganttSaving;
    else if (edit && edit.key === item.key && edit.mode !== 'link') note = this.editValue(edit);
    return {
      from: span.start - axis.start,
      days: end - span.start + 1,
      milestone,
      summary,
      variant: variant && SEVERITIES.includes(variant) ? variant : 'accent',
      color: (color !== null && readOption(task, color)) || null,
      progress,
      note,
      waiting,
      name: [title, hint, waiting && labels.ganttSaving, this.linkNames().get(item)]
        .filter(Boolean)
        .join(', '),
      hint,
      context: {
        $implicit: task,
        task,
        title,
        start: instant(span.start),
        end: instant(end),
        dates,
        progress,
        milestone,
        summary,
      },
    };
  }

  private unitLabel(day: number, unit: GanttUnit, major: boolean): string {
    const formats = this.formats();
    const date = utcDateOf(day);
    if (unit === 'quarter') return this.labels().quarter(Math.floor(date.getUTCMonth() / 3) + 1);
    if (unit === 'month') return (major ? formats.monthOfYear : formats.month).format(date);
    return formats[unit].format(date);
  }

  private focusRow(row: Row<T> | undefined): void {
    if (!row) return;
    this.activeKey.set(row.item.key);
    const focus = (): void => {
      const element = this.grid().nativeElement.querySelector<HTMLElement>(`#${row.id}`);
      // The row is as wide as the plan: the browser's own scrolling would move the days as well.
      element?.focus({ preventScroll: true });
      element?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    };
    const index = this.rows().findIndex(({ id }) => id === row.id);
    const { start, end } = this.range();
    if (index >= start && index < end) return focus();
    // Not drawn yet, so first there.
    const top = this.window.scrollOffsetFor(index);
    if (top !== null) {
      this.viewport().scrollTop = top;
      this.scrollTop.set(top);
    }
    afterNextRender(focus, { injector: this.injector });
  }

  /** What scrolls: `gog-scroll`'s own box. */
  private viewport(): HTMLElement {
    return this.scroller().nativeElement.querySelector('.gog-scroll__viewport')!;
  }

  /** What of the scroller the days have, and how wide a day is, in px. */
  private measure(): { readonly room: number; readonly day: number } | null {
    const axis = this.axis();
    const scroller = this.viewport();
    if (!axis) return null;
    const list = this.measuredList();
    const day = (scroller.scrollWidth - list) / axis.days;
    return day > 0 ? { room: scroller.clientWidth - list, day } : null;
  }

  /** The list's width in px, or, with `all`, what its columns would take. */
  private measuredList(all = false): number {
    const list = this.grid().nativeElement.querySelector<HTMLElement>('.gog-gantt__list');
    return (all ? list?.scrollWidth : list?.getBoundingClientRect().width) ?? 0;
  }

  private readSizes(): void {
    this.readRoom();
    this.readScale();
  }

  private readScale(): void {
    const [axis, grid] = [this.axis(), this.grid().nativeElement];
    const row = grid.querySelector('.gog-gantt__row');
    const days = row?.querySelector('.gog-gantt__days');
    if (!axis || !row || !days) return;
    // Computed and not `getBoundingClientRect`, which an opening dialog's transform would shrink.
    const width = parseFloat(getComputedStyle(days).width);
    const height = parseFloat(getComputedStyle(row).height);
    if (!(width > 0 && height > 0)) return;
    const milestone = grid.querySelector('.gog-gantt__bar--milestone');
    const side = milestone ? parseFloat(getComputedStyle(milestone, '::before').width) || 0 : null;
    // None drawn now: as the last one was.
    const tip = side === null ? (this.scale()?.tip ?? 0) : (side * Math.SQRT2) / 2;
    this.scale.set({ day: width / axis.days, row: height, tip });
    const head = grid.querySelector<HTMLElement>('.gog-gantt__head')?.offsetHeight ?? 0;
    this.rowsHeight.set(Math.max(0, this.viewport().clientHeight - head));
  }

  private readRoom(): void {
    const room = this.viewport().clientWidth - this.measuredList();
    if (room > 0) this.room.set(room);
  }

  private rememberCentre(): void {
    const [axis, measured] = [this.axis(), this.measure()];
    if (!axis || !measured) return;
    // Under RTL it counts down from zero.
    const scrolled = Math.abs(this.viewport().scrollLeft);
    if (this.placedAt !== null && Math.abs(scrolled - this.placedAt) < 1) return;
    this.placedAt = null;
    this.centre = axis.start + (scrolled + measured.room / 2) / measured.day;
  }

  private scrollToDay(day: number, behavior: ScrollBehavior = 'auto'): void {
    const [axis, measured] = [this.axis(), this.measure()];
    if (!axis || !measured) return;
    const scroller = this.viewport();
    const left = Math.max(0, (day - axis.start) * measured.day - measured.room / 2);
    const direction = getComputedStyle(this.host).direction === 'rtl' ? -1 : 1;
    scroller.scrollTo?.({ left: left * direction, behavior });
  }
}
