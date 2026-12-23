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
  ElementRef,
  inject,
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
import { GogIconComponent } from '@guildofgleks/ui/icon';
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
import { GogTooltipDirective } from '@guildofgleks/ui/tooltip';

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
  /** Its name in full, for assistive tech. */
  readonly name: string;
  readonly hint: string;
  readonly context: GogGanttBarContext<T>;
}

/** A link whose two tasks are both in the list. */
interface Relation<T, L> {
  readonly link: L;
  readonly index: number;
  readonly type: GogGanttLinkType;
  readonly from: GanttItem<T>;
  readonly to: GanttItem<T>;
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
 * **It works in whole days, and the end is the last one, included** — as a finish date is said.
 * `gog-scheduler` works in hours, and its end is exclusive.
 */
@Component({
  selector: 'gog-gantt',
  imports: [
    GogButtonComponent,
    GogButtonToggleGroupComponent,
    GogIconComponent,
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
  /** The tasks are being fetched: a bar on the toolbar, and the chart inert and dim. */
  readonly loading = input(false, { transform: booleanAttribute });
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

  /** Known in the browser only, so that a page rendered yesterday hydrates as it was rendered. */
  protected readonly today = signal<number | null>(null);

  private readonly tree = computed(() => {
    const zone = this.zone();
    const [key, parent] = [this.taskKey(), this.taskParent()];
    const [start, end] = [this.taskStart(), this.taskEnd()];
    return ganttTree(this.tasks(), {
      key: (task) => readOption(task, key),
      parent: (task) => readOption(task, parent),
      start: (task) => readDay(readOption(task, start), zone),
      end: (task) => readDay(readOption(task, end), zone),
    });
  });
  /** The width the days have, in px, for `'fit'` to choose its units by; a guess until measured. */
  private readonly room = signal(DEFAULT_ROOM);
  protected readonly nested = computed(() => this.tree().roots.length < this.tree().items.length);

  /** The plan's first and last day. All of it, not only the open rows: closing a branch must not move the days. */
  private readonly plan = computed(() => {
    let first = Infinity;
    let last = -Infinity;
    for (const { span } of this.tree().items) {
      if (!span) continue;
      first = Math.min(first, span.start);
      last = Math.max(last, span.end);
    }
    return first > last ? null : { first, last };
  });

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
    const byKey = new Map(this.tree().items.map((item) => [item.key, item]));
    const [from, to, type] = [this.linkFrom(), this.linkTo(), this.linkType()];
    return this.links().flatMap((link, index): Relation<T, L>[] => {
      const first = byKey.get(String(readOption(link, from)));
      const second = byKey.get(String(readOption(link, to)));
      if (!first || !second || first === second) return [];
      const read = readOption(link, type);
      const known = read && GANTT_LINK_TYPES.includes(read) ? read : 'FS';
      return [{ link, index, type: known, from: first, to: second }];
    });
  });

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

  /** The links between two tasks that are both in sight and both have a bar. */
  private readonly drawnRelations = computed(() => {
    const shown = new Map<GanttItem<T>, number>();
    this.rows().forEach((row, index) => {
      if (row.bar) shown.set(row.item, index);
    });
    return this.relations().flatMap((relation) => {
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

  protected readonly linkPaths = computed(() => {
    const scale = this.scale();
    if (!scale) return [];
    const rows = this.rows();
    const edges = (index: number): GanttLinkBar => {
      const { from, days, milestone } = rows[index].bar!;
      const y = (index + 0.5) * scale.row;
      if (!milestone) return { start: from * scale.day, end: (from + days) * scale.day, y };
      const middle = (from + 0.5) * scale.day;
      return { start: middle - scale.tip, end: middle + scale.tip, y };
    };
    return this.drawnRelations().map(({ link, index, type, rows: [from, to] }) => ({
      link,
      index,
      path: ganttLinkPath(edges(from), edges(to), type, scale.row),
    }));
  });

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
    const zone = inject(NgZone);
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
      const remember = (): void => this.rememberCentre();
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
    this.gogTaskClick.emit(row.item.task);
  }

  protected onKeydown(row: Row<T>, event: KeyboardEvent): void {
    const target = event.target as Element;
    const onRow = target === event.currentTarget;
    if (!onRow && !target.classList.contains('gog-gantt__bar')) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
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
    const read = Number(readOption(task, this.taskProgress()) ?? NaN);
    const progress =
      milestone || Number.isNaN(read) ? null : Math.round(Math.min(Math.max(read, 0), 100));
    const variant = readOption(task, this.taskVariant());
    const color = this.taskColor();
    const zone = this.zone();
    const dates = this.formats().dates.formatRange(utcDateOf(span.start), utcDateOf(end));
    const hint = [dates, progress === null ? '' : labels.ganttProgress(progress)]
      .filter(Boolean)
      .join(', ');
    return {
      from: span.start - axis.start,
      days: end - span.start + 1,
      milestone,
      summary,
      variant: variant && SEVERITIES.includes(variant) ? variant : 'accent',
      color: (color !== null && readOption(task, color)) || null,
      progress,
      name: [title, hint, this.linkNames().get(item)].filter(Boolean).join(', '),
      hint,
      context: {
        $implicit: task,
        task,
        title,
        start: instantOf(span.start, zone),
        end: instantOf(end, zone),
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
    const element = this.grid().nativeElement.querySelector<HTMLElement>(`#${row.id}`);
    // The row is as wide as the plan: the browser's own scrolling would move the days as well.
    element?.focus({ preventScroll: true });
    element?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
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
    const side = milestone ? parseFloat(getComputedStyle(milestone, '::before').width) : 0;
    this.scale.set({ day: width / axis.days, row: height, tip: ((side || 0) * Math.SQRT2) / 2 });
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
