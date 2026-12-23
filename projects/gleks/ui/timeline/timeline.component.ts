import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
} from '@angular/core';

import { GogIconComponent } from '@guildofgleks/ui/icon';
import {
  GOG_CONFIG,
  GogIconName,
  GogOptionAccessor,
  GogSeverity,
  GogSize,
  nextGogControlId,
  readOption,
  resolveConfigured,
} from '@guildofgleks/ui/shared';
import { gogResolveTimeZone } from '@guildofgleks/ui/shared/date';
import { GogSkeletonComponent } from '@guildofgleks/ui/skeleton';

import {
  GogTimelineEventContext,
  GogTimelineEventDirective,
  GogTimelineMarkerDirective,
} from './timeline-slots';

/** Where `gog-timeline` puts an event's time: over its title, or in a column before the line. */
export type GogTimelineTimePosition = 'above' | 'beside';

const DEFAULT_LOCALE = 'en-US';
const SEVERITIES: readonly GogSeverity[] = ['accent', 'success', 'danger', 'warning', 'info'];
/** Placeholder rows while there are no events yet to take the count from. */
const DEFAULT_PLACEHOLDERS = 3;
/** Cycled by index, never random: random widths break hydration. */
const PLACEHOLDER_WIDTHS = ['45%', '62%', '38%', '54%'] as const;

interface TimelineRow<T> {
  readonly context: GogTimelineEventContext<T>;
  /** For `<time datetime>`. */
  readonly iso: string | null;
  /** What `<time>` shows: one line, or the date and the hour in a column too narrow for both. */
  readonly lines: readonly string[];
  readonly icon: GogIconName | null;
  readonly variant: GogSeverity;
}

interface TimelineDay<T> {
  readonly title: string;
  readonly titleId: string;
  readonly rows: TimelineRow<T>[];
}

function toDate(value: unknown): Date | null {
  if (value === null || value === undefined || value === '') return null;
  const date = new Date(value as Date | string | number);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * What happened, in order: an order's history, an audit log. `docs/timeline.md` has the argument.
 *
 * **It draws the events in the order given, and never sorts them.** Newest first or oldest first is
 * how the data arrived. With `groupByDay` a heading starts where the day changes, so an unsorted
 * array shows a day twice rather than being rearranged.
 *
 * **The time is on the app's clock**: `locale` and `timeZone` fall back to `GOG_CONFIG.datepicker`,
 * the ones `gog-datepicker` and `gog-scheduler` use, and which day an event belongs to is read there
 * too.
 *
 * **The mark is decoration.** Its colour and icon are hidden from assistive tech, so the title has
 * to say what happened: "Payment failed", not "Payment" beside a red dot.
 */
@Component({
  selector: 'gog-timeline',
  imports: [GogIconComponent, GogSkeletonComponent, NgTemplateOutlet],
  templateUrl: './timeline.component.html',
  styleUrl: './timeline.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'hostClasses()',
    '[attr.aria-busy]': 'loading() ? "true" : null',
    // Several lists, one per day: the name goes around them all.
    '[attr.role]': 'groupByDay() && ariaLabel() ? "group" : null',
    '[attr.aria-label]': 'groupByDay() && ariaLabel() ? ariaLabel() : null',
  },
})
export class GogTimelineComponent<T = unknown> {
  /** Drawn in the order given. */
  readonly events = input<readonly T[]>([]);
  /** When it happened: a `Date`, an ISO string or a timestamp. Unreadable, the event has no time. */
  readonly eventDate =
    input<GogOptionAccessor<T, Date | string | number | null | undefined>>('date');
  readonly eventTitle = input<GogOptionAccessor<T, string | null | undefined>>('title');
  readonly eventDescription = input<GogOptionAccessor<T, string | null | undefined>>('description');
  /** The mark's colour. Anything that is not a `GogSeverity` is `'accent'`. */
  readonly eventVariant = input<GogOptionAccessor<T, GogSeverity | null | undefined>>('variant');
  /** Drawn in the mark; without one the mark is a dot. */
  readonly eventIcon = input<GogOptionAccessor<T, GogIconName | null | undefined>>('icon');
  /** The date once, over the events of that day, and only the hour beside each. */
  readonly groupByDay = input(false, { transform: booleanAttribute });
  /** `'beside'` needs the width for a column of its own. */
  readonly timePosition = input<GogTimelineTimePosition>('above');
  /** Placeholder rows in place of the events, as many as there are, or three. */
  readonly loading = input(false, { transform: booleanAttribute });
  readonly size = input<GogSize>('md');
  /** Unset, falls back to `GOG_CONFIG.datepicker.locale`, then to `'en-US'`. */
  readonly locale = input<string | undefined>(undefined);
  /** IANA zone of the times and days. Unset, `GOG_CONFIG.datepicker.timeZone`, then the browser's. */
  readonly timeZone = input<string | undefined>(undefined);
  /** Names the list. */
  readonly ariaLabel = input('');

  protected readonly eventSlot =
    contentChild<GogTimelineEventDirective<T>>(GogTimelineEventDirective);
  protected readonly markerSlot = contentChild<GogTimelineMarkerDirective<T>>(
    GogTimelineMarkerDirective,
  );

  private readonly globalConfig = inject(GOG_CONFIG);
  private readonly id = nextGogControlId('gog-timeline');

  private readonly formats = computed(() => {
    const configured = this.globalConfig.datepicker;
    const locale = resolveConfigured(this.locale(), configured?.locale, DEFAULT_LOCALE);
    const timeZone =
      gogResolveTimeZone(resolveConfigured(this.timeZone(), configured?.timeZone, '')) ?? undefined;
    return {
      full: new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone }),
      date: new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone }),
      hour: new Intl.DateTimeFormat(locale, { timeStyle: 'short', timeZone }),
      day: new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone }),
    };
  });

  protected readonly rows = computed<TimelineRow<T>[]>(() => {
    const formats = this.formats();
    const format = this.groupByDay() ? formats.hour : formats.full;
    const twoLines = !this.groupByDay() && this.timePosition() === 'beside';
    return this.events().map((event, index) => {
      const date = toDate(readOption(event, this.eventDate()));
      const variant = readOption(event, this.eventVariant());
      const time = date ? format.format(date) : '';
      return {
        context: {
          $implicit: event,
          event,
          title: readOption(event, this.eventTitle()) ?? '',
          description: readOption(event, this.eventDescription()) ?? '',
          date,
          time,
          index,
        },
        iso: date ? date.toISOString() : null,
        lines: date && twoLines ? [formats.date.format(date), formats.hour.format(date)] : [time],
        icon: readOption(event, this.eventIcon()) || null,
        variant: variant && SEVERITIES.includes(variant) ? variant : 'accent',
      };
    });
  });

  /** The rows cut where the day changes. An event with no date stays with the ones before it. */
  protected readonly days = computed<TimelineDay<T>[]>(() => {
    const { day } = this.formats();
    const days: TimelineDay<T>[] = [];
    for (const row of this.rows()) {
      const { date } = row.context;
      const last = days.at(-1);
      const title = date ? day.format(date) : (last?.title ?? '');
      if (last && last.title === title) last.rows.push(row);
      else days.push({ title, titleId: `${this.id}-day-${days.length}`, rows: [row] });
    }
    return days;
  });

  protected readonly placeholders = computed(() =>
    Array.from(
      { length: this.events().length || DEFAULT_PLACEHOLDERS },
      (_, index) => PLACEHOLDER_WIDTHS[index % PLACEHOLDER_WIDTHS.length],
    ),
  );

  protected readonly hostClasses = computed(() => {
    const classes = ['gog-timeline', `gog-timeline--${this.size()}`];
    if (this.timePosition() === 'beside') classes.push('gog-timeline--time-beside');
    return classes.join(' ');
  });
}
