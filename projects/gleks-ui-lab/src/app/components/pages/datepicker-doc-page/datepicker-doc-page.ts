import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { DATEPICKER_EXAMPLES } from '../../../examples/datepicker/sources.generated';
import { DatepickerAppendToBodyExample } from '../../../examples/datepicker/datepicker-append-to-body/example';
import { DatepickerAriaLabelExample } from '../../../examples/datepicker/datepicker-aria-label/example';
import { DatepickerBoundsExample } from '../../../examples/datepicker/datepicker-bounds/example';
import { DatepickerClearableExample } from '../../../examples/datepicker/datepicker-clearable/example';
import { DatepickerConfigExample } from '../../../examples/datepicker/datepicker-config/example';
import { DatepickerFloatLabelExample } from '../../../examples/datepicker/datepicker-float-label/example';
import { DatepickerFormsExample } from '../../../examples/datepicker/datepicker-forms/example';
import { DatepickerInlineExample } from '../../../examples/datepicker/datepicker-inline/example';
import { DatepickerLabelsExample } from '../../../examples/datepicker/datepicker-labels/example';
import { DatepickerLocaleExample } from '../../../examples/datepicker/datepicker-locale/example';
import { DatepickerTimeZoneExample } from '../../../examples/datepicker/datepicker-time-zone/example';
import { DatepickerOverviewExample } from '../../../examples/datepicker/datepicker-overview/example';
import { DatepickerRangeExample } from '../../../examples/datepicker/datepicker-range/example';
import { DatepickerSingleExample } from '../../../examples/datepicker/datepicker-single/example';
import { DatepickerSizesExample } from '../../../examples/datepicker/datepicker-sizes/example';
import { DatepickerStatesExample } from '../../../examples/datepicker/datepicker-states/example';
import { DatepickerTimeExample } from '../../../examples/datepicker/datepicker-time/example';
import { DatepickerTypingExample } from '../../../examples/datepicker/datepicker-typing/example';
import { DatepickerWidthExample } from '../../../examples/datepicker/datepicker-width/example';
import { DatepickerPrecisionExample } from '../../../examples/datepicker/datepicker-precision/example';
import { DatepickerHighlightedExample } from '../../../examples/datepicker/datepicker-highlighted/example';

const API_INPUTS: readonly ApiRow[] = [
  {
    name: 'value',
    type: 'Date | GogDateRange | null',
    default: 'null',
    description:
      'The selection: a Date in single mode, a { start, end } pair in range mode. Two-way bindable with [(value)].',
  },
  {
    name: 'selectionMode',
    type: "'single' | 'range'",
    default: "'single'",
    description: 'Whether the field picks one day or a start/end pair.',
  },
  {
    name: 'format',
    type: 'string | null',
    default: "GOG_CONFIG.datepicker.format ?? 'dd.MM.yyyy' (or '... HH:mm' when showTime is true)",
    description:
      'A token pattern (yyyy, MM, dd, HH, hh, mm, ss, a) used for BOTH rendering and parsing, so what is written can always be read back. Left unset, it is derived from showTime automatically; an explicit value overrides that derivation, so widen it yourself if you set one and also turn showTime on.',
  },
  {
    name: 'locale',
    type: 'string',
    default: "GOG_CONFIG.datepicker.locale ?? 'en-US'",
    description: 'BCP-47 tag driving month and weekday names, through Intl.',
  },
  {
    name: 'timeZone',
    type: 'string | undefined',
    default: "the browser's own",
    description:
      "An IANA name ('Europe/Berlin', 'UTC') the dates are shown and picked in; every Date in or out stays a real instant. Unset, falls back to GOG_CONFIG.datepicker.timeZone.",
    since: '21.20.0',
  },
  {
    name: 'firstDayOfWeek',
    type: 'number',
    default: 'GOG_CONFIG.datepicker.firstDayOfWeek ?? from the locale',
    description: '0 = Sunday … 6 = Saturday.',
  },
  {
    name: 'min / max',
    type: 'Date | null',
    default: 'null',
    description: 'Selectable bounds.',
  },
  {
    name: 'disabledDates',
    type: '((date: Date) => boolean) | null',
    default: 'null',
    description: 'Extra exclusions as a predicate — an array cannot express "weekends".',
  },
  {
    name: 'defaultMonth',
    type: 'Date | null',
    default: 'null',
    description: 'Which month the panel opens on when there is no selection yet.',
  },
  {
    name: 'numberOfMonths',
    type: 'number',
    default: '1',
    description: 'Months shown side by side. Two is what makes a range picker usable.',
  },
  {
    name: 'showTime',
    type: 'boolean',
    default: 'false',
    description: 'Adds a clock under the grid.',
  },
  {
    name: 'hourFormat / minuteStep / showSeconds',
    type: "'12' | '24' / number / boolean",
    default: "'24' / 1 / false",
    description: 'How that clock is configured.',
  },
  {
    name: 'showTodayButton / showThisMonthButton',
    type: 'boolean',
    default: 'true / false',
    description:
      'Two separate footer actions: "Today" SELECTS today; "This month" only moves the view back.',
  },
  {
    name: 'todayLabel / thisMonthLabel / openCalendarLabel / clearAriaLabel',
    type: 'string',
    default: "'Today' / 'This month' / 'Open calendar' / 'Clear date'",
    description: 'Wording for the footer actions and the two icon buttons.',
  },
  {
    name: 'previousMonthLabel / nextMonthLabel / previousYearLabel / nextYearLabel / hoursLabel / minutesLabel / secondsLabel',
    type: 'string | undefined',
    default: 'GOG_CONFIG.labels.*',
    description:
      "Accessible names for the panel calendar's navigation arrows and time inputs, handed to the calendar inside the field. Before 21.15.0 the field forwarded only todayLabel and thisMonthLabel, so these could be set only app-wide — two fields in different languages on one page could not be.",
    since: '21.15.0',
  },
  {
    name: 'allowTextInput',
    type: 'boolean',
    default: 'true',
    description:
      'Whether the date can be typed as well as picked. Parsing uses the same pattern as rendering, so 31.02.2026 is rejected rather than silently becoming 3 March.',
  },
  {
    name: 'inline',
    type: 'boolean',
    default: 'false',
    description:
      'Renders the calendar always-visible, with no field. Literally gog-calendar on its own.',
  },
  {
    name: 'clearable',
    type: 'boolean',
    default: 'GOG_CONFIG.control.clearable ?? false',
    description: 'A clear button, shown only once a date is set.',
  },
  {
    name: 'label / ariaLabel / placeholder / inputId',
    type: 'string',
    default: "''",
    description: 'Field label, accessible name, placeholder, and an id for an external <label>.',
  },
  {
    name: 'floatLabel / floatLabelShowPlaceholder',
    type: "'none' | 'in' | 'on' | 'over' / boolean",
    default: "GOG_CONFIG.floatLabel.* ?? 'none' / false",
    description: 'Float-label variant and whether the placeholder reappears once it has floated.',
  },
  {
    name: 'errorMessage / errorDisplay',
    type: "string / 'manual' | 'auto'",
    default: "'' / GOG_CONFIG.control.errorDisplay ?? 'manual'",
    description: 'Validation message, shown manually or derived from the bound form control.',
  },
  {
    name: 'size / disabled / fullWidth',
    type: 'GogSize / boolean / boolean',
    default: "GOG_CONFIG.control.size ?? 'md' / false / true",
    description: 'Density, disabled state, and how the field sizes itself.',
  },
  {
    name: 'appendToBody / dropdownDirection / dropdownZIndex',
    type: 'boolean / GogDropdownDirection / number | null',
    default: 'GOG_CONFIG.dropdown.* ?? component defaults',
    description:
      'Panel placement. appendToBody renders it into <body> so an overflow-clipped ancestor cannot cut it off.',
  },
  {
    name: 'precision',
    type: "'day' | 'month' | 'year'",
    default: "'day'",
    description: 'What is picked. The value is the first day of it.',
    since: '21.21.0',
  },
  {
    name: 'highlightedDates',
    type: '((date: Date) => boolean) | null',
    default: 'null',
    description: 'Days to mark; picking is unchanged.',
    since: '21.21.0',
  },
  {
    name: 'openCalendarLabel',
    type: 'string | undefined',
    default: "'Open calendar'",
    description: "The calendar button's name. Unset, GOG_CONFIG.labels.openCalendar.",
  },
];

const API_OUTPUTS: readonly ApiRow[] = [
  {
    name: 'valueChange',
    type: 'Date | GogDateRange | null',
    description:
      'Emitted when the value changes — including a half-picked range and typed text. Comes from the value model input.',
  },
  {
    name: 'gogDateSelect',
    type: 'GogDatepickerValue',
    description:
      'A complete selection made in the calendar: a day in single mode, both ends of a range. The event the panel closes on — bind it for "the user has finished choosing" rather than inspecting a half-picked value.',
    since: '21.15.0',
  },
];

const DATE_HELPERS: readonly ApiRow[] = [
  {
    name: 'parseDate(text, pattern)',
    description:
      'Reads a date written in pattern. null when the text does not match or is not a real date, such as 31.02.2026.',
  },
  {
    name: 'formatDate(date, pattern)',
    description:
      'Writes a date in a pattern of yyyy, MM, dd, HH, hh, mm, ss and a. parseDate reads the result back.',
  },
  {
    name: 'startOfDay(date)',
    description: 'Midnight on the same day.',
  },
  {
    name: 'isSameDay(a, b), isSameMonth(a, b)',
    description: 'Compare the day or the month and ignore the time. Both accept null.',
  },
  {
    name: 'isBeforeDay(a, b), isAfterDay(a, b)',
    description: 'Whether a is on an earlier or a later day than b.',
  },
  {
    name: 'isWithinBounds(date, min, max)',
    description: 'Whether the day is inside the bounds. Either may be null.',
  },
  {
    name: 'isInRange(date, start, end)',
    description: 'Whether the day is inside a range, both ends included.',
  },
  {
    name: 'clampDate(date, min, max)',
    description: 'The nearest date inside the bounds, with its time of day kept.',
  },
  {
    name: 'addDays(date, n), addMonths(date, n), addYears(date, n)',
    description:
      'Move a date. A month that is too short gives its last day: 31 January plus one month is the end of February.',
  },
  {
    name: 'daysInMonth(year, month)',
    description: 'How many days a month has. month counts from 0, as in Date.',
  },
  {
    name: 'withTime(date, hours, minutes, seconds?)',
    description: 'The same day with another time.',
  },
  {
    name: 'copyTimeOnto(day, time)',
    description: 'The day of one date with the time of another.',
  },
  {
    name: 'buildMonthGrid(year, month, firstDayOfWeek)',
    description: 'The six weeks of seven days a month is drawn on.',
  },
  {
    name: 'weekdayNames(locale, firstDayOfWeek, style?), monthNames(locale, style?)',
    description: 'Names in a locale, the weekdays starting from the day you give.',
  },
  {
    name: 'localeFirstDayOfWeek(locale)',
    description:
      'The first day of the week in a locale, 0 for Sunday to 6 for Saturday. Monday where the browser cannot say.',
  },
  {
    name: 'gogToZonedTime(date, timeZone), gogFromZonedTime(wall, timeZone)',
    description: 'Convert between an instant and the clock time in an IANA zone.',
  },
];

@Component({
  selector: 'app-datepicker-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './datepicker-doc-page.html',
  styleUrl: './datepicker-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DatepickerDocPage {
  protected readonly apiInputs = API_INPUTS;
  protected readonly dateHelpers = DATE_HELPERS;
  protected readonly apiOutputs = API_OUTPUTS;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'datepicker')?.tokens ?? [];

  protected readonly sources = DATEPICKER_EXAMPLES;
  protected readonly examples = {
    overview: DatepickerOverviewExample,
    sizes: DatepickerSizesExample,
    states: DatepickerStatesExample,
    clearable: DatepickerClearableExample,
    width: DatepickerWidthExample,
    ariaLabel: DatepickerAriaLabelExample,
    single: DatepickerSingleExample,
    range: DatepickerRangeExample,
    bounds: DatepickerBoundsExample,
    time: DatepickerTimeExample,
    typing: DatepickerTypingExample,
    locale: DatepickerLocaleExample,
    timeZone: DatepickerTimeZoneExample,
    labels: DatepickerLabelsExample,
    appendToBody: DatepickerAppendToBodyExample,
    inline: DatepickerInlineExample,
    floatLabel: DatepickerFloatLabelExample,
    forms: DatepickerFormsExample,
    config: DatepickerConfigExample,
    precision: DatepickerPrecisionExample,
    highlighted: DatepickerHighlightedExample,
  };

  protected readonly importSnippet =
    "```typescript\nimport { GogDatepickerComponent } from '@guildofgleks/ui/datepicker';\n\n@Component({\n  // ...\n  imports: [GogDatepickerComponent],\n})\n```";
}
