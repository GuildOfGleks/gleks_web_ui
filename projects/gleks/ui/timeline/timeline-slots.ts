import { Directive, TemplateRef, inject, input } from '@angular/core';

/** What `gogTimelineEvent` and `gogTimelineMarker` are handed for each event. */
export interface GogTimelineEventContext<T> {
  /** The consumer's own event object. */
  $implicit: T;
  event: T;
  /** As read through `eventTitle` and `eventDescription`; `''` when there is none. */
  title: string;
  description: string;
  /** The instant read through `eventDate`, or `null` when there is none to read. */
  date: Date | null;
  /**
   * The time the row shows, in the timeline's locale and zone: the hour alone with `groupByDay`,
   * the date and the hour without it, `''` with no date. Already drawn beside the content.
   */
  time: string;
  /** The event's place in `events`. */
  index: number;
}

/**
 * What stands beside an event's mark, in place of the title and the description. The time stays the
 * timeline's own.
 *
 * ```html
 * <gog-timeline [events]="history()">
 *   <ng-template gogTimelineEvent let-entry [gogTimelineEventTypeOf]="history()">
 *     <a [routerLink]="entry.id">{{ entry.title }}</a> by {{ entry.author }}
 *   </ng-template>
 * </gog-timeline>
 * ```
 */
@Directive({ selector: 'ng-template[gogTimelineEvent]' })
export class GogTimelineEventDirective<T = unknown> {
  readonly templateRef = inject<TemplateRef<GogTimelineEventContext<T>>>(TemplateRef);

  /** Types the template's context; never read at runtime. Bind the array given to `events`. */
  readonly gogTimelineEventTypeOf = input<readonly T[]>();

  static ngTemplateContextGuard<T>(
    _dir: GogTimelineEventDirective<T>,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- only used as a type guard
    ctx: unknown,
  ): ctx is GogTimelineEventContext<T> {
    return true;
  }
}

/**
 * What stands on the line in place of the built-in mark: a `gog-avatar`, a number.
 *
 * The built-in mark is hidden from assistive tech, and this is not: an avatar has a name worth
 * hearing. Put `aria-hidden="true"` on what is only decoration. Give it an opaque background, or
 * the line shows through it.
 */
@Directive({ selector: 'ng-template[gogTimelineMarker]' })
export class GogTimelineMarkerDirective<T = unknown> {
  readonly templateRef = inject<TemplateRef<GogTimelineEventContext<T>>>(TemplateRef);

  /** Types the template's context; never read at runtime. Bind the array given to `events`. */
  readonly gogTimelineMarkerTypeOf = input<readonly T[]>();

  static ngTemplateContextGuard<T>(
    _dir: GogTimelineMarkerDirective<T>,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- only used as a type guard
    ctx: unknown,
  ): ctx is GogTimelineEventContext<T> {
    return true;
  }
}
