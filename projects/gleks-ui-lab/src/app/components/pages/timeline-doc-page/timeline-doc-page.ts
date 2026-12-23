import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { TIMELINE_EXAMPLES } from '../../../examples/timeline/sources.generated';
import { TimelineOverviewExample } from '../../../examples/timeline/timeline-overview/example';
import { TimelineGroupByDayExample } from '../../../examples/timeline/timeline-group-by-day/example';
import { TimelineBesideExample } from '../../../examples/timeline/timeline-beside/example';
import { TimelineAccessorsExample } from '../../../examples/timeline/timeline-accessors/example';
import { TimelineSlotsExample } from '../../../examples/timeline/timeline-slots/example';
import { TimelineVariantsExample } from '../../../examples/timeline/timeline-variants/example';
import { TimelineSizesExample } from '../../../examples/timeline/timeline-sizes/example';
import { TimelineLoadingExample } from '../../../examples/timeline/timeline-loading/example';
import { TimelineTimeZoneExample } from '../../../examples/timeline/timeline-time-zone/example';

const TIMELINE_INPUTS: readonly ApiRow[] = [
  {
    name: 'events',
    type: 'readonly T[]',
    default: '[]',
    description: 'Drawn in the order given, never sorted.',
  },
  {
    name: 'eventDate',
    type: 'GogOptionAccessor<T, Date | string | number | null | undefined>',
    default: "'date'",
    description:
      'When it happened: a Date, an ISO string or a timestamp. With none, or one that cannot be read, the event has no time.',
  },
  {
    name: 'eventTitle',
    type: 'GogOptionAccessor<T, string | null | undefined>',
    default: "'title'",
    description: 'What happened, in words.',
  },
  {
    name: 'eventDescription',
    type: 'GogOptionAccessor<T, string | null | undefined>',
    default: "'description'",
    description: 'A line or more under the title.',
  },
  {
    name: 'eventVariant',
    type: 'GogOptionAccessor<T, GogSeverity | null | undefined>',
    default: "'variant'",
    description: "The mark’s colour. Anything that is not a severity is 'accent'.",
  },
  {
    name: 'eventIcon',
    type: 'GogOptionAccessor<T, GogIconName | null | undefined>',
    default: "'icon'",
    description: 'Drawn in the mark; without one the mark is a dot.',
  },
  {
    name: 'groupByDay',
    type: 'boolean',
    default: 'false',
    description: 'A heading for each day, and only the hour beside each event.',
  },
  {
    name: 'timePosition',
    type: "'above' | 'beside'",
    default: "'above'",
    description: "'beside' gives the time a column of its own before the line.",
  },
  {
    name: 'loading',
    type: 'boolean',
    default: 'false',
    description: 'Placeholder rows, as many as there are events, or three.',
  },
  {
    name: 'size',
    type: 'GogSize',
    default: "'md'",
    description: '',
  },
  {
    name: 'locale',
    type: 'string | undefined',
    default: "'en-US'",
    description: 'Unset, GOG_CONFIG.datepicker.locale.',
  },
  {
    name: 'timeZone',
    type: 'string | undefined',
    default: 'the browser’s own',
    description: 'An IANA zone for the times and the days. Unset, GOG_CONFIG.datepicker.timeZone.',
  },
  {
    name: 'ariaLabel',
    type: 'string',
    default: "''",
    description: 'Names the list.',
  },
];

const TIMELINE_SLOTS: readonly ApiRow[] = [
  {
    name: 'gogTimelineEvent',
    type: 'GogTimelineEventContext<T>',
    description: 'Replaces the title and the description. The time stays the timeline’s own.',
  },
  {
    name: 'gogTimelineMarker',
    type: 'GogTimelineEventContext<T>',
    description: 'Replaces the mark on the line.',
  },
];

@Component({
  selector: 'app-timeline-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './timeline-doc-page.html',
  styleUrl: './timeline-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimelineDocPage {
  protected readonly timelineInputs = TIMELINE_INPUTS;
  protected readonly timelineSlots = TIMELINE_SLOTS;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'timeline')?.tokens ?? [];

  protected readonly sources = TIMELINE_EXAMPLES;
  protected readonly examples = {
    overview: TimelineOverviewExample,
    groupByDay: TimelineGroupByDayExample,
    beside: TimelineBesideExample,
    accessors: TimelineAccessorsExample,
    slots: TimelineSlotsExample,
    variants: TimelineVariantsExample,
    sizes: TimelineSizesExample,
    loading: TimelineLoadingExample,
    timeZone: TimelineTimeZoneExample,
  };

  protected readonly importSnippet = [
    '```typescript',
    "import { GogTimelineComponent } from '@guildofgleks/ui';",
    '',
    '@Component({',
    '  // ...',
    '  imports: [GogTimelineComponent],',
    '})',
    '```',
  ].join('\n');
}
