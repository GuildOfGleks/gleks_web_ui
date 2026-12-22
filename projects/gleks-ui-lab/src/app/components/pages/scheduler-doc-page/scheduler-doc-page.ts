import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { SCHEDULER_EXAMPLES } from '../../../examples/scheduler/sources.generated';
import { SchedulerOverviewExample } from '../../../examples/scheduler/scheduler-overview/example';
import { SchedulerMonthExample } from '../../../examples/scheduler/scheduler-month/example';
import { SchedulerDayExample } from '../../../examples/scheduler/scheduler-day/example';
import { SchedulerAgendaExample } from '../../../examples/scheduler/scheduler-agenda/example';
import { SchedulerTemplateExample } from '../../../examples/scheduler/scheduler-template/example';
import { SchedulerLoadingExample } from '../../../examples/scheduler/scheduler-loading/example';
import { SchedulerEditingExample } from '../../../examples/scheduler/scheduler-editing/example';
import { SchedulerTimeZoneExample } from '../../../examples/scheduler/scheduler-time-zone/example';
import { SchedulerClosedExample } from '../../../examples/scheduler/scheduler-closed/example';
import { SchedulerResourcesExample } from '../../../examples/scheduler/scheduler-resources/example';
import { SchedulerTimelineExample } from '../../../examples/scheduler/scheduler-timeline/example';
import { SchedulerYearExample } from '../../../examples/scheduler/scheduler-year/example';

const API_INPUTS: readonly ApiRow[] = [
  {
    name: 'events',
    type: 'readonly T[]',
    default: '[]',
    description: 'Your own objects. The scheduler draws them and never changes the array.',
  },
  {
    name: 'eventStart',
    type: 'GogOptionAccessor<T, Date | string | number | null | undefined>',
    default: "'start'",
    description:
      'A property path or a function giving a Date, an ISO string or a timestamp. An event whose start cannot be read is skipped.',
  },
  {
    name: 'eventEnd',
    type: 'GogOptionAccessor<T, Date | string | number | null | undefined>',
    default: "'end'",
    description:
      'The end, exclusive. Missing, a timed event lasts one slotDuration and an all-day one its start day.',
  },
  {
    name: 'eventTitle',
    type: 'GogOptionAccessor<T, string | null | undefined>',
    default: "'title'",
    description: 'The text drawn, and the start of the event’s accessible name.',
  },
  {
    name: 'eventAllDay',
    type: 'GogOptionAccessor<T, boolean | null | undefined>',
    default: "'allDay'",
    description: 'Only true counts.',
  },
  {
    name: 'eventVariant',
    type: 'GogOptionAccessor<T, GogSeverity | null | undefined>',
    default: "'variant'",
    description: "The colour of the event's leading edge. Anything else is 'accent'.",
  },
  {
    name: '[(view)]',
    type: "'month' | 'week' | 'day' | 'agenda'",
    default: "'month'",
    description: 'The view drawn. Two-way.',
  },
  {
    name: 'views',
    type: 'readonly GogSchedulerView[]',
    default: 'the first four',
    description:
      "The toolbar's switch. One view, or none, hides it. 'timeline' and 'year' are there only when listed.",
  },
  {
    name: '[(date)]',
    type: 'Date | null',
    default: 'null',
    description: 'Any instant inside the period drawn; null is today. Two-way: stepping writes it.',
  },
  {
    name: 'agendaDays',
    type: 'number',
    default: '7',
    description: 'Days the agenda lists, from the anchor day. Stepping moves by as many.',
  },
  {
    name: 'dayStartHour',
    type: 'number',
    default: '0',
    description: 'The first hour the week and day grids draw.',
  },
  { name: 'dayEndHour', type: 'number', default: '24', description: 'The last hour, exclusive.' },
  {
    name: 'slotDuration',
    type: 'number',
    default: '30',
    description: 'Minutes in one row of the hour grid, and in a pressed slot.',
  },
  {
    name: 'scrollToHour',
    type: 'number',
    default: '8',
    description: 'Where the hour grid opens scrolled to.',
  },
  {
    name: 'monthEventLimit',
    type: 'number | undefined',
    default: '3',
    description:
      'Rows a month cell draws, "+N more" included. Also GOG_CONFIG.scheduler.monthEventLimit.',
  },
  {
    name: 'moreEventsAction',
    type: "'popover' | 'day' | undefined",
    default: "'popover'",
    description:
      'What "+N more" opens: the day’s events in a popover, or the day view. Also GOG_CONFIG.scheduler.moreEventsAction.',
  },
  {
    name: 'readonly',
    type: 'boolean | undefined',
    default: 'true',
    description:
      'Off, events can be dragged and the editing menu opens. Also GOG_CONFIG.scheduler.readonly.',
  },
  {
    name: 'loading',
    type: 'boolean',
    default: 'false',
    description: 'Events are being fetched: the grid goes inert and dim under a progress bar.',
  },
  {
    name: 'locale',
    type: 'string | undefined',
    default: "'en-US'",
    description: 'Names and formats. Falls back to GOG_CONFIG.datepicker.locale.',
  },
  {
    name: 'firstDayOfWeek',
    type: 'number | undefined',
    default: "the locale's own",
    description: '0 is Sunday. Falls back to GOG_CONFIG.datepicker.firstDayOfWeek.',
  },
  {
    name: 'timeZone',
    type: 'string | undefined',
    default: "the browser's own",
    description: 'An IANA name. Falls back to GOG_CONFIG.datepicker.timeZone.',
  },
  {
    name: 'ariaLabel',
    type: 'string',
    default: "''",
    description: 'Names the region. Unset, its title does.',
  },
  {
    name: 'resources',
    type: 'readonly R[]',
    default: '[]',
    description: 'Rooms, people, machines: columns of the day view, rows of the timeline.',
    since: '21.21.0',
  },
  {
    name: 'resourceValue',
    type: 'GogOptionAccessor<R, unknown>',
    default: "'id'",
    description: 'What eventResource is compared with, by ===.',
    since: '21.21.0',
  },
  {
    name: 'resourceLabel',
    type: 'GogOptionAccessor<R, string | null | undefined>',
    default: "'name'",
    description: "A resource's name.",
    since: '21.21.0',
  },
  {
    name: 'eventResource',
    type: 'GogOptionAccessor<T, unknown>',
    default: "'resource'",
    description: 'The resourceValue an event is booked on, or an array of them.',
    since: '21.21.0',
  },
  {
    name: 'workingHours',
    type: 'readonly GogSchedulerWorkingHours[]',
    default: '[]',
    description:
      "{ days, start: '08:00', end: '17:00' }; empty is always open, and a day in none is closed.",
    since: '21.21.0',
  },
  {
    name: 'blocked',
    type: 'readonly GogSchedulerBlocked[]',
    default: '[]',
    description: '{ start, end, label?, resource? }: closed whatever the hours.',
    since: '21.21.0',
  },
  {
    name: 'canPlace',
    type: '((place: GogSchedulerPlace<T, R>) => boolean) | null',
    default: 'null',
    description: 'false refuses a new event, a move or a new end. Called on every step of a drag.',
    since: '21.21.0',
  },
  {
    name: 'timelineDays',
    type: 'number',
    default: '1',
    description: '1 is drawn by the slot, more a column per day; stepping moves by as many.',
    since: '21.21.0',
  },
  {
    name: 'hiddenDays',
    type: 'readonly number[]',
    default: '[]',
    description: 'Weekdays left out of every view, 0 for Sunday.',
    since: '21.21.0',
  },
];

const API_OUTPUTS: readonly ApiRow[] = [
  {
    name: 'gogRangeChange',
    type: 'GogSchedulerRange — { start, end, view }',
    description: 'The period drawn changed, and once on the first render: load its events here.',
  },
  {
    name: 'gogEventClick',
    type: 'GogSchedulerEventClick<T> — { event, start, end, allDay }',
    description: 'An event was pressed.',
  },
  {
    name: 'gogSlotClick',
    type: 'GogSchedulerSlot<R> — { start, end, allDay, resource? }',
    description: 'An empty slot of the hour grid, a month cell or an all-day cell was pressed.',
  },
  {
    name: 'gogEventCreate',
    type: 'GogSchedulerSlot',
    description: 'Editable: "New event" was chosen, or empty slots or days were dragged across.',
  },
  {
    name: 'gogEventDelete',
    type: 'GogSchedulerEventClick<T>',
    description: 'Editable: "Delete" was chosen on an event.',
  },
  {
    name: 'gogEventChange',
    type: 'GogSchedulerEventChange<T> — { event, change, start, end, allDay, previousStart, previousEnd, resource?, previousResource? }',
    description: "Editable: an event was moved (change: 'move') or its end was (change: 'resize').",
  },
];

const API_SLOTS: readonly ApiRow[] = [
  {
    name: 'gogSchedulerEvent',
    type: '$implicit: T, title, start, end, allDay, time, view',
    description:
      "What is drawn inside each event's button: text and icons, not controls. time is the range as text on the scheduler's clock, empty for an all-day event. Type it with [gogSchedulerEventTypeOf].",
  },
];

@Component({
  selector: 'app-scheduler-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './scheduler-doc-page.html',
  styleUrl: './scheduler-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SchedulerDocPage {
  protected readonly apiInputs = API_INPUTS;
  protected readonly apiOutputs = API_OUTPUTS;
  protected readonly apiSlots = API_SLOTS;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'scheduler')?.tokens ?? [];

  protected readonly sources = SCHEDULER_EXAMPLES;
  protected readonly examples = {
    overview: SchedulerOverviewExample,
    month: SchedulerMonthExample,
    day: SchedulerDayExample,
    agenda: SchedulerAgendaExample,
    template: SchedulerTemplateExample,
    loading: SchedulerLoadingExample,
    editing: SchedulerEditingExample,
    timeZone: SchedulerTimeZoneExample,
    closed: SchedulerClosedExample,
    resources: SchedulerResourcesExample,
    timeline: SchedulerTimelineExample,
    year: SchedulerYearExample,
  };

  protected readonly importSnippet = [
    '```typescript',
    "import { GogSchedulerComponent } from '@guildofgleks/ui/scheduler';",
    '',
    '@Component({',
    '  // ...',
    '  imports: [GogSchedulerComponent],',
    '})',
    '```',
  ].join('\n');
}
