import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  PLATFORM_ID,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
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
import { GogPopoverComponent } from '@guildofgleks/ui/popover';
import { GogProgressbarComponent } from '@guildofgleks/ui/progressbar';
import { GogScrollComponent } from '@guildofgleks/ui/scroll';
import {
  configurableBooleanAttribute,
  GOG_CONFIG,
  type GogOptionAccessor,
  type GogSchedulerMoreAction,
  type GogSchedulerView,
  type GogSeverity,
  readOption,
  resolveConfigured,
} from '@guildofgleks/ui/shared';
import {
  addDays,
  copyTimeOnto,
  gogFromZonedTime,
  gogResolveTimeZone,
  gogToZonedTime,
  isAfterDay,
  isBeforeDay,
  isSameDay,
  isSameMonth,
  localeFirstDayOfWeek,
  startOfDay,
  weekdayNames,
} from '@guildofgleks/ui/shared/date';

import {
  type GogSchedulerEventContext,
  GogSchedulerEventDirective,
} from './scheduler-event.directive';
import {
  type BlockedInterval,
  type ClosedRange,
  closedRanges,
  type GogSchedulerBlocked,
  type GogSchedulerWorkingHours,
  isDayClosed,
  isRangeClosed,
  isSpanOpen,
  readWorkingHours,
} from './scheduler-closed';
import {
  type GogSchedulerBar,
  type GogSchedulerItem,
  type GogSchedulerTimedPiece,
  countByDay,
  dayPieces,
  fitRows,
  isSpanning,
  lastDayOf,
  nearestDrawnDay,
  readHiddenDays,
  shiftAnchor,
  timedPieces,
  visibleRange,
  visibleWeeks,
  weekBars,
  weekRows,
  weekdayOffset,
} from './scheduler-layout';

/** What `gogEventClick` carries: the consumer's event and the instants it was read as. */
export interface GogSchedulerEventClick<T> {
  event: T;
  start: Date;
  end: Date;
  allDay: boolean;
}

/** An empty stretch of time that was pressed — a slot of the hour grid, or a whole day. */
export interface GogSchedulerSlot<R = unknown> {
  start: Date;
  /** Exclusive. */
  end: Date;
  allDay: boolean;
  /**
   * The resource whose column or row it is in; `null` in the one for events of no resource. Absent
   * where the view does not draw resources.
   */
  resource?: R | null;
}

/**
 * A move or a new end chosen from the context menu: the event and where it would go. The scheduler
 * does not change `events` — apply it, or don't.
 */
export interface GogSchedulerEventChange<T, R = unknown> {
  event: T;
  /** `'move'` keeps the length; `'resize'` keeps the start and moves the end. */
  change: 'move' | 'resize';
  start: Date;
  /** Exclusive. */
  end: Date;
  allDay: boolean;
  previousStart: Date;
  previousEnd: Date;
  /**
   * The resource it goes to and the one it was taken from, the same one unless it moved between
   * them; `null` stands for none. Absent where the view does not draw resources.
   */
  resource?: R | null;
  previousResource?: R | null;
}

/** What `canPlace` is asked about: an event, or a new one, and where it would go. */
export interface GogSchedulerPlace<T, R = unknown> {
  change: 'create' | 'move' | 'resize';
  /** `null` for a new event. */
  event: T | null;
  start: Date;
  /** Exclusive. */
  end: Date;
  allDay: boolean;
  /** As in `GogSchedulerEventChange`. */
  resource?: R | null;
}

/** What is drawn, `[start, end)` as instants — the period to load events for. */
export interface GogSchedulerRange {
  start: Date;
  end: Date;
  view: GogSchedulerView;
}

const DEFAULT_LOCALE = 'en-US';
const DEFAULT_MONTH_EVENT_LIMIT = 3;
const DEFAULT_MORE_ACTION: GogSchedulerMoreAction = 'popover';
const DEFAULT_READONLY = true;
/** What the toolbar offers unless `views` says otherwise. */
const VIEWS: readonly GogSchedulerView[] = ['month', 'week', 'day', 'agenda'];
const ALL_VIEWS: readonly GogSchedulerView[] = [...VIEWS, 'timeline', 'year'];
/** The views whose period is a run of days, not a unit with a name of its own. */
const isRun = (view: GogSchedulerView) => view === 'agenda' || view === 'timeline';
const DEFAULT_AGENDA_DAYS = 7;
const SEVERITIES: readonly GogSeverity[] = ['accent', 'success', 'danger', 'warning', 'info'];
const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
/** How far a press must travel before it is a drag rather than a click, in CSS pixels. */
const DRAG_THRESHOLD = 4;
/** How near the hour grid's top or bottom edge a drag scrolls it, in CSS pixels. */
const AUTO_SCROLL_EDGE = 32;

const DEFAULT_LABELS = {
  today: 'Today',
  previousPeriod: (view: GogSchedulerView) => (isRun(view) ? 'Previous days' : `Previous ${view}`),
  nextPeriod: (view: GogSchedulerView) => (isRun(view) ? 'Next days' : `Next ${view}`),
  schedulerViews: 'View',
  monthView: 'Month',
  weekView: 'Week',
  dayView: 'Day',
  agendaView: 'Agenda',
  timelineView: 'Timeline',
  yearView: 'Year',
  noEvents: 'No events',
  allDay: 'All day',
  moreEvents: (count: number) => `+${count} more`,
  eventCount: (count: number) => (count === 1 ? '1 event' : `${count} events`),
  noResource: 'Unassigned',
  placeUnavailable: 'Not available here',
  eventActions: 'Event actions',
  newEvent: 'New event',
  moveEvent: 'Move',
  resizeEvent: 'Change end',
  deleteEvent: 'Delete',
  movingEvent: (title: string) => `Moving "${title}": choose a new start`,
  resizingEvent: (title: string) => `Changing the end of "${title}": choose where it ends`,
  cancel: 'Cancel',
  loadingEvents: 'Loading events',
};

/** What the context menu was opened on. */
type MenuTarget<T> =
  { kind: 'event'; event: EventView<T> } | ({ kind: 'slot' } & Place) | ({ kind: 'day' } & Place);

/** A move or a new end waiting for the place it goes, chosen from the context menu. */
interface Pending<T> {
  change: 'move' | 'resize';
  item: GogSchedulerItem<T>;
  /** The resource column or row it was picked in. */
  resource: number | null;
}

/** One event as a view draws it: where it sits, what it is called, and what its template gets. */
interface EventView<T> {
  /** Unique within the view: an event drawn across two weeks is two bars. */
  key: string;
  item: GogSchedulerItem<T>;
  /** The first day the button is drawn on, and the last — the same day except for a bar. */
  day: Date;
  lastDay: Date;
  name: string;
  /** The time range, for the hour grid; `''` for an all-day event. */
  time: string;
  /** Only the start time, for a month cell's one line; `''` for an all-day event. */
  startTime: string;
  context: GogSchedulerEventContext<T>;
  continuesBefore: boolean;
  continuesAfter: boolean;
  /** Bars only: the grid column it starts in (1-based), how many it spans, and its grid row. */
  column: number;
  span: number;
  row: number;
  /** The resource column or row it is drawn in, by its position; `null` where none are drawn. */
  resource: number | null;
  /**
   * Timed pieces only: offset and length in slots, and the lane geometry in percent. In the
   * timeline's hours, `inset` and `width` are the time and `row` is the lane.
   */
  top: number;
  height: number;
  inset: number;
  width: number;
}

interface MonthCell {
  date: Date;
  key: number;
  label: string;
  name: string;
  outside: boolean;
  today: boolean;
  closed: boolean;
  /** Events the cell has no room for; "+N more" lists them, or opens the day. */
  more: number;
}

/**
 * One week row of the month grid: its seven days, and its events as bars — each drawn once across
 * the days it covers, so a multi-day event is one element rather than a piece per cell.
 */
interface MonthWeek<T> {
  key: number;
  /** The week's dates, for the group's name. */
  name: string;
  days: MonthCell[];
  bars: EventView<T>[];
}

/** A resource's column in the day view, or its row in the timeline. */
interface ResourceLane<R> {
  /** `null` in the one for events of no resource. */
  resource: R | null;
  /** Its `resourceValue`; an event belongs to it by this. */
  value: unknown;
  label: string;
}

interface Slot {
  minute: number;
  name: string;
  closed: boolean;
}

/** A `blocked` interval as the hour grid or the timeline draws it, in slots or in percent. */
interface BlockView {
  offset: number;
  length: number;
  label: string;
}

/** A day, or a resource's part of the one day drawn. */
interface DayColumn<T> {
  date: Date;
  key: string;
  day: number;
  /** Position among the resource columns; `null` where the columns are days. */
  resource: number | null;
  weekday: string;
  label: string;
  name: string;
  today: boolean;
  /** Closed all day, so an all-day event cannot be here either. */
  closed: boolean;
  timed: EventView<T>[];
  slots: Slot[];
  blocks: BlockView[];
}

/** A slot of the hour grid (`minute` set) or a whole day — what a pointer is over. */
interface Place {
  day: Date;
  minute: number | null;
  /** The resource column or row it is in; `null` where none are drawn. */
  resource: number | null;
}

/** Where something being dragged would land, as wall dates, and whether it may. */
interface Landing {
  start: Date;
  end: Date;
  resource: number | null;
  allowed: boolean;
}

interface TimelineRow<T> {
  key: number;
  /** Position among the rows of resources; `null` with no `resources`, which leaves one row. */
  resource: number | null;
  label: string;
  /** How many lanes of events it is tall, at least one. */
  lanes: number;
  /** One per slot of the day, or one per day. */
  cells: (Slot & { day: Date })[];
  events: EventView<T>[];
  blocks: BlockView[];
}

/** One month of the year view. */
interface YearMonth {
  key: number;
  date: Date;
  label: string;
  name: string;
  days: {
    date: Date;
    key: number;
    label: string;
    name: string;
    /** 1-based; the first of a month sits under its weekday. */
    column: number;
    today: boolean;
    closed: boolean;
    busy: boolean;
  }[];
}

/**
 * A press that may become a drag: on an event (to move it, or by its end handle to change its
 * end) or on an empty slot or day (to create an event over the stretch dragged across).
 */
interface DragState<T> {
  mode: 'move' | 'resize' | 'create';
  pointerId: number;
  x: number;
  y: number;
  started: boolean;
  /** Move and resize: the item as it was when pressed. */
  item: GogSchedulerItem<T> | null;
  /** Where the press landed, so a move keeps the event where it was grabbed. */
  origin: Place;
}

/** One day of the agenda: its heading, and its events in the order a day lists them. */
interface AgendaDay<T> {
  date: Date;
  key: number;
  weekday: string;
  label: string;
  month: string;
  name: string;
  today: boolean;
  events: EventView<T>[];
}

type FocusKind = 'day' | 'header' | 'allday' | 'slot' | 'event' | 'more';

/**
 * A month, week or day of events — and, when `views` asks for them, a timeline and a year.
 *
 * ```html
 * <gog-scheduler
 *   [events]="bookings()"
 *   eventStart="from" eventEnd="to" eventTitle="room"
 *   [(view)]="view" [(date)]="date"
 *   (gogRangeChange)="load($event)"
 *   (gogEventClick)="open($event.event)"
 *   (gogSlotClick)="create($event)"
 * />
 * ```
 *
 * **It draws events; it does not own them.** `events` is the consumer's own array, read through
 * accessors like `gog-select`'s options, and every change goes back out as an output — the app
 * decides what a press on an empty slot means. `gogRangeChange` fires with the period drawn, on
 * first render and after every navigation, which is the moment to load that period's events.
 *
 * **Keyboard.** The focused day carries the tab stops: its cell or slot, its events, and in the
 * week view its header and all-day cell. Arrows move the day (and, in the hour grid, the slot),
 * Home/End go to the ends of the week (or the day's first and last slot), PageUp/PageDown change
 * the period — and moving past what is drawn moves the view with it.
 *
 * **Editing.** With `readonly` off, a right-click — or the ContextMenu key, or Shift+F10 — opens
 * a `gog-context-menu`: "New event" on a slot or a day, and Move, Change end and Delete on an event.
 * Move and Change end then wait for the place: the next slot or day pressed, by pointer or Enter,
 * is where it goes, and Escape cancels. Each comes out as an output; `events` is never changed.
 *
 * **Closed time** — outside `workingHours`, or in a `blocked` interval — is drawn as closed, and
 * nothing can be pressed, created, moved or extended into it; `canPlace` says no to anything else.
 * Both are what the reader is offered, not a guarantee: the server still decides what it saves.
 *
 * **Resources** (rooms, people, machines) are columns of the day view and rows of the timeline.
 *
 * Its `locale`, `firstDayOfWeek` and `timeZone` fall back to `GOG_CONFIG.datepicker`'s, the
 * app's calendar settings. With a `timeZone`, every `Date` in and out is still an instant: events
 * are drawn on that zone's clock, and a pressed slot is the moment that clock time means there.
 */
@Component({
  selector: 'gog-scheduler',
  imports: [
    GogButtonComponent,
    GogButtonToggleGroupComponent,
    GogContextMenuComponent,
    GogContextMenuContentDirective,
    GogContextMenuTriggerDirective,
    GogMenuItemDirective,
    GogIconComponent,
    NgTemplateOutlet,
    GogPopoverComponent,
    GogProgressbarComponent,
    GogScrollComponent,
  ],
  templateUrl: './scheduler.component.html',
  styleUrl: './scheduler.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'gog-scheduler',
    '[class.gog-scheduler--month]': "view() === 'month'",
    '[class.gog-scheduler--week]': "view() === 'week'",
    '[class.gog-scheduler--day]': "view() === 'day'",
    '[class.gog-scheduler--timeline]': "view() === 'timeline'",
    '[class.gog-scheduler--year]': "view() === 'year'",
    role: 'region',
    '[attr.aria-label]': 'ariaLabel() || null',
    '[attr.aria-labelledby]': 'ariaLabel() ? null : titleId',
    '[class.gog-scheduler--picking]': 'pending() !== null',
    '[class.gog-scheduler--loading]': 'loading()',
    // The region is coming, not empty: the events layer is inert while it loads (api-design,
    // "Loading states"), so a screen reader has to be told why.
    '[attr.aria-busy]': 'loading() ? "true" : null',
    '[class.gog-scheduler--dragging]': 'dragging()',
    '[class.gog-scheduler--refused]': 'dragRefused()',
    '(keydown.escape)': 'onEscape()',
    '(pointermove)': 'onPointerMove($event)',
    '(pointerup)': 'onPointerUp($event)',
    '(pointercancel)': 'cancelDrag()',
  },
})
export class GogSchedulerComponent<T = unknown, R = unknown> {
  private static nextUid = 0;
  protected readonly uid = ++GogSchedulerComponent.nextUid;
  protected readonly titleId = `gog-scheduler-${this.uid}-title`;

  /** The consumer's events, read through the five accessors below. */
  readonly events = input<readonly T[]>([]);
  /** A `Date`, an ISO string or a timestamp. An event whose start cannot be read is skipped. */
  readonly eventStart =
    input<GogOptionAccessor<T, Date | string | number | null | undefined>>('start');
  /**
   * Exclusive. Missing or before the start, a timed event lasts one `slotDuration` and an all-day
   * one its start day.
   */
  readonly eventEnd = input<GogOptionAccessor<T, Date | string | number | null | undefined>>('end');
  readonly eventTitle = input<GogOptionAccessor<T, string | null | undefined>>('title');
  readonly eventAllDay = input<GogOptionAccessor<T, boolean | null | undefined>>('allDay');
  /** Its colour, as a severity; anything else is `'accent'`. */
  readonly eventVariant = input<GogOptionAccessor<T, GogSeverity | null | undefined>>('variant');

  /** The `resourceValue` an event belongs to, or an array of them for one that takes several. */
  readonly eventResource = input<GogOptionAccessor<T, unknown>>('resource');

  /**
   * What the events are booked on — rooms, people, machines — each a column of the day view and a
   * row of the timeline. Events of no resource listed get a column or row of their own, last. The
   * other views draw all the events together.
   */
  readonly resources = input<readonly R[]>([]);
  /** What an event's `eventResource` is compared with. */
  readonly resourceValue = input<GogOptionAccessor<R, unknown>>('id');
  readonly resourceLabel = input<GogOptionAccessor<R, string | null | undefined>>('name');

  /** The hours that are open. Unset, all of them; set, a day with none is closed. */
  readonly workingHours = input<readonly GogSchedulerWorkingHours[]>([]);
  /** Time that is taken or closed whatever the hours: a holiday, a room out of use. */
  readonly blocked = input<readonly GogSchedulerBlocked[]>([]);
  /**
   * Asked before an event may be created, moved or extended to a place that is not closed; `false`
   * refuses it. Called as the pointer moves, so answer from what the app already holds.
   */
  readonly canPlace = input<((place: GogSchedulerPlace<T, R>) => boolean) | null>(null);

  /** Which period is drawn. Two-way, so a view switch the reader makes reaches the app. */
  readonly view = model<GogSchedulerView>('month');
  /**
   * The views the toolbar offers. One or none hides the switch. `'timeline'` and `'year'` are offered
   * only when listed here.
   */
  readonly views = input<readonly GogSchedulerView[]>(VIEWS);
  /** Any instant inside the period to draw. Unset, today. Two-way: navigation writes it. */
  readonly date = model<Date | null>(null);

  /** The first and last hour the week and day views draw, on the scheduler's clock. */
  readonly dayStartHour = input(0);
  readonly dayEndHour = input(24);
  /**
   * How many days the agenda lists, from the anchor day on; stepping moves by as many. Days with
   * no events are left out of the list. Clamped to 1–62.
   */
  readonly agendaDays = input(DEFAULT_AGENDA_DAYS);
  /**
   * How many days the timeline draws, from the anchor day on. One is drawn by the slot, as hours;
   * more are drawn a column per day. Clamped to 1–62.
   */
  readonly timelineDays = input(1);
  /**
   * Weekdays left out of every view, 0 = Sunday … 6 = Saturday: `[0, 6]` for a week with no weekend.
   * An event on those days alone is not drawn.
   */
  readonly hiddenDays = input<readonly number[]>([]);
  /** Minutes per row of the hour grid, and the length of a pressed slot. */
  readonly slotDuration = input(30);
  /** Where the hour grid is scrolled to when a week or day view opens. */
  readonly scrollToHour = input(8);
  /**
   * Rows a month cell draws, "+N more" included when its day has more: with `3`, a day of five
   * events shows two and "+3 more". The cell is as tall as the rows. Unset,
   * `GOG_CONFIG.scheduler.monthEventLimit`, then `3`.
   */
  readonly monthEventLimit = input<number | undefined>(undefined);
  /**
   * What "+N more" opens: `'popover'` lists the day's events beside the cell, `'day'` switches to
   * the day view. Unset, `GOG_CONFIG.scheduler.moreEventsAction`, then `'popover'`.
   */
  readonly moreEventsAction = input<GogSchedulerMoreAction | undefined>(undefined);
  /**
   * On (the default), the scheduler draws events and reports presses. Off, it also opens a context
   * menu to create, move, extend and delete events. Unset, `GOG_CONFIG.scheduler.readonly`.
   */
  readonly readonly = input<boolean | undefined, unknown>(undefined, {
    transform: configurableBooleanAttribute,
  });

  /** Unset, falls back to `GOG_CONFIG.datepicker.locale`, then to `'en-US'`. */
  readonly locale = input<string | undefined>(undefined);
  /** 0 = Sunday … 6 = Saturday. Unset, `GOG_CONFIG.datepicker.firstDayOfWeek`, then the locale's. */
  readonly firstDayOfWeek = input<number | undefined>(undefined);
  /** IANA zone the scheduler is drawn in. Unset, `GOG_CONFIG.datepicker.timeZone`, then the browser's. */
  readonly timeZone = input<string | undefined>(undefined);
  /**
   * The period's events are being fetched — typically from `gogRangeChange` until they arrive. The
   * grid stays drawn, since it is the shape of what is coming; the events and the days go inert
   * and dim under an indeterminate bar along the toolbar, and the toolbar stays live, because
   * stepping on is what starts the next load. `aria-busy` is set on the host.
   */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Names the region. Unset, the toolbar's title ("October 2026") does. */
  readonly ariaLabel = input('');

  /** An event was pressed. */
  readonly gogEventClick = output<GogSchedulerEventClick<T>>();
  /** An empty slot of the hour grid, or a day, was pressed. Closed ones do not answer. */
  readonly gogSlotClick = output<GogSchedulerSlot<R>>();
  /** The period drawn changed — and once on first render. Load its events here. */
  readonly gogRangeChange = output<GogSchedulerRange>();
  /** Editable only: "New event" was chosen on a slot or a day. */
  readonly gogEventCreate = output<GogSchedulerSlot<R>>();
  /** Editable only: "Delete" was chosen on an event. */
  readonly gogEventDelete = output<GogSchedulerEventClick<T>>();
  /** Editable only: a move or a new end was chosen, and the place it goes was pressed. */
  readonly gogEventChange = output<GogSchedulerEventChange<T, R>>();

  protected readonly eventTemplate = contentChild(GogSchedulerEventDirective);
  private readonly hourScroll = viewChild(GogScrollComponent);
  private readonly morePopover = viewChild.required(GogPopoverComponent);

  private readonly globalConfig = inject(GOG_CONFIG);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  protected readonly resolvedLocale = computed(() =>
    resolveConfigured(this.locale(), this.globalConfig.datepicker?.locale, DEFAULT_LOCALE),
  );
  protected readonly resolvedFirstDayOfWeek = computed(
    () =>
      this.firstDayOfWeek() ??
      this.globalConfig.datepicker?.firstDayOfWeek ??
      localeFirstDayOfWeek(this.resolvedLocale()),
  );
  private readonly resolvedTimeZone = computed(() =>
    gogResolveTimeZone(this.timeZone() ?? this.globalConfig.datepicker?.timeZone),
  );

  protected readonly labels = computed(() => {
    const configured = this.globalConfig.labels ?? {};
    return {
      today: configured.today ?? DEFAULT_LABELS.today,
      previousPeriod: configured.previousPeriod ?? DEFAULT_LABELS.previousPeriod,
      nextPeriod: configured.nextPeriod ?? DEFAULT_LABELS.nextPeriod,
      schedulerViews: configured.schedulerViews ?? DEFAULT_LABELS.schedulerViews,
      monthView: configured.monthView ?? DEFAULT_LABELS.monthView,
      weekView: configured.weekView ?? DEFAULT_LABELS.weekView,
      dayView: configured.dayView ?? DEFAULT_LABELS.dayView,
      agendaView: configured.agendaView ?? DEFAULT_LABELS.agendaView,
      timelineView: configured.timelineView ?? DEFAULT_LABELS.timelineView,
      yearView: configured.yearView ?? DEFAULT_LABELS.yearView,
      noEvents: configured.noEvents ?? DEFAULT_LABELS.noEvents,
      allDay: configured.allDay ?? DEFAULT_LABELS.allDay,
      moreEvents: configured.moreEvents ?? DEFAULT_LABELS.moreEvents,
      eventCount: configured.eventCount ?? DEFAULT_LABELS.eventCount,
      noResource: configured.noResource ?? DEFAULT_LABELS.noResource,
      placeUnavailable: configured.placeUnavailable ?? DEFAULT_LABELS.placeUnavailable,
      eventActions: configured.eventActions ?? DEFAULT_LABELS.eventActions,
      newEvent: configured.newEvent ?? DEFAULT_LABELS.newEvent,
      moveEvent: configured.moveEvent ?? DEFAULT_LABELS.moveEvent,
      resizeEvent: configured.resizeEvent ?? DEFAULT_LABELS.resizeEvent,
      deleteEvent: configured.deleteEvent ?? DEFAULT_LABELS.deleteEvent,
      movingEvent: configured.movingEvent ?? DEFAULT_LABELS.movingEvent,
      resizingEvent: configured.resizingEvent ?? DEFAULT_LABELS.resizingEvent,
      cancel: configured.cancel ?? DEFAULT_LABELS.cancel,
      loadingEvents: configured.loadingEvents ?? DEFAULT_LABELS.loadingEvents,
    };
  });

  protected readonly isReadonly = computed(() =>
    resolveConfigured(this.readonly(), this.globalConfig.scheduler?.readonly, DEFAULT_READONLY),
  );
  private readonly resolvedMoreAction = computed(() =>
    resolveConfigured(
      this.moreEventsAction(),
      this.globalConfig.scheduler?.moreEventsAction,
      DEFAULT_MORE_ACTION,
    ),
  );
  protected readonly monthLimit = computed(() =>
    clampInt(
      resolveConfigured(
        this.monthEventLimit(),
        this.globalConfig.scheduler?.monthEventLimit,
        DEFAULT_MONTH_EVENT_LIMIT,
      ),
      1,
      50,
    ),
  );
  /**
   * A month week's grid rows: the day number's, one per event row, and the cell's bottom padding.
   * Bound inline because the row count is a number the template has and the stylesheet does not.
   */
  protected readonly monthRowsTemplate = computed(() =>
    eventRowsTemplate(
      'calc(var(--gog-scheduler-cell-padding) + var(--gog-scheduler-day-number-size))',
      this.monthLimit(),
    ),
  );
  /** The grid row "+N more" takes: the last event row. */
  protected readonly moreRow = computed(() => this.monthLimit() + 1);

  protected readonly viewOptions = computed(() => {
    const labels = this.labels();
    const names = {
      month: labels.monthView,
      week: labels.weekView,
      day: labels.dayView,
      agenda: labels.agendaView,
      timeline: labels.timelineView,
      year: labels.yearView,
    };
    return this.views()
      .filter((view) => ALL_VIEWS.includes(view))
      .map((view) => ({ id: view, name: names[view] }));
  });

  // ── The clock ────────────────────────────────────────────────────────────────

  /** The current instant, moved on every minute in the browser so "now" and "today" keep up. */
  private readonly now = signal(new Date());
  protected readonly today = computed(() => startOfDay(this.toWall(this.now())), {
    equal: sameTime,
  });
  /** Midnight of the day the drawn period is anchored on. */
  private readonly anchor = computed(() => startOfDay(this.toWall(this.date()) ?? this.today()), {
    equal: sameTime,
  });

  protected readonly startMinute = computed(() => clampInt(this.dayStartHour(), 0, 23) * 60);
  protected readonly endMinute = computed(() =>
    Math.max(clampInt(this.dayEndHour(), 1, 24) * 60, this.startMinute() + 60),
  );
  protected readonly slotMinutes = computed(() => clampInt(this.slotDuration(), 5, 240));
  /** How many days the agenda or the timeline runs for; the other views do not read it. */
  private readonly runLength = computed(() =>
    clampInt(this.view() === 'timeline' ? this.timelineDays() : this.agendaDays(), 1, 62),
  );
  private readonly hidden = computed(() => readHiddenDays(this.hiddenDays()));
  /** The week and day views draw an hour grid; the month and the agenda do not. */
  protected readonly hasHourGrid = computed(() => this.view() === 'week' || this.view() === 'day');

  /** A timeline of one day, whose columns are its slots; of more, they are the days. */
  protected readonly timelineByHour = computed(
    () => this.view() === 'timeline' && this.runLength() === 1,
  );

  private readonly weeks = computed(() =>
    visibleWeeks(
      this.view(),
      this.anchor(),
      this.resolvedFirstDayOfWeek(),
      this.runLength(),
      this.hidden(),
    ),
  );
  private readonly range = computed(
    () =>
      visibleRange(
        this.view(),
        this.anchor(),
        this.resolvedFirstDayOfWeek(),
        this.runLength(),
        this.hidden(),
      ),
    { equal: (a, b) => sameTime(a.start, b.start) && sameTime(a.end, b.end) },
  );

  // ── Closed time ──────────────────────────────────────────────────────────────

  private readonly openHours = computed(() => readWorkingHours(this.workingHours()));
  private readonly blockedIntervals = computed(() =>
    this.blocked().flatMap((blocked): BlockedInterval[] => {
      const start = toDate(blocked.start);
      const end = toDate(blocked.end);
      if (!start || !end || end <= start) return [];
      return [
        {
          start: this.toWall(start),
          end: this.toWall(end),
          label: blocked.label ?? '',
          resource: blocked.resource ?? null,
        },
      ];
    }),
  );

  /** What is closed on a day, for everybody and for `resources`. */
  private closedOn(day: Date, resources: readonly unknown[] = []): ClosedRange[] {
    return closedRanges(day, this.openHours(), this.blockedIntervals(), resources);
  }

  // ── Formatting ───────────────────────────────────────────────────────────────
  // Every formatter is handed wall dates and no `timeZone`: a wall date's local fields already spell
  // the scheduler's clock, so formatting it in the browser's zone prints exactly that.

  private readonly formats = computed(() => {
    const locale = this.resolvedLocale();
    return {
      month: new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }),
      monthLong: new Intl.DateTimeFormat(locale, { month: 'long' }),
      year: new Intl.DateTimeFormat(locale, { year: 'numeric' }),
      weekRange: new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
      longDay: new Intl.DateTimeFormat(locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
      dayName: new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }),
      dayNumber: new Intl.DateTimeFormat(locale, { day: 'numeric' }),
      monthShort: new Intl.DateTimeFormat(locale, { month: 'short' }),
      weekday: new Intl.DateTimeFormat(locale, { weekday: 'short' }),
      time: new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }),
      slot: new Intl.DateTimeFormat(locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        hour: 'numeric',
        minute: '2-digit',
      }),
    };
  });

  protected readonly title = computed(() => {
    const formats = this.formats();
    const { start, end } = this.range();
    switch (this.view()) {
      case 'month':
        return formats.month.format(this.anchor());
      case 'year':
        return formats.year.format(start);
      case 'week':
      case 'timeline':
      case 'agenda': {
        const last = addDays(end, -1);
        return isSameDay(start, last)
          ? formats.longDay.format(start)
          : formats.weekRange.formatRange(start, last);
      }
      default:
        return formats.longDay.format(start);
    }
  });

  /** The weekday column headers of the month grid and of the year's months. */
  protected readonly weekdays = computed(() => {
    const locale = this.resolvedLocale();
    const first = this.resolvedFirstDayOfWeek();
    const short = weekdayNames(locale, first, 'short');
    const long = weekdayNames(locale, first, 'long');
    const narrow = weekdayNames(locale, first, 'narrow');
    const hidden = this.hidden();
    return short
      .map((label, i) => ({ label, name: long[i], narrow: narrow[i], day: (first + i) % 7 }))
      .filter(({ day }) => !hidden.has(day));
  });
  /** A column per weekday drawn. */
  protected readonly weekColumnsTemplate = computed(
    () => `repeat(${this.weekdays().length}, minmax(0, 1fr))`,
  );

  /** The hour labels down the side of the hour grid. */
  protected readonly hours = computed(() => {
    const format = this.formats().time;
    const day = this.anchor();
    const hours: { minute: number; label: string }[] = [];
    for (let minute = this.startMinute(); minute < this.endMinute(); minute += 60) {
      hours.push({ minute, label: format.format(atMinute(day, minute)) });
    }
    return hours;
  });

  // ── Events ───────────────────────────────────────────────────────────────────

  private readonly givenItems = computed<GogSchedulerItem<T>[]>(() => {
    const startAccessor = this.eventStart();
    const endAccessor = this.eventEnd();
    const titleAccessor = this.eventTitle();
    const allDayAccessor = this.eventAllDay();
    const variantAccessor = this.eventVariant();
    const resourceAccessor = this.eventResource();
    const slot = this.slotMinutes() * MINUTE;
    const items: GogSchedulerItem<T>[] = [];

    this.events().forEach((event, index) => {
      const sourceStart = toDate(readOption(event, startAccessor));
      if (!sourceStart) return;
      const allDay = readOption(event, allDayAccessor) === true;
      const readEnd = toDate(readOption(event, endAccessor));
      const sourceEnd =
        readEnd && readEnd.getTime() >= sourceStart.getTime()
          ? readEnd
          : allDay
            ? sourceStart
            : new Date(sourceStart.getTime() + slot);
      const variant = readOption(event, variantAccessor);
      const resource: unknown = readOption(event, resourceAccessor);
      items.push({
        event,
        index,
        title: String(readOption(event, titleAccessor) ?? ''),
        start: this.toWall(sourceStart),
        end: this.toWall(sourceEnd),
        allDay,
        variant: variant && SEVERITIES.includes(variant) ? variant : 'accent',
        resources: Array.isArray(resource)
          ? resource
          : (resource ?? null) === null
            ? []
            : [resource],
        sourceStart,
        sourceEnd,
      });
    });
    return items;
  });
  /** The events as they are drawn: one being dragged is where it would land, laid out with the rest. */
  private readonly items = computed<GogSchedulerItem<T>[]>(() => {
    const items = this.givenItems();
    const preview = this.dragPreview();
    if (!preview) return items;
    return items.map((item) =>
      item.index === preview.index
        ? {
            ...item,
            start: preview.start,
            end: preview.end,
            resources: this.movedResources(item, preview.from, preview.resource),
          }
        : item,
    );
  });

  // ── Resources ────────────────────────────────────────────────────────────────

  /** The columns or rows of resources, in a view that draws them; none elsewhere. */
  protected readonly lanes = computed<ResourceLane<R>[]>(() => {
    const view = this.view();
    const resources = this.resources();
    if (resources.length === 0 || (view !== 'day' && view !== 'timeline')) return [];
    const valueAccessor = this.resourceValue();
    const labelAccessor = this.resourceLabel();
    const lanes: ResourceLane<R>[] = resources.map((resource) => ({
      resource,
      value: readOption(resource, valueAccessor),
      label: String(readOption(resource, labelAccessor) ?? ''),
    }));
    // Read from the events as given: the lane must not go away under one being dragged out of it.
    const { start, end } = this.range();
    const known = new Set(lanes.map((lane) => lane.value));
    const homeless = this.givenItems().some(
      (item) =>
        !item.resources.some((value) => known.has(value)) &&
        isBeforeDay(item.start, end) &&
        !isBeforeDay(lastDayOf(item), start),
    );
    if (homeless) lanes.push({ resource: null, value: null, label: this.labels().noResource });
    return lanes;
  });

  private itemsOf(lane: number): GogSchedulerItem<T>[] {
    const lanes = this.lanes();
    const { resource, value } = lanes[lane];
    if (resource !== null) return this.items().filter((item) => item.resources.includes(value));
    const known = new Set(lanes.map((other) => other.value));
    return this.items().filter((item) => !item.resources.some((other) => known.has(other)));
  }

  /** The `resourceValue`s of a lane, for what is closed there; none for the lane of no resource. */
  private valuesOf(lane: number | null): unknown[] {
    const found = lane === null ? undefined : this.lanes()[lane];
    return found && found.resource !== null ? [found.value] : [];
  }

  /** An item's resources after a move between two lanes. The others it has stay. */
  private movedResources(
    item: GogSchedulerItem<T>,
    from: number | null,
    to: number | null,
  ): readonly unknown[] {
    if (from === to || from === null || to === null) return item.resources;
    const [left] = this.valuesOf(from);
    const added = this.valuesOf(to);
    const kept = item.resources.filter((value) => value !== left && !added.includes(value));
    return [...kept, ...added];
  }

  /** `resource` as the outputs carry it: absent where the view draws none. */
  private resourceOut(lane: number | null): { resource?: R | null } {
    return lane === null ? {} : { resource: this.lanes()[lane]?.resource ?? null };
  }

  /** The month grid, six weeks of cells. Empty in the other views. */
  protected readonly monthWeeks = computed<MonthWeek<T>[]>(() => {
    if (this.view() !== 'month') return [];
    const items = this.items();
    const anchor = this.anchor();
    const today = this.today();
    const limit = this.monthLimit();
    const formats = this.formats();

    return this.weeks().map((week) => {
      const rows = weekRows(items, week, true);
      const fitted = rows.map((day) => fitRows(day, limit));
      return {
        key: week[0].getTime(),
        name: formatDayRange(formats.dayName, week[0], addDays(week[week.length - 1], 1)),
        days: week.map((date, i) => {
          const closed = this.closedOn(date);
          const isClosed = isDayClosed(closed);
          return {
            date,
            key: date.getTime(),
            label: formats.dayNumber.format(date),
            name: withReason(formats.dayName.format(date), isClosed ? closed : []),
            outside: !isSameMonth(date, anchor),
            today: isSameDay(date, today),
            closed: isClosed,
            more: fitted[i].more,
          };
        }),
        bars: weekBars(
          rows,
          fitted.map((day) => day.shown.length),
        ).map((bar) => this.barView(bar, week)),
      };
    });
  });

  /** The week and day views' all-day row, as bars across the columns. Empty in the month view. */
  protected readonly allDayBars = computed<EventView<T>[]>(() => {
    if (!this.hasHourGrid()) return [];
    const week = this.weeks()[0];
    if (this.lanes().length > 0) {
      // A column per resource: its own all-day events, stacked, none of them across two.
      return this.lanes().flatMap((_, lane) => {
        const rows = weekRows(this.itemsOf(lane), week, false);
        return weekBars(rows, [rows[0].length]).map((bar) => ({
          ...this.barView(bar, week, lane),
          column: lane + 1,
        }));
      });
    }
    const rows = weekRows(this.items(), week, false);
    return weekBars(
      rows,
      rows.map((day) => day.length),
    ).map((bar) => this.barView(bar, week));
  });
  /** The all-day row's grid rows: top padding, one per bar row (at least one), bottom padding. */
  protected readonly allDayRowsTemplate = computed(() =>
    eventRowsTemplate(
      'var(--gog-scheduler-cell-padding)',
      Math.max(1, ...this.allDayBars().map((bar) => bar.row - 1)),
    ),
  );

  /** The week or day view's columns: its days, or the day's resources. Empty in the other views. */
  protected readonly columns = computed<DayColumn<T>[]>(() => {
    if (!this.hasHourGrid()) return [];
    const today = this.today();
    const formats = this.formats();
    const from = this.startMinute();
    const to = this.endMinute();
    const step = this.slotMinutes();
    const lanes = this.lanes();

    return this.weeks()[0].flatMap((date) =>
      (lanes.length > 0 ? lanes.map((_, lane) => lane) : [null]).map((lane) => {
        const closed = this.closedOn(date, this.valuesOf(lane));
        const items = lane === null ? this.items() : this.itemsOf(lane);
        const dayName = formats.dayName.format(date);
        return {
          date,
          key: lane === null ? `${date.getTime()}` : `${date.getTime()}:${lane}`,
          day: date.getTime(),
          resource: lane,
          weekday: formats.weekday.format(date),
          label: lane === null ? formats.dayNumber.format(date) : lanes[lane].label,
          name: lane === null ? dayName : `${lanes[lane].label}, ${dayName}`,
          today: isSameDay(date, today),
          closed: isDayClosed(closed),
          timed: timedPieces(items, date, from, to, step).map((piece) =>
            this.timedEventView(piece, date, lane),
          ),
          slots: this.slotsOf(date, closed),
          blocks: blocksOf(closed, from, to, step),
        };
      }),
    );
  });
  /** With resources, the columns keep a width and scroll sideways past it. */
  protected readonly wideMinWidth = computed(() =>
    this.lanes().length > 0
      ? `calc(var(--gog-scheduler-gutter-width) + var(--gog-scheduler-resource-column-min-width) * ${this.lanes().length})`
      : null,
  );

  /** The slots of a day, inside the drawn hours, named and with those that are closed marked. */
  private slotsOf(date: Date, closed: readonly ClosedRange[]): Slot[] {
    const format = this.formats().slot;
    const step = this.slotMinutes();
    const slots: Slot[] = [];
    for (let minute = this.startMinute(); minute < this.endMinute(); minute += step) {
      const isClosed = isRangeClosed(closed, minute, minute + step);
      slots.push({
        minute,
        name: withReason(
          format.format(atMinute(date, minute)),
          isClosed ? closed.filter((range) => range.from < minute + step && range.to > minute) : [],
        ),
        closed: isClosed,
      });
    }
    return slots;
  }

  // ── The timeline ─────────────────────────────────────────────────────────────

  /** The timeline's columns, for its header: the hours at their offsets in percent, or the days. */
  protected readonly timelineHead = computed(() => {
    if (this.view() !== 'timeline') return [];
    const formats = this.formats();
    if (this.timelineByHour()) {
      const span = this.timelineSpan();
      return this.hours().map(({ minute, label }) => ({
        date: this.weeks()[0][0],
        key: minute,
        weekday: '',
        label,
        name: '',
        today: false,
        offset: ((minute - this.startMinute()) / span) * 100,
      }));
    }
    return this.weeks()[0].map((date) => ({
      date,
      key: date.getTime(),
      weekday: formats.weekday.format(date),
      label: formats.dayNumber.format(date),
      name: formats.dayName.format(date),
      today: isSameDay(date, this.today()),
      offset: 0,
    }));
  });
  /** The minutes its slots cover — past the last hour when a slot does not divide the day evenly. */
  private readonly timelineSpan = computed(() => {
    const step = this.slotMinutes();
    return Math.ceil((this.endMinute() - this.startMinute()) / step) * step;
  });

  protected readonly timeline = computed<TimelineRow<T>[]>(() => {
    if (this.view() !== 'timeline') return [];
    const lanes = this.lanes();
    return (lanes.length > 0 ? lanes.map((_, lane) => lane) : [null]).map((lane) => ({
      key: lane ?? 0,
      resource: lane,
      label: lane === null ? '' : lanes[lane].label,
      ...(this.timelineByHour() ? this.hoursRow(lane) : this.daysRow(lane)),
    }));
  });

  private hoursRow(lane: number | null) {
    const date = this.weeks()[0][0];
    const from = this.startMinute();
    const span = this.timelineSpan();
    const step = this.slotMinutes();
    const closed = this.closedOn(date, this.valuesOf(lane));
    const items = lane === null ? this.items() : this.itemsOf(lane);
    const pieces = timedPieces(items, date, from, this.endMinute(), step, true);
    return {
      lanes: Math.max(1, ...pieces.map((piece) => piece.lane + 1)),
      cells: this.slotsOf(date, closed).map((slot) => ({ ...slot, day: date })),
      events: pieces.map((piece) =>
        this.eventView(piece.item, date, {
          resource: lane,
          continuesBefore: piece.continuesBefore,
          continuesAfter: piece.continuesAfter,
          inset: ((piece.startMinute - from) / span) * 100,
          width: (Math.max(piece.endMinute - piece.startMinute, step) / span) * 100,
          row: piece.lane,
        }),
      ),
      blocks: blocksOf(closed, from, this.endMinute(), span / 100),
    };
  }

  private daysRow(lane: number | null) {
    const days = this.weeks()[0];
    const formats = this.formats();
    const rows = weekRows(lane === null ? this.items() : this.itemsOf(lane), days, true);
    const bars = weekBars(
      rows,
      rows.map((day) => day.length),
    );
    return {
      lanes: Math.max(1, ...rows.map((day) => day.length)),
      cells: days.map((day) => {
        const closed = this.closedOn(day, this.valuesOf(lane));
        const isClosed = isDayClosed(closed);
        return {
          day,
          minute: 0,
          name: withReason(formats.dayName.format(day), isClosed ? closed : []),
          closed: isClosed,
        };
      }),
      events: bars.map((bar) => this.barView(bar, days, lane)),
      blocks: [],
    };
  }

  /** A row of days has the all-day row's grid: padding, a row per lane, padding. */
  protected timelineRowsTemplate(lanes: number): string {
    return eventRowsTemplate('var(--gog-scheduler-cell-padding)', lanes);
  }
  /** A row of hours is placed by hand, so it says how tall its lanes are. */
  protected timelineRowHeight(lanes: number): string {
    return `calc(var(--gog-scheduler-cell-padding) * 2 + var(--gog-scheduler-event-min-height) * ${lanes} + var(--gog-scheduler-event-gap) * ${lanes - 1})`;
  }
  protected readonly timelineMinWidth = computed(() => {
    const label = this.lanes().length > 0 ? 'var(--gog-scheduler-timeline-label-width) + ' : '';
    const column = this.timelineByHour()
      ? 'var(--gog-scheduler-timeline-slot-width)'
      : 'var(--gog-scheduler-timeline-day-width)';
    return `calc(${label}${column} * ${this.timeline()[0]?.cells.length ?? 1})`;
  });
  /** Where "now" is in a timeline of today's hours, in percent, or `null`. */
  protected readonly timelineNow = computed(() => {
    const offset = this.nowOffset();
    if (offset === null || !this.timelineByHour()) return null;
    if (!isSameDay(this.weeks()[0][0], this.today())) return null;
    return ((offset * this.slotMinutes()) / this.timelineSpan()) * 100;
  });

  // ── The year ─────────────────────────────────────────────────────────────────

  protected readonly year = computed<YearMonth[]>(() => {
    if (this.view() !== 'year') return [];
    const formats = this.formats();
    const labels = this.labels();
    const today = this.today();
    const { start, end } = this.range();
    const counts = countByDay(this.items(), start, end);
    const columns = this.weekdays().map((weekday) => weekday.day);
    return Array.from({ length: 12 }, (_, month) => {
      const first = new Date(start.getFullYear(), month, 1);
      const days: YearMonth['days'] = [];
      for (let date = first; date.getMonth() === month; date = addDays(date, 1)) {
        const column = columns.indexOf(date.getDay()) + 1;
        if (column === 0) continue;
        const count = counts.get(date.getTime()) ?? 0;
        const closed = this.closedOn(date);
        const isClosed = isDayClosed(closed);
        const name = withReason(formats.dayName.format(date), isClosed ? closed : []);
        days.push({
          date,
          key: date.getTime(),
          label: formats.dayNumber.format(date),
          name: count > 0 ? `${name}, ${labels.eventCount(count)}` : name,
          column,
          today: isSameDay(date, today),
          closed: isClosed,
          busy: count > 0,
        });
      }
      return {
        key: month,
        date: first,
        label: formats.monthLong.format(first),
        name: formats.month.format(first),
        days,
      };
    });
  });

  /**
   * The agenda: each drawn day that has events, with every event touching it — a multi-day event
   * is listed on each of its days, as the month draws it in each of its cells. Empty elsewhere.
   */
  protected readonly agenda = computed<AgendaDay<T>[]>(() => {
    if (this.view() !== 'agenda') return [];
    const items = this.items();
    const today = this.today();
    const formats = this.formats();
    return this.weeks()[0].flatMap((date) => {
      const pieces = dayPieces(items, date);
      if (pieces.length === 0) return [];
      return [
        {
          date,
          key: date.getTime(),
          weekday: formats.weekday.format(date),
          label: formats.dayNumber.format(date),
          month: formats.monthShort.format(date),
          name: formats.dayName.format(date),
          today: isSameDay(date, today),
          events: pieces.map((piece) =>
            this.eventView(piece.item, date, {
              continuesBefore: piece.continuesBefore,
              continuesAfter: piece.continuesAfter,
            }),
          ),
        },
      ];
    });
  });

  /** Where the "now" line sits in the hour grid, in slots from the top, or `null` off the grid. */
  protected readonly nowOffset = computed(() => {
    const wall = this.toWall(this.now());
    const minute = wall.getHours() * 60 + wall.getMinutes();
    if (minute < this.startMinute() || minute >= this.endMinute()) return null;
    return (minute - this.startMinute()) / this.slotMinutes();
  });

  // ── "+N more" ────────────────────────────────────────────────────────────────

  /** The day whose events the popover lists, while it is open. */
  protected readonly moreDay = signal<Date | null>(null);
  protected readonly moreDayName = computed(() => {
    const day = this.moreDay();
    return day ? this.formats().dayName.format(day) : '';
  });
  /** Every event of that day, in the order the cell draws them — a list, so no bars and no gaps. */
  protected readonly moreDayEvents = computed(() => {
    const day = this.moreDay();
    if (!day) return [];
    return dayPieces(this.items(), day).map((piece) => this.eventView(piece.item, day));
  });

  // ── Editing ──────────────────────────────────────────────────────────────────

  /** Never read: types the context menu template's `let-target`. */
  protected readonly menuTargets: readonly MenuTarget<T>[] = [];

  /** A move or a new end chosen from the menu, waiting for the slot or day it goes to. */
  protected readonly pending = signal<Pending<T> | null>(null);
  /** The place last chosen for it would not do. */
  protected readonly pendingRefused = signal(false);
  protected readonly pendingText = computed(() => {
    const pending = this.pending();
    if (!pending) return '';
    const labels = this.labels();
    return pending.change === 'move'
      ? labels.movingEvent(pending.item.title)
      : labels.resizingEvent(pending.item.title);
  });

  /** Every event button drawn, by its key, so a right-click on one can find what it shows. */
  private readonly drawnEvents = computed(() => {
    const drawn = new Map<string, EventView<T>>();
    for (const week of this.monthWeeks()) for (const bar of week.bars) drawn.set(bar.key, bar);
    for (const bar of this.allDayBars()) drawn.set(bar.key, bar);
    for (const column of this.columns()) {
      for (const event of column.timed) drawn.set(event.key, event);
    }
    for (const event of this.moreDayEvents()) drawn.set(event.key, event);
    for (const row of this.timeline()) for (const event of row.events) drawn.set(event.key, event);
    for (const day of this.agenda()) for (const event of day.events) drawn.set(event.key, event);
    return drawn;
  });

  /**
   * What a right-click landed on, for `gogContextMenuResolve`. An arrow function so the template can
   * hand it over as it is. `null` — a press outside any day — leaves the browser's own menu.
   */
  protected readonly resolveMenuTarget = (element: HTMLElement): MenuTarget<T> | null => {
    const target = element.closest<HTMLElement>('[data-kind]');
    if (!target) return null;
    const kind = target.dataset['kind'];
    if (kind === 'event') {
      const event = this.drawnEvents().get(target.dataset['key'] ?? '');
      return event ? { kind: 'event', event } : null;
    }
    const place = placeOf(target);
    return { kind: place.minute === null ? 'day' : 'slot', ...place };
  };

  // ── Dragging ─────────────────────────────────────────────────────────────────

  private drag: DragState<T> | null = null;
  /** Move or resize under way: the dragged event's index and where it would land, as wall dates. */
  protected readonly dragPreview = signal<
    (Landing & { index: number; from: number | null }) | null
  >(null);
  /** Create under way: the stretch dragged across, as wall dates. */
  protected readonly createPreview = signal<(Landing & { allDay: boolean }) | null>(null);
  protected readonly dragging = computed(
    () => this.dragPreview() !== null || this.createPreview() !== null,
  );
  protected readonly dragRefused = computed(
    () => (this.dragPreview() ?? this.createPreview())?.allowed === false,
  );
  /** Set when a drag ends, so the click the same press produces is not also a press. */
  private suppressClick = false;

  // ── Focus ────────────────────────────────────────────────────────────────────

  private readonly focusedDayState = signal<Date | null>(null);
  private readonly focusedMinuteState = signal<number | null>(null);
  private readonly focusedLaneState = signal(0);
  /** The resource column or row carrying the tab stops; `null` where none are drawn. */
  protected readonly focusedLane = computed(() => {
    const last = this.lanes().length - 1;
    return last < 0 ? null : Math.min(this.focusedLaneState(), last);
  });

  /** The day carrying the tab stops: the one last focused if it is drawn, else today, else the anchor. */
  protected readonly focusedDay = computed(() => {
    const { start, end } = this.range();
    const drawn = (day: Date | null) =>
      day !== null &&
      !this.hidden().has(day.getDay()) &&
      !isBeforeDay(day, start) &&
      isBeforeDay(day, end);
    const candidates = [this.focusedDayState(), this.today(), this.anchor()];
    return candidates.find(drawn) ?? nearestDrawnDay(start, this.hidden());
  });

  /** The slot of the hour grid carrying its tab stop, snapped to a slot inside the drawn hours. */
  protected readonly focusedMinute = computed(() => {
    const from = this.startMinute();
    const step = this.slotMinutes();
    const wanted = this.focusedMinuteState() ?? clampInt(this.scrollToHour(), 0, 23) * 60;
    const last = from + Math.floor((this.endMinute() - from - 1) / step) * step;
    const snapped = from + Math.floor((wanted - from) / step) * step;
    return Math.min(Math.max(snapped, from), last);
  });

  constructor() {
    // The period drawn goes out as instants whenever it moves, and once at first render.
    effect(() => {
      const range = this.range();
      const view = this.view();
      untracked(() =>
        this.gogRangeChange.emit({
          start: this.fromWall(range.start),
          end: this.fromWall(range.end),
          view,
        }),
      );
    });

    // Open an hour grid scrolled to `scrollToHour`, not at midnight.
    effect(() => {
      const byHour = this.timelineByHour();
      if (!this.hasHourGrid() && !byHour) return;
      const minute = clampInt(this.scrollToHour(), 0, 23) * 60;
      afterNextRender(
        () => (byHour ? this.scrollTimelineTo(minute) : this.scrollHourGridTo(minute)),
        { injector: this.injector },
      );
    });

    if (this.isBrowser) {
      const timer = setInterval(() => this.now.set(new Date()), MINUTE);
      inject(DestroyRef).onDestroy(() => clearInterval(timer));
    }

    // A press that became a drag also ends in a click on whatever is under the pointer; caught
    // before any button's own handler sees it.
    this.host.addEventListener(
      'click',
      (event) => {
        if (!this.suppressClick) return;
        event.stopPropagation();
        event.preventDefault();
      },
      true,
    );
  }

  // ── Toolbar ──────────────────────────────────────────────────────────────────

  protected step(direction: number): void {
    this.moveAnchorTo(
      shiftAnchor(this.view(), this.anchor(), direction, this.runLength(), this.hidden()),
    );
  }

  protected goToToday(): void {
    this.moveAnchorTo(this.today());
  }

  protected selectView(view: unknown): void {
    if (typeof view === 'string' && ALL_VIEWS.includes(view as GogSchedulerView)) {
      this.view.set(view as GogSchedulerView);
    }
  }

  /** "+N more": the day's events in the popover, or the day view — whichever is configured. */
  protected openMore(day: Date, event: Event): void {
    if (this.resolvedMoreAction() === 'day') {
      this.openDay(day);
      return;
    }
    this.moreDay.set(day);
    this.morePopover().open(event.currentTarget as HTMLElement);
  }

  protected onMoreClosed(): void {
    this.moreDay.set(null);
  }

  /** A day's header in the week view, or "+N more" set to `'day'`: that day, as a day view. */
  protected openDay(day: Date): void {
    this.focusedDayState.set(day);
    this.view.set('day');
    this.moveAnchorTo(day);
  }

  /** A month's heading in the year view: that month. */
  protected openMonth(month: Date): void {
    this.view.set('month');
    this.moveAnchorTo(month);
  }

  /** A day of the year view: the day view of it, or — choosing a place — that day. */
  protected onYearDayClick(day: Date): void {
    if (this.pending()) this.applyPending({ day, minute: null, resource: null });
    else this.openDay(day);
  }

  // ── Presses ──────────────────────────────────────────────────────────────────

  protected onEventClick(view: EventView<T>, inPopover = false): void {
    if (inPopover) this.morePopover().close(false);
    // Choosing a place: from the keyboard, Enter on an event picks its day (the pointer passes
    // through events to the slot under them while a place is being chosen).
    if (this.pending()) {
      this.applyPending({ day: view.day, minute: null, resource: view.resource });
      return;
    }
    this.gogEventClick.emit({
      event: view.item.event,
      start: view.item.sourceStart,
      end: view.item.sourceEnd,
      allDay: view.item.allDay,
    });
  }

  protected onDayClick(day: Date, resource: number | null = null): void {
    this.pressPlace({ day, minute: null, resource });
  }

  protected onGridClick(event: Event): void {
    const target = (event.target as Element).closest<HTMLElement>('[data-kind]');
    const kind = target?.dataset['kind'];
    if (target && (kind === 'slot' || kind === 'day')) this.pressPlace(placeOf(target));
  }

  private pressPlace(place: Place): void {
    if (this.pending()) {
      this.applyPending(place);
      return;
    }
    const span = this.newEventAt(place);
    if (!this.isOpenFor(span, this.valuesOf(place.resource))) return;
    this.gogSlotClick.emit(this.slotOut(span, place.resource));
  }

  /** A new event at a place: a slot long, or the day. */
  private newEventAt({ day, minute }: Place): { start: Date; end: Date; allDay: boolean } {
    return minute === null
      ? { start: day, end: addDays(day, 1), allDay: true }
      : {
          start: atMinute(day, minute),
          end: atMinute(day, minute + this.slotMinutes()),
          allDay: false,
        };
  }

  private slotOut(
    { start, end, allDay }: { start: Date; end: Date; allDay: boolean },
    resource: number | null,
  ): GogSchedulerSlot<R> {
    return {
      start: this.fromWall(start),
      end: this.fromWall(end),
      allDay,
      ...this.resourceOut(resource),
    };
  }

  // ── Where an event may go ────────────────────────────────────────────────────

  private isOpenFor(
    span: { start: Date; end: Date; allDay: boolean },
    resources: readonly unknown[],
  ): boolean {
    return isSpanOpen(span, (day) => this.closedOn(day, resources));
  }

  /** Whether a place is open and `canPlace` has nothing against it. `item` is `null` for a new event. */
  private mayPlace(
    change: 'create' | 'move' | 'resize',
    item: GogSchedulerItem<T> | null,
    span: { start: Date; end: Date; allDay: boolean },
    from: number | null,
    resource: number | null,
  ): boolean {
    const resources = item ? this.movedResources(item, from, resource) : this.valuesOf(resource);
    if (!this.isOpenFor(span, resources)) return false;
    const canPlace = this.canPlace();
    return (
      !canPlace || canPlace({ change, event: item?.event ?? null, ...this.slotOut(span, resource) })
    );
  }

  // ── The context menu ─────────────────────────────────────────────────────────

  protected createAt(target: MenuTarget<T>): void {
    if (target.kind === 'event' || !this.canCreateAt(target)) return;
    this.gogEventCreate.emit(this.slotOut(this.newEventAt(target), target.resource));
  }

  protected canCreateAt(target: MenuTarget<T>): boolean {
    if (target.kind === 'event') return false;
    return this.mayPlace('create', null, this.newEventAt(target), null, target.resource);
  }

  protected deleteEvent(target: MenuTarget<T>): void {
    if (target.kind !== 'event') return;
    const { item } = target.event;
    this.gogEventDelete.emit({
      event: item.event,
      start: item.sourceStart,
      end: item.sourceEnd,
      allDay: item.allDay,
    });
  }

  /** Move or Change end: from here, the next slot or day pressed is where the event goes. */
  protected startPending(target: MenuTarget<T>, change: 'move' | 'resize'): void {
    if (target.kind !== 'event') return;
    this.pendingRefused.set(false);
    this.pending.set({ change, item: target.event.item, resource: target.event.resource });
  }

  protected cancelPending(): void {
    this.pending.set(null);
  }

  protected isPendingItem(item: GogSchedulerItem<T>): boolean {
    return this.pending()?.item.index === item.index;
  }

  /**
   * Where a pending change lands, given the slot (`minute`) or the whole day (`minute` null)
   * pressed. A move keeps the event's length — and, dropped on a day, its time of day. A new end
   * keeps the start, and is ignored if it would not come after it. A place that is closed, or that
   * `canPlace` refuses, leaves the change waiting for another.
   */
  private applyPending({ day, minute, resource }: Place): void {
    const pending = this.pending();
    if (!pending) return;
    const { item, change } = pending;
    const length = item.end.getTime() - item.start.getTime();
    let start = item.start;
    let end: Date;

    if (change === 'move') {
      if (item.allDay) start = day;
      else start = minute === null ? copyTimeOnto(day, item.start) : atMinute(day, minute);
      end = item.allDay
        ? addDays(start, Math.round(length / (24 * 60 * MINUTE)))
        : new Date(start.getTime() + length);
    } else if (item.allDay || minute === null) {
      end = item.allDay ? addDays(day, 1) : copyTimeOnto(day, item.end);
    } else {
      end = atMinute(day, minute + this.slotMinutes());
    }
    if (change === 'resize' && end.getTime() <= start.getTime()) return;
    // A new end stays with the resource it began on, whichever one was pressed. Picked in a view with
    // no resources and dropped in one that has them, it goes from the first it is drawn under.
    const from = resource === null ? null : (pending.resource ?? this.laneOf(item));
    const to = change === 'resize' ? from : resource;
    if (!this.mayPlace(change, item, { start, end, allDay: item.allDay }, from, to)) {
      this.pendingRefused.set(true);
      return;
    }

    this.pending.set(null);
    this.emitChange(change, item, { start, end }, from, to);
  }

  private laneOf(item: GogSchedulerItem<T>): number {
    return Math.max(
      0,
      this.lanes().findIndex((_, lane) =>
        this.itemsOf(lane).some((other) => other.index === item.index),
      ),
    );
  }

  private emitChange(
    change: 'move' | 'resize',
    item: GogSchedulerItem<T>,
    { start, end }: { start: Date; end: Date },
    from: number | null,
    to: number | null,
  ): void {
    this.gogEventChange.emit({
      event: item.event,
      change,
      start: this.fromWall(start),
      end: this.fromWall(end),
      allDay: item.allDay,
      previousStart: item.sourceStart,
      previousEnd: item.sourceEnd,
      ...(to === null
        ? {}
        : {
            resource: this.lanes()[to]?.resource ?? null,
            previousResource: this.lanes()[from ?? to]?.resource ?? null,
          }),
    });
  }

  // ── Dragging ─────────────────────────────────────────────────────────────────

  /**
   * A primary press with a mouse or a pen, while editable: on an event it may become a move — or,
   * on the event's end handle, a new end — and on an empty slot or day a new event. Nothing
   * happens until the pointer travels `DRAG_THRESHOLD` pixels, so a click stays a click.
   *
   * Touch is left out: a long press is how Android opens the context menu, and a drag on the same
   * gesture would take it away. The keyboard reaches the same actions through the menu. (iOS
   * Safari fires no `contextmenu` at all, so there editing has no path yet — `docs/backlog.md`.)
   */
  protected onPointerDown(event: PointerEvent): void {
    if (this.isReadonly() || this.loading() || this.pending()) return;
    if (event.button !== 0 || event.pointerType === 'touch') return;
    const element = event.target as HTMLElement;
    const target = element.closest<HTMLElement>('[data-kind]');
    if (!target) return;
    const kind = target.dataset['kind'];
    const base = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, started: false };

    if (kind === 'event') {
      const view = this.drawnEvents().get(target.dataset['key'] ?? '');
      if (!view) return;
      const fallback: Place =
        view.item.allDay || isSpanning(view.item) || !target.closest('.gog-scheduler__column')
          ? { day: view.day, minute: null, resource: view.resource }
          : {
              day: view.day,
              minute: this.slotStartOf(view.item.start),
              resource: view.resource,
            };
      this.drag = {
        ...base,
        mode: element.closest('[data-resize]') ? 'resize' : 'move',
        item: view.item,
        origin: this.placeAt(event.clientX, event.clientY) ?? fallback,
      };
      return;
    }
    if (kind === 'slot' || kind === 'day' || kind === 'allday') {
      this.drag = {
        ...base,
        mode: 'create',
        item: null,
        origin: placeOf(target),
      };
    }
  }

  protected onPointerMove(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    if (!drag.started) {
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < DRAG_THRESHOLD) return;
      drag.started = true;
      // Captured only now: captured from the press, the click a plain press makes would go to the
      // host rather than to the button pressed.
      try {
        this.host.setPointerCapture?.(event.pointerId);
      } catch {
        // A pointer that is already gone cannot be captured; the drag still follows the moves.
      }
      this.host.ownerDocument.getSelection?.()?.removeAllRanges();
    }
    this.autoScroll(event.clientX, event.clientY);
    const place = this.placeAt(event.clientX, event.clientY);
    if (place) this.preview(drag, place);
  }

  protected onPointerUp(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    this.drag = null;
    if (!drag.started) return;
    this.swallowNextClick();
    const moved = this.dragPreview();
    const created = this.createPreview();
    this.dragPreview.set(null);
    this.createPreview.set(null);

    if (drag.mode === 'create') {
      if (created?.allowed) this.gogEventCreate.emit(this.slotOut(created, created.resource));
      return;
    }
    const item = drag.item;
    if (!item || !moved?.allowed) return;
    if (
      sameTime(moved.start, item.start) &&
      sameTime(moved.end, item.end) &&
      moved.resource === moved.from
    ) {
      return;
    }
    this.emitChange(drag.mode, item, moved, moved.from, moved.resource);
  }

  /** Escape, a cancelled pointer, or the scheduler going busy: drop the drag, emit nothing. */
  protected cancelDrag(): void {
    if (this.drag?.started) this.swallowNextClick();
    this.drag = null;
    this.dragPreview.set(null);
    this.createPreview.set(null);
  }

  protected onEscape(): void {
    this.cancelDrag();
    this.cancelPending();
  }

  /** Whether a slot of the hour grid is inside the stretch being dragged across to create. */
  protected isInCreate(day: Date, minute: number, resource: number | null = null): boolean {
    const created = this.createPreview();
    if (!created || created.allDay || created.resource !== resource) return false;
    const at = atMinute(day, minute).getTime();
    return at >= created.start.getTime() && at < created.end.getTime();
  }

  /** Whether a whole day is inside the stretch being dragged across to create. */
  protected isDayInCreate(day: Date, resource: number | null = null): boolean {
    const created = this.createPreview();
    return (
      !!created &&
      created.allDay &&
      created.resource === resource &&
      !isBeforeDay(day, created.start) &&
      isBeforeDay(day, created.end)
    );
  }

  private preview(drag: DragState<T>, place: Place): void {
    if (drag.mode === 'create') {
      const origin = drag.origin;
      let span: { start: Date; end: Date; allDay: boolean };
      if (origin.minute !== null && place.minute !== null) {
        // A new event stays in the column, or with the resource, it was started in.
        const from = Math.min(origin.minute, place.minute);
        const to = Math.max(origin.minute, place.minute) + this.slotMinutes();
        span = {
          start: atMinute(origin.day, from),
          end: atMinute(origin.day, to),
          allDay: false,
        };
      } else if (origin.minute === null && place.minute === null) {
        const first = isBeforeDay(place.day, origin.day) ? place.day : origin.day;
        const last = isBeforeDay(place.day, origin.day) ? origin.day : place.day;
        span = { start: first, end: addDays(last, 1), allDay: true };
      } else {
        return;
      }
      const resource = origin.resource;
      const allowed = this.mayPlace('create', null, span, null, resource);
      this.createPreview.set({ ...span, resource, allowed });
      return;
    }
    const item = drag.item;
    if (!item) return;
    const span = this.dropSpan(item, drag.mode, drag.origin, place);
    if (!span) return;
    const from = drag.origin.resource;
    const resource = drag.mode === 'move' ? place.resource : from;
    const allowed = this.mayPlace(
      drag.mode,
      item,
      { ...span, allDay: item.allDay },
      from,
      resource,
    );
    this.dragPreview.set({ index: item.index, ...span, from, resource, allowed });
  }

  /**
   * Where a moved or resized event lands, as wall dates, or `null` where it cannot. A move keeps
   * the event's length and where it was grabbed: by the minute between two slots of the hour grid,
   * by the day anywhere else (keeping its time of day). A new end is the end of the slot, or of the
   * day, under the pointer, and must come after the start.
   */
  private dropSpan(
    item: GogSchedulerItem<T>,
    mode: 'move' | 'resize',
    origin: Place,
    place: Place,
  ): { start: Date; end: Date } | null {
    if (mode === 'move') {
      if (!item.allDay && origin.minute !== null && place.minute !== null) {
        const grabbed = atMinute(origin.day, origin.minute).getTime() - item.start.getTime();
        const start = new Date(atMinute(place.day, place.minute).getTime() - grabbed);
        return {
          start,
          end: new Date(start.getTime() + item.end.getTime() - item.start.getTime()),
        };
      }
      const days = Math.round(
        (startOfDay(place.day).getTime() - startOfDay(origin.day).getTime()) / DAY,
      );
      return { start: addDays(item.start, days), end: addDays(item.end, days) };
    }
    const end = item.allDay
      ? addDays(place.day, 1)
      : place.minute !== null
        ? atMinute(place.day, place.minute + this.slotMinutes())
        : copyTimeOnto(place.day, item.end);
    return end.getTime() > item.start.getTime() ? { start: item.start, end } : null;
  }

  /**
   * The slot or day under a point. Read through `elementsFromPoint`, so the event being dragged —
   * drawn under the pointer — does not hide the place beneath it.
   */
  private placeAt(x: number, y: number): Place | null {
    const stack = this.host.ownerDocument.elementsFromPoint?.(x, y) ?? [];
    for (const element of stack) {
      if (!this.host.contains(element)) continue;
      const target = (element as HTMLElement).closest<HTMLElement>('[data-kind]');
      const kind = target?.dataset['kind'];
      if (target && (kind === 'slot' || kind === 'day' || kind === 'allday')) {
        return placeOf(target);
      }
    }
    return null;
  }

  /** Near an edge of the hour grid or the timeline, a drag scrolls it a slot at a time. */
  private autoScroll(x: number, y: number): void {
    const viewport = this.viewport();
    if (!viewport) return;
    const rect = viewport.getBoundingClientRect();
    const slot = this.host.querySelector<HTMLElement>('.gog-scheduler__slot');
    const cover = this.coveredBy(viewport);
    if (y < rect.top + cover.top + AUTO_SCROLL_EDGE) viewport.scrollTop -= slot?.offsetHeight || 24;
    else if (y > rect.bottom - AUTO_SCROLL_EDGE) viewport.scrollTop += slot?.offsetHeight || 24;
    if (viewport.scrollWidth <= viewport.clientWidth) return;
    // `scrollLeft` grows to the right in both directions of text, so the edges are physical.
    const step = slot?.offsetWidth || 24;
    if (x < rect.left + cover.left + AUTO_SCROLL_EDGE) viewport.scrollLeft -= step;
    else if (x > rect.right - cover.right - AUTO_SCROLL_EDGE) viewport.scrollLeft += step;
  }

  private viewport(): HTMLElement | null {
    return this.host.querySelector<HTMLElement>('.gog-scheduler__body .gog-scroll__viewport');
  }

  /** What the header and the labels that stay in place hide of the viewport, on each side. */
  private coveredBy(viewport: HTMLElement): { top: number; left: number; right: number } {
    const side =
      viewport.querySelector<HTMLElement>('.gog-scheduler__pinned-side')?.offsetWidth ?? 0;
    const rtl = getComputedStyle(this.host).direction === 'rtl';
    return {
      top: viewport.querySelector<HTMLElement>('.gog-scheduler__pinned-top')?.offsetHeight ?? 0,
      left: rtl ? 0 : side,
      right: rtl ? side : 0,
    };
  }

  /** The start of the slot a wall time falls in, inside the drawn hours. */
  private slotStartOf(date: Date): number {
    return this.focusedMinuteFor(date.getHours() * 60 + date.getMinutes());
  }

  private swallowNextClick(): void {
    this.suppressClick = true;
    setTimeout(() => (this.suppressClick = false));
  }

  // ── Keyboard ─────────────────────────────────────────────────────────────────

  /** Whichever element took focus — by Tab or by pointer — carries the tab stops from now on. */
  protected onFocusIn(event: FocusEvent): void {
    const target = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-day]');
    if (!target) return;
    const first = new Date(Number(target.dataset['day']));
    const last = target.dataset['last'] ? new Date(Number(target.dataset['last'])) : first;
    // A bar focused from one of its own days keeps that day; from elsewhere, its first day.
    const day = this.focusedDay();
    if (isBeforeDay(day, first) || isAfterDay(day, last)) this.focusedDayState.set(first);
    const { resource } = placeOf(target);
    if (resource !== null) this.focusedLaneState.set(resource);
    if (target.dataset['minute'] !== undefined) {
      this.focusedMinuteState.set(Number(target.dataset['minute']));
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    const target = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-kind]');
    if (!target) return;
    const kind = target.dataset['kind'] as FocusKind;
    const day = this.focusedDay();
    const rtl = getComputedStyle(this.host).direction === 'rtl';
    const view = this.view();
    const inGrid = kind === 'slot';
    const byWeek = view === 'month' || view === 'year';
    const hidden = this.hidden();
    // Which way the arrows along the line go: through a timeline's hours, across the resources of a
    // day, or from day to day.
    const alongHours = this.timelineByHour();
    const lanes = this.lanes().length;
    const alongLanes = view === 'day' && lanes > 0;
    let nextDay = day;
    let nextMinute = this.focusedMinute();
    let nextLane = this.focusedLane() ?? 0;
    const along = (step: 1 | -1) => {
      if (alongHours) nextMinute += step * this.slotMinutes();
      else if (alongLanes) nextLane += step;
      else nextDay = nearestDrawnDay(addDays(day, step), hidden, step);
    };

    switch (event.key) {
      case 'ArrowLeft':
        along(rtl ? 1 : -1);
        break;
      case 'ArrowRight':
        along(rtl ? -1 : 1);
        break;
      case 'ArrowUp':
        if (byWeek) nextDay = addDays(day, -7);
        else if (view === 'timeline') nextLane -= 1;
        else if (inGrid) nextMinute -= this.slotMinutes();
        else return;
        break;
      case 'ArrowDown':
        if (byWeek) nextDay = addDays(day, 7);
        else if (view === 'timeline') nextLane += 1;
        else if (inGrid) nextMinute += this.slotMinutes();
        else return;
        break;
      case 'Home':
        if (inGrid) nextMinute = this.startMinute();
        else if (alongLanes) nextLane = 0;
        else if (view === 'timeline') nextDay = this.range().start;
        else {
          const first = addDays(day, -weekdayOffset(day, this.resolvedFirstDayOfWeek()));
          nextDay = nearestDrawnDay(first, hidden);
        }
        break;
      case 'End':
        if (inGrid) nextMinute = this.endMinute() - 1;
        else if (alongLanes) nextLane = lanes - 1;
        else if (view === 'timeline') nextDay = addDays(this.range().end, -1);
        else {
          const last = addDays(day, 6 - weekdayOffset(day, this.resolvedFirstDayOfWeek()));
          nextDay = nearestDrawnDay(last, hidden, -1);
        }
        break;
      case 'PageUp':
        nextDay = nearestDrawnDay(shiftAnchor(view, day, -1, this.runLength(), hidden), hidden, -1);
        break;
      case 'PageDown':
        nextDay = nearestDrawnDay(shiftAnchor(view, day, 1, this.runLength(), hidden), hidden);
        break;
      default:
        return;
    }

    event.preventDefault();
    this.focusedDayState.set(nextDay);
    this.focusedMinuteState.set(
      Math.min(Math.max(nextMinute, this.startMinute()), this.endMinute() - 1),
    );
    this.focusedLaneState.set(Math.min(Math.max(nextLane, 0), Math.max(lanes - 1, 0)));
    const { start, end } = this.range();
    if (isBeforeDay(nextDay, start) || !isBeforeDay(nextDay, end)) {
      this.moveAnchorTo(nextDay);
    }
    this.focusKind(kind === 'event' || kind === 'more' ? this.placeKind() : kind);
  }

  /** A day's heading in the agenda: the day view of it, or — choosing a place — that day. */
  protected onAgendaDayClick(day: Date): void {
    if (this.pending()) {
      this.applyPending({ day, minute: null, resource: null });
      return;
    }
    this.openDay(day);
  }

  /**
   * The agenda is a list, and every heading and event in it is a tab stop of its own. The arrows
   * and Home/End move along it as well; PageUp/PageDown step the period and land on its first item.
   */
  protected onAgendaKeydown(event: KeyboardEvent): void {
    const items = Array.from(
      this.host.querySelectorAll<HTMLElement>('.gog-scheduler__agenda [data-kind]'),
    );
    const index = items.indexOf(event.target as HTMLElement);
    let next: number;
    switch (event.key) {
      case 'ArrowDown':
        next = index + 1;
        break;
      case 'ArrowUp':
        next = index - 1;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = items.length - 1;
        break;
      case 'PageUp':
      case 'PageDown':
        event.preventDefault();
        this.step(event.key === 'PageUp' ? -1 : 1);
        afterNextRender(
          () =>
            (
              this.host.querySelector<HTMLElement>('.gog-scheduler__agenda [data-kind]') ??
              this.host.querySelector<HTMLElement>('.gog-scheduler__agenda')
            )?.focus(),
          { injector: this.injector },
        );
        return;
      default:
        return;
    }
    if (index === -1 || items.length === 0) return;
    event.preventDefault();
    items[Math.min(Math.max(next, 0), items.length - 1)].focus();
  }

  // ── Internals ────────────────────────────────────────────────────────────────

  protected isFocusedDay(day: Date): boolean {
    return isSameDay(day, this.focusedDay());
  }

  protected isFocusedPlace(day: Date, resource: number | null): boolean {
    return this.isFocusedDay(day) && resource === this.focusedLane();
  }

  /** A bar carries a tab stop while the focused day is one of the days it covers. */
  protected isFocusedSpan(event: EventView<T>): boolean {
    if (event.resource !== this.focusedLane()) return false;
    const day = this.focusedDay();
    return !isBeforeDay(day, event.day) && !isAfterDay(day, event.lastDay);
  }

  private moveAnchorTo(day: Date): void {
    this.date.set(this.fromWall(day));
  }

  /** The view's own places, which focus goes back to from an event. */
  private placeKind(): FocusKind {
    return this.hasHourGrid() || this.timelineByHour() ? 'slot' : 'day';
  }

  /** After the render the move causes, focus the element of `kind` that now has the tab stop. */
  private focusKind(kind: FocusKind): void {
    afterNextRender(
      () => {
        const host = this.host;
        const element =
          host.querySelector<HTMLElement>(`[data-kind="${kind}"][tabindex="0"]`) ??
          host.querySelector<HTMLElement>(`[data-kind="${this.placeKind()}"][tabindex="0"]`);
        element?.focus();
        if (element) this.uncover(element);
      },
      { injector: this.injector },
    );
  }

  /** The browser scrolls to what is focused, but not out from under the header that stays in place. */
  private uncover(element: HTMLElement): void {
    const viewport = this.viewport();
    if (!viewport?.contains(element) || element.closest('.gog-scheduler__pinned-top')) return;
    const cover = this.coveredBy(viewport);
    const hidden =
      viewport.getBoundingClientRect().top + cover.top - element.getBoundingClientRect().top;
    if (cover.top > 0 && hidden > 0) viewport.scrollTop -= hidden;
  }

  /** Sideways, so that the slot is the first one beside the labels. */
  private scrollTimelineTo(minute: number): void {
    const viewport = this.viewport();
    const slot = this.host.querySelector<HTMLElement>(
      `.gog-scheduler__slot[data-minute="${this.focusedMinuteFor(minute)}"]`,
    );
    if (!viewport || !slot) return;
    const cover = this.coveredBy(viewport);
    const view = viewport.getBoundingClientRect();
    const rect = slot.getBoundingClientRect();
    const rtl = getComputedStyle(this.host).direction === 'rtl';
    const by = rtl ? rect.right - (view.right - cover.right) : rect.left - (view.left + cover.left);
    this.hourScroll()?.scrollTo({ left: viewport.scrollLeft + by, behavior: 'instant' });
  }

  private scrollHourGridTo(minute: number): void {
    const slot = this.host.querySelector<HTMLElement>(
      `.gog-scheduler__slot[data-minute="${this.focusedMinuteFor(minute)}"]`,
    );
    if (slot) this.hourScroll()?.scrollTo({ top: slot.offsetTop, behavior: 'instant' });
  }

  /** The slot start at or before `minute`, inside the drawn hours. */
  private focusedMinuteFor(minute: number): number {
    const from = this.startMinute();
    const step = this.slotMinutes();
    return Math.max(from, from + Math.floor((minute - from) / step) * step);
  }

  /** A bar of a week row: one button from its first day to its last, in the grid's own rows. */
  private barView(
    bar: GogSchedulerBar<T>,
    week: readonly Date[],
    resource: number | null = null,
  ): EventView<T> {
    return this.eventView(bar.item, week[bar.column], {
      resource,
      lastDay: week[bar.column + bar.span - 1],
      continuesBefore: bar.continuesBefore,
      continuesAfter: bar.continuesAfter,
      column: bar.column + 1,
      span: bar.span,
      // Grid row 1 is the day number's (or the top padding), so the first event row is 2.
      row: bar.row + 2,
    });
  }

  private timedEventView(
    piece: GogSchedulerTimedPiece<T>,
    day: Date,
    resource: number | null,
  ): EventView<T> {
    const step = this.slotMinutes();
    const length = Math.max(piece.endMinute - piece.startMinute, step);
    return this.eventView(piece.item, day, {
      resource,
      continuesBefore: piece.continuesBefore,
      continuesAfter: piece.continuesAfter,
      top: (piece.startMinute - this.startMinute()) / step,
      height: length / step,
      inset: (piece.lane / piece.lanes) * 100,
      width: 100 / piece.lanes,
    });
  }

  private eventView(
    item: GogSchedulerItem<T>,
    day: Date,
    place: Partial<
      Pick<
        EventView<T>,
        | 'lastDay'
        | 'resource'
        | 'continuesBefore'
        | 'continuesAfter'
        | 'column'
        | 'span'
        | 'row'
        | 'top'
        | 'height'
        | 'inset'
        | 'width'
      >
    > = {},
  ): EventView<T> {
    const formats = this.formats();
    const time = item.allDay
      ? ''
      : item.end.getTime() > item.start.getTime()
        ? formats.time.formatRange(item.start, item.end)
        : formats.time.format(item.start);
    const when = item.allDay
      ? `${formatDayRange(formats.dayName, item.start, item.end)}, ${this.labels().allDay}`
      : item.end.getTime() > item.start.getTime()
        ? formats.slot.formatRange(item.start, item.end)
        : formats.slot.format(item.start);
    return {
      key:
        (place.resource ?? null) === null
          ? `${item.index}:${day.getTime()}`
          : `${item.index}:${day.getTime()}:${place.resource}`,
      item,
      day,
      name: item.title ? `${item.title}, ${when}` : when,
      time,
      startTime: item.allDay ? '' : formats.time.format(item.start),
      context: {
        $implicit: item.event,
        event: item.event,
        title: item.title,
        start: item.sourceStart,
        end: item.sourceEnd,
        allDay: item.allDay,
        time,
        view: this.view(),
      },
      lastDay: place.lastDay ?? day,
      resource: place.resource ?? null,
      continuesBefore: place.continuesBefore ?? false,
      continuesAfter: place.continuesAfter ?? false,
      column: place.column ?? 0,
      span: place.span ?? 1,
      row: place.row ?? 0,
      top: place.top ?? 0,
      height: place.height ?? 0,
      inset: place.inset ?? 0,
      width: place.width ?? 100,
    };
  }

  private toWall<D extends Date | null>(date: D): D {
    const zone = this.resolvedTimeZone();
    return (date && zone ? gogToZonedTime(date, zone) : date) as D;
  }

  private fromWall(date: Date): Date {
    const zone = this.resolvedTimeZone();
    return zone ? gogFromZonedTime(date, zone) : date;
  }
}

/**
 * Grid rows for a run of event rows: the first row as given (the day number's, or a padding), one
 * row per event row, and the cell padding under them.
 */
function eventRowsTemplate(first: string, rows: number): string {
  return `${first} repeat(${rows}, var(--gog-scheduler-event-min-height)) var(--gog-scheduler-cell-padding)`;
}

/** A wall date `minute` minutes after `day`'s midnight on the clock — past 24:00 rolls over. */
function atMinute(day: Date, minute: number): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minute);
}

/** The slot or day an element stands for, from its `data-*`. */
function placeOf(element: HTMLElement): Place {
  const { day, minute, resource } = element.dataset;
  return {
    day: new Date(Number(day)),
    minute: minute === undefined ? null : Number(minute),
    resource: resource === undefined ? null : Number(resource),
  };
}

/** A slot's or a day's name, with why it is closed where `blocked` says. */
function withReason(name: string, closed: readonly ClosedRange[]): string {
  const reasons = new Set(closed.map((range) => range.label).filter(Boolean));
  return [name, ...reasons].join(', ');
}

/** The `blocked` ranges inside the drawn hours, measured in units of `unit` minutes. */
function blocksOf(
  closed: readonly ClosedRange[],
  from: number,
  to: number,
  unit: number,
): BlockView[] {
  return closed
    .filter((range) => range.blocked && range.from < to && range.to > from)
    .map((range) => {
      const start = Math.max(range.from, from);
      return {
        offset: (start - from) / unit,
        length: (Math.min(range.to, to) - start) / unit,
        label: range.label,
      };
    });
}

function sameTime(a: Date, b: Date): boolean {
  return a.getTime() === b.getTime();
}

function clampInt(value: number, min: number, max: number): number {
  const rounded = Math.round(Number.isFinite(value) ? value : min);
  return Math.min(max, Math.max(min, rounded));
}

function toDate(value: unknown): Date | null {
  if (value === null || value === undefined || value === '') return null;
  const date =
    value instanceof Date ? new Date(value.getTime()) : new Date(value as string | number);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "Monday, October 12" or "October 12 – 14" — the days an all-day event covers. */
function formatDayRange(format: Intl.DateTimeFormat, start: Date, end: Date): string {
  const last = end.getTime() > start.getTime() ? new Date(end.getTime() - 1) : start;
  return isAfterDay(last, start) ? format.formatRange(start, last) : format.format(start);
}

/** @deprecated since 21.21.0 (2026-12-14) — use `GogSchedulerComponent`. Removed in 22.0.0. */
export const SchedulerComponent = GogSchedulerComponent;
/** @deprecated since 21.21.0 (2026-12-14) — use `GogSchedulerComponent`. Removed in 22.0.0. */
export type SchedulerComponent<T = unknown> = GogSchedulerComponent<T>;
