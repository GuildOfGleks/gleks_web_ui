import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  booleanAttribute,
} from '@angular/core';

import { GogIconComponent } from '@guildofgleks/ui/icon';
import {
  GOG_CONFIG,
  GogDateSelectionMode,
  GogHourFormat,
  GogSize,
  resolveConfigured,
} from '@guildofgleks/ui/shared';
import {
  addDays,
  addMonths,
  addYears,
  buildMonthGrid,
  clampDate,
  copyTimeOnto,
  type GogDateRange,
  gogFromZonedTime,
  gogResolveTimeZone,
  gogToZonedTime,
  isAfterDay,
  isBeforeDay,
  isInRange,
  isSameDay,
  isSameMonth,
  isWithinBounds,
  localeFirstDayOfWeek,
  monthNames,
  startOfDay,
  weekdayNames,
  withTime,
} from '@guildofgleks/ui/shared/date';

import { decadeOf, floorTo, type GogDatePrecision } from './date-precision';

/** What `gog-calendar` and `gog-datepicker` carry, depending on `selectionMode`. */
export type GogDatepickerValue = Date | GogDateRange | null;

/** One rendered day cell. Precomputed so the template stays free of logic. */
export interface GogCalendarDay {
  date: Date;
  label: string;
  outside: boolean;
  today: boolean;
  disabled: boolean;
  selected: boolean;
  rangeStart: boolean;
  rangeEnd: boolean;
  inRange: boolean;
  highlighted?: boolean;
}

/** A month or a year to pick. `name` is what assistive tech reads where `label` is shortened. */
interface GogCalendarPick extends GogCalendarDay {
  name: string;
}

const PICKS_PER_ROW = 3;

const DEFAULT_LOCALE = 'en-US';

/**
 * Built-in defaults for every fixed string the grid renders, used when neither the matching
 * input nor `GOG_CONFIG.labels` supplies one. Kept as one object so `resolvedLabels` stays a
 * single `computed` instead of nine, and so the set is obvious at a glance.
 */
const DEFAULT_LABELS = {
  today: 'Today',
  thisMonth: 'This month',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  previousYear: 'Previous year',
  nextYear: 'Next year',
  previousYears: 'Previous years',
  nextYears: 'Next years',
  thisYear: 'This year',
  chooseMonth: 'choose month',
  chooseYear: 'choose year',
  hours: 'Hours',
  minutes: 'Minutes',
  seconds: 'Seconds',
} as const;

/**
 * The month grid behind `gog-datepicker`, usable on its own for an always-visible calendar.
 *
 * ```html
 * <gog-calendar [(value)]="date" [min]="today" />
 * <gog-calendar selectionMode="range" [(value)]="range" [numberOfMonths]="2" />
 * <gog-calendar selectionMode="multiple" [(dates)]="days" />
 * ```
 *
 * Split out from the field deliberately: `gog-datepicker` is three widgets (a date, a range
 * and a time) behind one selector, and keeping the grid separate is what stops either half
 * from becoming unreadable. It is also exactly what `inline` mode renders.
 */
@Component({
  selector: 'gog-calendar',
  imports: [GogIconComponent],
  templateUrl: './calendar.component.html',
  styleUrl: './calendar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'hostClasses()',
  },
})
export class GogCalendarComponent {
  /** Two-way bindable selection: a `Date` in `'single'` mode, a `GogDateRange` in `'range'`. */
  readonly value = model<GogDatepickerValue>(null);
  /**
   * `'multiple'` picks any number of separate days: a press adds one and a second press takes it
   * back. They are in `dates`, not in `value`, and there is no time section.
   */
  readonly selectionMode = input<GogDateSelectionMode | 'multiple'>('single');
  /** The days picked with `selectionMode="multiple"`, earliest first. */
  readonly dates = model<readonly Date[]>([]);
  /**
   * What is picked: a day, a whole month or a whole year. A month is its first day and a year its
   * first of January, both at midnight, so `value` is a `Date` whichever it is. `min` and `max`
   * count by whole months or years then, `disabledDates` is asked about that first day, and
   * `showTime` and `numberOfMonths` have no effect.
   */
  readonly precision = input<GogDatePrecision>('day');
  readonly min = input<Date | null>(null);
  readonly max = input<Date | null>(null);
  /**
   * Extra exclusions, as a predicate rather than a list: an array cannot express "weekends"
   * or "public holidays" without the consumer materialising every date in range first.
   */
  readonly disabledDates = input<((date: Date) => boolean) | null>(null);
  /**
   * Days to wash with the range colour, which changes nothing about picking them: the stay that
   * two calendars pick the ends of, or the days that are partly booked. The colour is all it is, so
   * say what it means in text as well.
   */
  readonly highlightedDates = input<((date: Date) => boolean) | null>(null);
  /**
   * BCP-47 tag driving the month and weekday names. Unset, falls back to
   * `GOG_CONFIG.datepicker.locale`, then to `'en-US'`.
   */
  readonly locale = input<string | undefined>(undefined);
  /**
   * 0 = Sunday … 6 = Saturday. Unset, falls back to `GOG_CONFIG.datepicker.firstDayOfWeek`,
   * then to the locale's own first day.
   */
  readonly firstDayOfWeek = input<number | null | undefined>(undefined);
  /**
   * IANA zone the grid, "today" and the time section read in. Unset, falls back to
   * `GOG_CONFIG.datepicker.timeZone`, then to the browser's own. Every `Date` in and out is still
   * an instant: `value`, `min`, `max`, `defaultMonth` and what `disabledDates` is asked about.
   */
  readonly timeZone = input<string | undefined>(undefined);
  /** Which month to open on when there is no selection yet. */
  readonly defaultMonth = input<Date | null>(null);
  /** How many months to show side by side. Two is what makes a range picker usable. */
  readonly numberOfMonths = input(1);
  readonly showTime = input(false, { transform: booleanAttribute });
  readonly hourFormat = input<GogHourFormat>('24');
  readonly minuteStep = input(1);
  readonly showSeconds = input(false, { transform: booleanAttribute });
  /**
   * The "Today" button, which **selects** today's date — the view follows, because the
   * selection is what the calendar opens on.
   *
   * Kept separate from `showThisMonthButton` on purpose: one button that both selected and
   * navigated read as "jump to today" to anyone who pressed it after paging away, and there is
   * no wording that makes a single control unambiguous about which of the two it does.
   */
  readonly showTodayButton = input(true, { transform: booleanAttribute });
  /**
   * The "This month" button, which only moves the *view* back to the current month and leaves
   * the selection alone. Off by default — it is for browsing far from today without committing
   * to anything, which is the rarer of the two needs.
   */
  readonly showThisMonthButton = input(false, { transform: booleanAttribute });
  readonly size = input<GogSize>('md');
  /**
   * Navigation, shortcut and time-section labels. Each falls back to the matching
   * `GOG_CONFIG.labels` field when unset, then to the built-in English default — an app
   * translating the calendar sets them once rather than on every field.
   */
  readonly todayLabel = input<string | undefined>(undefined);
  readonly thisMonthLabel = input<string | undefined>(undefined);
  readonly previousMonthLabel = input<string | undefined>(undefined);
  readonly nextMonthLabel = input<string | undefined>(undefined);
  readonly previousYearLabel = input<string | undefined>(undefined);
  readonly nextYearLabel = input<string | undefined>(undefined);
  readonly hoursLabel = input<string | undefined>(undefined);
  readonly minutesLabel = input<string | undefined>(undefined);
  readonly secondsLabel = input<string | undefined>(undefined);

  /** Emitted when a selection is *complete* — a day in single mode, both ends of a range. */
  readonly gogDateSelect = output<GogDatepickerValue>();

  private readonly elRef = inject<ElementRef<HTMLElement>>(ElementRef);
  /** Only for `afterNextRender` below, which is called from event handlers. */
  private readonly injector = inject(Injector);
  private readonly globalConfig = inject(GOG_CONFIG);

  /**
   * Every rendered string, resolved instance input → `GOG_CONFIG.labels` → built-in default.
   * `gog-datepicker` forwards its own `todayLabel`/`thisMonthLabel` as `undefined` when unset
   * precisely so this resolution happens here, once, rather than being pre-empted upstream.
   */
  protected readonly resolvedLabels = computed(() => {
    const configured = this.globalConfig.labels ?? {};
    return {
      today: this.todayText(),
      previousYears: configured.previousYears ?? DEFAULT_LABELS.previousYears,
      nextYears: configured.nextYears ?? DEFAULT_LABELS.nextYears,
      chooseMonth: configured.chooseMonth ?? DEFAULT_LABELS.chooseMonth,
      chooseYear: configured.chooseYear ?? DEFAULT_LABELS.chooseYear,
      thisMonth: resolveConfigured(
        this.thisMonthLabel(),
        configured.thisMonth,
        DEFAULT_LABELS.thisMonth,
      ),
      previousMonth: resolveConfigured(
        this.previousMonthLabel(),
        configured.previousMonth,
        DEFAULT_LABELS.previousMonth,
      ),
      nextMonth: resolveConfigured(
        this.nextMonthLabel(),
        configured.nextMonth,
        DEFAULT_LABELS.nextMonth,
      ),
      previousYear: resolveConfigured(
        this.previousYearLabel(),
        configured.previousYear,
        DEFAULT_LABELS.previousYear,
      ),
      nextYear: resolveConfigured(
        this.nextYearLabel(),
        configured.nextYear,
        DEFAULT_LABELS.nextYear,
      ),
      hours: resolveConfigured(this.hoursLabel(), configured.hours, DEFAULT_LABELS.hours),
      minutes: resolveConfigured(this.minutesLabel(), configured.minutes, DEFAULT_LABELS.minutes),
      seconds: resolveConfigured(this.secondsLabel(), configured.seconds, DEFAULT_LABELS.seconds),
    };
  });

  /** The selecting button's text: it picks this month or this year where those are what is picked. */
  private readonly todayText = computed(() => {
    const own = this.todayLabel();
    const configured = this.globalConfig.labels;
    switch (this.precision()) {
      case 'month':
        return resolveConfigured(
          own ?? this.thisMonthLabel(),
          configured?.thisMonth,
          DEFAULT_LABELS.thisMonth,
        );
      case 'year':
        return resolveConfigured(own, configured?.thisYear, DEFAULT_LABELS.thisYear);
      default:
        return resolveConfigured(own, configured?.today, DEFAULT_LABELS.today);
    }
  });

  /**
   * The zone everything below is read in, or `null` for the browser's own. Resolved before any
   * other state, since "today" — where the view opens — depends on it.
   */
  protected readonly resolvedTimeZone = computed(() =>
    gogResolveTimeZone(this.timeZone() ?? this.globalConfig.datepicker?.timeZone),
  );

  /**
   * First of the leftmost visible month, and the cell the keyboard is on — the only one carrying
   * `tabindex="0"`. Both `null` until something moves them, which reads as "today": "today" is
   * only known once the zone input has arrived, so it cannot be a field initialiser.
   */
  private readonly viewMonthState = signal<Date | null>(null);
  private readonly focusedDateState = signal<Date | null>(null);
  private readonly viewMonth = computed(() => this.viewMonthState() ?? this.today());
  protected readonly focusedDate = computed(() => this.focusedDateState() ?? this.today());
  /** The months or years opened from the title to get somewhere, over what `precision` shows. */
  private readonly browsing = signal<'month' | 'year' | null>(null);
  /** Which of several months side by side the title pressed belongs to. */
  private browsedOffset = 0;
  protected readonly view = computed<GogDatePrecision>(() => {
    const browsing = this.browsing();
    return this.precision() === 'year' || !browsing ? this.precision() : browsing;
  });
  /** Whether what is on screen is what gets picked, rather than a way to it. */
  private readonly picking = computed(() => this.view() === this.precision());
  protected readonly timeVisible = computed(
    () => this.showTime() && this.precision() === 'day' && this.selectionMode() !== 'multiple',
  );

  /** Drives the range preview while the second end is still being chosen. */
  protected readonly hoverDate = signal<Date | null>(null);
  /** Several days have no one anchor, so the view follows them only until it has opened on them. */
  private openedOnDates = false;
  /** Whether a focus move should also pull the DOM focus over — only after a keypress. */
  private pendingFocus = false;

  /**
   * Instance input → `GOG_CONFIG.datepicker` → the built-in default.
   *
   * `gog-calendar` resolves these itself rather than relying on `gog-datepicker` to pass them
   * down: it is exported and usable standalone, and `GOG_CONFIG.datepicker` has always been
   * documented as applying to both. When it *is* rendered by `gog-datepicker`, that component
   * passes its own already-resolved values, which win here — and resolve to the same thing,
   * since both read the same config.
   */
  protected readonly resolvedLocale = computed(() =>
    resolveConfigured(this.locale(), this.globalConfig.datepicker?.locale, DEFAULT_LOCALE),
  );
  protected readonly resolvedFirstDayOfWeek = computed(
    () =>
      this.firstDayOfWeek() ??
      this.globalConfig.datepicker?.firstDayOfWeek ??
      localeFirstDayOfWeek(this.resolvedLocale()),
  );
  /**
   * The column headers: `label` is what is drawn, `name` the whole day, which is what assistive
   * tech reads for the column.
   *
   * At `xsm` and `sm` the drawn label is the locale's `narrow` form ("S M T"): a column there is
   * 24 or 28px, and a three-letter name in capitals measured up to 29px at `--gog-text-xs`, so
   * neighbouring names ran together and the widest pushed its column past the day under it.
   * The narrow form repeats letters (two S, two T), which is why the name is never taken from it.
   */
  protected readonly weekdays = computed(() => {
    const locale = this.resolvedLocale();
    const first = this.resolvedFirstDayOfWeek();
    const compact = this.size() === 'xsm' || this.size() === 'sm';
    const labels = weekdayNames(locale, first, compact ? 'narrow' : 'short');
    const names = weekdayNames(locale, first, 'long');
    return labels.map((label, i) => ({ label, name: names[i] }));
  });
  private readonly months = computed(() => monthNames(this.resolvedLocale()));
  private readonly shortMonths = computed(() => monthNames(this.resolvedLocale(), 'short'));

  /**
   * `value` as the zone's clock reads it. Everything inside the calendar works on these "wall"
   * dates, whose local fields spell the zone's time; `commit` turns them back into instants.
   */
  private readonly wallValue = computed<GogDatepickerValue>(() =>
    this.mapValue(this.value(), 'in'),
  );
  private readonly wallMin = computed(() => this.toWall(this.min()));
  private readonly wallMax = computed(() => this.toWall(this.max()));

  private readonly range = computed<GogDateRange>(() => {
    const current = this.wallValue();
    if (this.selectionMode() !== 'range' || current === null || current instanceof Date) {
      return { start: null, end: null };
    }
    return current;
  });
  private readonly wallDates = computed(() => this.dates().map((date) => this.toWall(date)));
  private readonly singleDate = computed<Date | null>(() => {
    const current = this.selectionMode() === 'single' ? this.wallValue() : null;
    return current instanceof Date ? current : null;
  });

  /** Start/end as currently *displayed*, including the end the pointer is hovering over. */
  private readonly previewRange = computed<GogDateRange>(() => {
    const { start, end } = this.range();
    if (start && !end && this.hoverDate()) {
      return { start, end: this.hoverDate() };
    }
    return { start, end };
  });

  /** One entry per visible month; each is a 6×7 grid. */
  protected readonly monthViews = computed(() => {
    const count = Math.max(1, this.numberOfMonths());
    return Array.from({ length: count }, (_, offset) => {
      const month = addMonths(this.viewMonth(), offset);
      return {
        label: `${this.months()[month.getMonth()]} ${month.getFullYear()}`,
        weeks: this.buildWeeks(month),
      };
    });
  });

  /** The months of the viewed year, or its decade with a year either side. */
  protected readonly pickView = computed(() => {
    const at = this.viewMonth();
    const year = at.getFullYear();
    if (this.view() === 'month') {
      const picks = this.months().map((name, month) =>
        this.buildPick(new Date(year, month, 1), this.shortMonths()[month], `${name} ${year}`),
      );
      return { label: String(year), rows: inRows(picks) };
    }
    const decade = decadeOf(at);
    const picks = Array.from({ length: 12 }, (_, index) => {
      const label = String(decade - 1 + index);
      return this.buildPick(new Date(decade - 1 + index, 0, 1), label, label);
    });
    return { label: `${decade} – ${decade + 9}`, rows: inRows(picks) };
  });

  protected readonly hostClasses = computed(() =>
    [
      'gog-calendar',
      `gog-calendar--${this.size()}`,
      this.selectionMode() === 'range' ? 'gog-calendar--range' : null,
      this.numberOfMonths() > 1 ? 'gog-calendar--multi' : null,
    ]
      .filter((className): className is string => className !== null)
      .join(' '),
  );

  /**
   * Whether today can actually be picked — `min`, `max` or `disabledDates` may rule it out, and
   * a "Today" button that silently does nothing is worse than one that is visibly unavailable.
   * The signal reads inside `isDayDisabled` are what make this follow those inputs.
   */
  protected readonly isTodaySelectable = computed(
    () => !this.isDayDisabled(floorTo(this.today(), this.precision())),
  );

  // ── Time section ──────────────────────────────────────────────────────────────
  protected readonly timeSource = computed<Date | null>(() =>
    this.selectionMode() === 'range' ? this.range().start : this.singleDate(),
  );
  protected readonly hours = computed(() => {
    const date = this.timeSource();
    const raw = date ? date.getHours() : 0;
    if (this.hourFormat() === '24') return raw;
    return raw % 12 === 0 ? 12 : raw % 12;
  });
  /** 9 as "09", the way a clock is read. */
  protected twoDigits(value: number): string {
    return String(value).padStart(2, '0');
  }

  protected readonly minutes = computed(() => this.timeSource()?.getMinutes() ?? 0);
  protected readonly seconds = computed(() => this.timeSource()?.getSeconds() ?? 0);
  protected readonly isPm = computed(() => (this.timeSource()?.getHours() ?? 0) >= 12);
  protected readonly maxHour = computed(() => (this.hourFormat() === '24' ? 23 : 12));
  protected readonly minHour = computed(() => (this.hourFormat() === '24' ? 0 : 1));

  constructor() {
    // Open on the selection when there is one, otherwise on `defaultMonth`.
    //
    // `viewMonth` is read **untracked**, and that is the whole point: tracking it would make
    // this effect re-run on every page, see that the month no longer matches the anchor, and
    // snap straight back — the next/previous buttons and PageUp/PageDown would all appear to
    // do nothing. It must react to the anchor changing, never to the view changing.
    effect(() => {
      if (this.selectionMode() === 'multiple' && this.dates().length > 0) {
        if (this.openedOnDates) return;
        this.openedOnDates = true;
      }
      const anchor = this.selectionAnchor() ?? this.toWall(this.defaultMonth());
      if (!anchor) return;

      untracked(() => {
        const day = startOfDay(anchor);
        this.focusedDateState.set(day);
        if (!isSameMonth(day, this.viewMonth())) {
          this.viewMonthState.set(day);
        }
      });
    });
  }

  /** Steps the view by whole months or years. */
  protected shiftView(months: number): void {
    this.viewMonthState.set(addMonths(this.viewMonth(), months));
    // The one cell Tab reaches pages along; left behind, the grid on screen could not be reached.
    this.focusedDateState.set(addMonths(this.focusedDate(), months));
  }

  protected shiftViewYears(years: number): void {
    this.shiftView(years * 12);
  }

  /** Opens the months or the years to jump to, from the title of the month at `offset`. */
  protected browse(view: 'month' | 'year', offset = 0): void {
    if (view === 'month') this.browsedOffset = offset;
    this.hoverDate.set(null);
    this.browsing.set(view);
    this.goTo(clampDate(addMonths(this.viewMonth(), offset), this.wallMin(), this.wallMax()));
  }

  /** A month or a year pressed: the pick itself, or one step back towards it. */
  private onPickClick(pick: Date): void {
    if (this.picking()) {
      this.select(pick);
      return;
    }
    const ofYears = this.view() === 'year';
    // A year keeps the month that was on screen.
    const month = ofYears ? this.viewMonth().getMonth() : pick.getMonth();
    const at = new Date(pick.getFullYear(), month, 1);
    this.browsing.set(ofYears && this.precision() === 'day' ? 'month' : null);
    this.goTo(clampDate(at, this.wallMin(), this.wallMax()));
    if (this.view() === 'day') {
      this.viewMonthState.set(addMonths(this.viewMonth(), -this.browsedOffset));
    }
  }

  /** Shows `date` and puts the keyboard on it. */
  private goTo(date: Date): void {
    const day = startOfDay(date);
    this.viewMonthState.set(day);
    this.focusedDateState.set(day);
    this.pendingFocus = true;
    this.applyPendingFocus();
  }

  protected onCellClick(event: Event): void {
    const cell = this.cellOf(event);
    if (!cell || cell.disabled) return;
    if (this.view() === 'day') this.select(cell.date);
    else this.onPickClick(cell.date);
  }

  protected onCellHover(event: Event): void {
    if (this.selectionMode() !== 'range' || !this.picking()) return;
    const cell = this.cellOf(event);
    if (!cell) return;
    const next = cell.disabled ? null : cell.date;
    if (next?.getTime() !== this.hoverDate()?.getTime()) this.hoverDate.set(next);
  }

  /** The day, month or year under a delegated event; null between the cells. */
  private cellOf(event: Event): { date: Date; disabled: boolean } | null {
    const button = (event.target as Element).closest<HTMLButtonElement>('.gog-calendar__day');
    if (!button) return null;
    return { date: new Date(Number(button.dataset['date'])), disabled: button.disabled };
  }

  protected onGridLeave(): void {
    this.hoverDate.set(null);
  }

  /**
   * Selects today. The view needs no separate nudge: the selection is the anchor the calendar
   * opens on, so moving it there moves the month too.
   */
  protected selectToday(): void {
    const today = floorTo(this.today(), this.precision());
    if (this.isDayDisabled(today)) return;

    this.browsing.set(null);
    // The button adds today to several days; it never takes it back.
    if (!this.isPicked(today)) this.select(today);
    this.focusedDateState.set(today);
    this.viewMonthState.set(today);
  }

  /** Moves the view back to the current month, leaving the selection untouched. */
  protected goToThisMonth(): void {
    this.browsing.set(null);
    this.goTo(this.today());
  }

  /**
   * The ARIA grid pattern's keyboard contract: arrows by day, PageUp/PageDown by month,
   * Shift + those by year, Home/End to the ends of the week. Movement is clamped into
   * `[min, max]` so the caret cannot wander into a region nothing can be picked from.
   */
  protected onGridKeydown(event: KeyboardEvent): void {
    const current = this.focusedDate();
    // Assigned by every branch that does not return, so no initializer is needed.
    let next: Date;

    switch (event.key) {
      case 'ArrowLeft':
        next = addDays(current, -1);
        break;
      case 'ArrowRight':
        next = addDays(current, 1);
        break;
      case 'ArrowUp':
        next = addDays(current, -7);
        break;
      case 'ArrowDown':
        next = addDays(current, 7);
        break;
      case 'Home':
        next = addDays(current, -weekdayOffset(current, this.resolvedFirstDayOfWeek()));
        break;
      case 'End':
        next = addDays(current, 6 - weekdayOffset(current, this.resolvedFirstDayOfWeek()));
        break;
      case 'PageUp':
        next = event.shiftKey ? addYears(current, -1) : addMonths(current, -1);
        break;
      case 'PageDown':
        next = event.shiftKey ? addYears(current, 1) : addMonths(current, 1);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (!this.isDayDisabled(current)) this.select(current);
        return;
      default:
        return;
    }

    event.preventDefault();
    const clamped = clampDate(next, this.wallMin(), this.wallMax());
    this.focusedDateState.set(clamped);
    if (!isSameMonth(clamped, this.viewMonth())) {
      this.viewMonthState.set(startOfDay(clamped));
    }
    this.pendingFocus = true;
    this.applyPendingFocus();
  }

  /** The same contract over months and years: across, up and down, and a page either way. */
  protected onPicksKeydown(event: KeyboardEvent): void {
    const current = this.focusedDate();
    const ofMonths = this.view() === 'month';
    const column = ofMonths
      ? current.getMonth() % PICKS_PER_ROW
      : (current.getFullYear() - decadeOf(current) + 1) % PICKS_PER_ROW;
    let step: number;

    switch (event.key) {
      case 'ArrowLeft':
        step = -1;
        break;
      case 'ArrowRight':
        step = 1;
        break;
      case 'ArrowUp':
        step = -PICKS_PER_ROW;
        break;
      case 'ArrowDown':
        step = PICKS_PER_ROW;
        break;
      case 'Home':
        step = -column;
        break;
      case 'End':
        step = PICKS_PER_ROW - 1 - column;
        break;
      case 'PageUp':
        step = ofMonths ? -12 : -10;
        break;
      case 'PageDown':
        step = ofMonths ? 12 : 10;
        break;
      case 'Enter':
      case ' ': {
        event.preventDefault();
        const pick = this.pickView()
          .rows.flat()
          .find(({ date }) => this.isFocusedPick(date));
        if (pick && !pick.disabled) this.onPickClick(pick.date);
        return;
      }
      default:
        return;
    }

    event.preventDefault();
    const next = ofMonths ? addMonths(current, step) : addYears(current, step);
    this.goTo(clampDate(next, this.wallMin(), this.wallMax()));
  }

  // ── Time controls ─────────────────────────────────────────────────────────────

  protected onHourInput(event: Event): void {
    const raw = Number((event.target as HTMLInputElement).value);
    if (!Number.isFinite(raw)) return;

    const hours24 =
      this.hourFormat() === '24' ? raw : ((raw % 12) + (this.isPm() ? 12 : 0) + 24) % 24;
    this.applyTime(hours24, this.minutes(), this.seconds());
  }

  protected onMinuteInput(event: Event): void {
    const raw = Number((event.target as HTMLInputElement).value);
    if (!Number.isFinite(raw)) return;
    this.applyTime(this.timeSource()?.getHours() ?? 0, raw, this.seconds());
  }

  protected onSecondInput(event: Event): void {
    const raw = Number((event.target as HTMLInputElement).value);
    if (!Number.isFinite(raw)) return;
    this.applyTime(this.timeSource()?.getHours() ?? 0, this.minutes(), raw);
  }

  protected toggleMeridiem(): void {
    const hours = this.timeSource()?.getHours() ?? 0;
    this.applyTime((hours + 12) % 24, this.minutes(), this.seconds());
  }

  // ── Internals ─────────────────────────────────────────────────────────────────

  /** Midnight of the current day, as the zone's clock reads it. */
  private today(): Date {
    return startOfDay(this.toWall(new Date()));
  }

  private toWall<T extends Date | null>(date: T): T {
    const zone = this.resolvedTimeZone();
    return (date && zone ? gogToZonedTime(date, zone) : date) as T;
  }

  private fromWall<T extends Date | null>(date: T): T {
    const zone = this.resolvedTimeZone();
    return (date && zone ? gogFromZonedTime(date, zone) : date) as T;
  }

  private mapValue(value: GogDatepickerValue, direction: 'in' | 'out'): GogDatepickerValue {
    // No zone is the browser's own, and then the value passes through as the same object.
    if (this.resolvedTimeZone() === null) return value;
    const map = (date: Date | null) =>
      direction === 'in' ? this.toWall(date) : this.fromWall(date);
    if (value === null || value instanceof Date) return map(value);
    return { start: map(value.start), end: map(value.end) };
  }

  private selectionAnchor(): Date | null {
    if (this.selectionMode() === 'multiple') return this.wallDates()[0] ?? null;
    return this.selectionMode() === 'range' ? this.range().start : this.singleDate();
  }

  /** Whether `date` is one of the several days picked. */
  private isPicked(date: Date): boolean {
    return this.selectionMode() === 'multiple' && this.pickIndex(date) !== -1;
  }

  private pickIndex(date: Date): number {
    const precision = this.precision();
    return this.wallDates().findIndex((other) => isSameDay(date, floorTo(other, precision)));
  }

  private isDayDisabled(date: Date): boolean {
    if (!isWithinBounds(date, this.wallMin(), this.wallMax())) return true;
    return this.disabledDates()?.(this.fromWall(date)) ?? false;
  }

  private buildWeeks(month: Date): GogCalendarDay[][] {
    const today = this.today();
    const { start, end } = this.previewRange();
    const selected = this.singleDate();
    const isRange = this.selectionMode() === 'range';

    return buildMonthGrid(month.getFullYear(), month.getMonth(), this.resolvedFirstDayOfWeek()).map(
      (week) =>
        week.map((date) => ({
          date,
          label: String(date.getDate()),
          outside: !isSameMonth(date, month),
          today: isSameDay(date, today),
          disabled: this.isDayDisabled(date),
          selected: isRange
            ? isSameDay(date, start) || isSameDay(date, end)
            : isSameDay(date, selected) || this.isPicked(date),
          rangeStart: isRange && isSameDay(date, orderedStart(start, end)),
          rangeEnd: isRange && isSameDay(date, orderedEnd(start, end)),
          inRange: isRange && isInRange(date, start, end),
          highlighted: this.highlightedDates()?.(this.fromWall(date)) ?? false,
        })),
    );
  }

  private buildPick(date: Date, label: string, name: string): GogCalendarPick {
    const unit = this.view();
    const floor = (other: Date | null) => other && floorTo(other, unit);
    const min = floor(this.wallMin());
    const base = {
      date,
      label,
      name,
      outside: unit === 'year' && decadeOf(date) !== decadeOf(this.viewMonth()),
      today: isSameDay(date, floor(this.today())),
    };
    const isRange = this.selectionMode() === 'range';
    const { start, end } = this.previewRange();
    const from = floor(orderedStart(start, end));
    const to = floor(orderedEnd(start, end));

    return {
      ...base,
      // On the way to a day only the bounds count: a month may hold days that can be picked.
      disabled:
        !isWithinBounds(date, min, this.wallMax()) ||
        (this.picking() && (this.disabledDates()?.(this.fromWall(date)) ?? false)),
      selected: isRange
        ? isSameDay(date, from) || isSameDay(date, to)
        : isSameDay(date, floor(this.singleDate())) || (this.picking() && this.isPicked(date)),
      rangeStart: isRange && isSameDay(date, from),
      rangeEnd: isRange && isSameDay(date, to),
      inRange: isRange && isInRange(date, from, to),
    };
  }

  private select(date: Date): void {
    if (this.selectionMode() === 'multiple') {
      const index = this.pickIndex(date);
      const next =
        index === -1
          ? [...this.dates(), this.fromWall(date)]
          : this.dates().filter((_, other) => other !== index);
      this.dates.set(next.sort((a, b) => a.getTime() - b.getTime()));
      return;
    }
    if (this.selectionMode() === 'single') {
      const time = this.precision() === 'day' ? this.singleDate() : null;
      // Picking a different day must not reset a time the user already set.
      const next = time ? copyTimeOnto(date, time) : date;
      this.commit(next);
      return;
    }

    const { start: picked, end } = this.range();
    const start = picked && this.precision() !== 'day' ? floorTo(picked, this.precision()) : picked;
    // A fresh pair whenever there is no open range: either nothing is picked yet, or the
    // previous range is complete and this click starts a new one.
    if (!start || end) {
      this.commit({ start: date, end: null }, false);
      return;
    }

    // Second click before the first: treat it as the new start rather than an invalid range.
    const ordered = isBeforeDay(date, start) ? { start: date, end: start } : { start, end: date };
    this.hoverDate.set(null);
    this.commit(ordered);
  }

  private commit(next: GogDatepickerValue, complete = true): void {
    const instant = this.mapValue(next, 'out');
    this.value.set(instant);
    if (complete) {
      this.gogDateSelect.emit(instant);
    }
  }

  private applyTime(hours: number, minutes: number, seconds: number): void {
    const base = this.timeSource() ?? this.today();
    const updated = withTime(
      base,
      clampNumber(hours, 0, 23),
      clampNumber(minutes, 0, 59),
      clampNumber(seconds, 0, 59),
    );

    if (this.selectionMode() === 'single') {
      this.commit(updated);
      return;
    }

    const { start, end } = this.range();
    this.commit({ start: start ? updated : null, end }, false);
  }

  /**
   * Moves the DOM focus onto the newly focused cell, but only after a key or button press —
   * never in response to the selection changing, which would steal focus from whatever the
   * consumer is doing elsewhere on the page.
   *
   * `afterNextRender`, not a microtask: the cell to focus is found by the roving `tabindex`,
   * and that attribute is only correct once the signal change has been rendered. A microtask
   * runs before that, so it re-focused the row the arrow had just left — the highlight moved
   * and the focus ring did not, and Enter then committed a day the ring was not on.
   */
  private applyPendingFocus(): void {
    if (!this.pendingFocus) return;
    this.pendingFocus = false;

    afterNextRender(
      () => {
        this.elRef.nativeElement
          .querySelector<HTMLElement>('.gog-calendar__day[tabindex="0"]')
          ?.focus();
      },
      { injector: this.injector },
    );
  }

  protected isFocusedDay(date: Date): boolean {
    return isSameDay(date, this.focusedDate());
  }

  protected isFocusedPick(date: Date): boolean {
    return isSameDay(date, floorTo(this.focusedDate(), this.view()));
  }
}

function inRows<T>(items: readonly T[]): T[][] {
  return Array.from({ length: items.length / PICKS_PER_ROW }, (_, row) =>
    items.slice(row * PICKS_PER_ROW, (row + 1) * PICKS_PER_ROW),
  );
}

/** How far into the week `date` sits, given which weekday the week starts on. */
function weekdayOffset(date: Date, firstDayOfWeek: number): number {
  return (date.getDay() - firstDayOfWeek + 7) % 7;
}

function orderedStart(start: Date | null, end: Date | null): Date | null {
  if (!start || !end) return start;
  return isAfterDay(start, end) ? end : start;
}

function orderedEnd(start: Date | null, end: Date | null): Date | null {
  if (!start || !end) return end;
  return isAfterDay(start, end) ? start : end;
}

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

/** @deprecated since 21.21.0 (2026-12-14) — use `GogCalendarComponent`. Removed in 22.0.0. */
export const CalendarComponent = GogCalendarComponent;
/** @deprecated since 21.21.0 (2026-12-14) — use `GogCalendarComponent`. Removed in 22.0.0. */
export type CalendarComponent = GogCalendarComponent;
