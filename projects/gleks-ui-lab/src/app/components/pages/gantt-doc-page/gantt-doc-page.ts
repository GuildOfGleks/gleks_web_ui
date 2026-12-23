import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { GANTT_EXAMPLES } from '../../../examples/gantt/sources.generated';
import { GanttOverviewExample } from '../../../examples/gantt/gantt-overview/example';
import { GanttColumnsExample } from '../../../examples/gantt/gantt-columns/example';
import { GanttZoomExample } from '../../../examples/gantt/gantt-zoom/example';
import { GanttLinksExample } from '../../../examples/gantt/gantt-links/example';
import { GanttSlotsExample } from '../../../examples/gantt/gantt-slots/example';
import { GanttEditingExample } from '../../../examples/gantt/gantt-editing/example';
import { GanttVirtualizeExample } from '../../../examples/gantt/gantt-virtualize/example';
import { GanttLoadingExample } from '../../../examples/gantt/gantt-loading/example';

const GANTTINPUTS: readonly ApiRow[] = [
  {
    name: 'tasks',
    type: 'readonly T[]',
    default: '[]',
    description: 'A flat list, siblings in the order given. Never sorted or changed.',
  },
  {
    name: 'taskKey',
    type: 'GogOptionAccessor<T, unknown>',
    default: "'id'",
    description: 'Unique; what taskParent and expanded hold.',
  },
  {
    name: 'taskParent',
    type: 'GogOptionAccessor<T, unknown>',
    default: "'parent'",
    description: 'The parent’s key. One that is not in the list puts the task at the top.',
  },
  {
    name: 'taskTitle',
    type: 'GogOptionAccessor<T, string | null | undefined>',
    default: "'title'",
    description: 'The first column.',
  },
  {
    name: 'taskStart',
    type: 'GogOptionAccessor<T, Date | string | number | null | undefined>',
    default: "'start'",
    description: 'The first day.',
  },
  {
    name: 'taskEnd',
    type: 'GogOptionAccessor<T, Date | string | number | null | undefined>',
    default: "'end'",
    description: 'The last day, included. Missing, the task is one day.',
  },
  {
    name: 'taskProgress',
    type: 'GogOptionAccessor<T, number | null | undefined>',
    default: "'progress'",
    description: '0 to 100.',
  },
  {
    name: 'taskMilestone',
    type: 'GogOptionAccessor<T, boolean | null | undefined>',
    default: "'milestone'",
    description: 'A diamond on its day. Only true counts.',
  },
  {
    name: 'taskVariant',
    type: 'GogOptionAccessor<T, GogSeverity | null | undefined>',
    default: "'variant'",
    description: "The bar’s colour. Anything else is 'accent'.",
  },
  {
    name: 'taskColor',
    type: 'GogOptionAccessor<T, string | null | undefined> | null',
    default: 'null',
    description: 'A CSS colour, over taskVariant.',
  },
  {
    name: 'taskReadonly',
    type: 'GogOptionAccessor<T, boolean | null | undefined>',
    default: "'readonly'",
    description: 'This task cannot be changed while the rest can.',
  },
  {
    name: 'links',
    type: 'readonly L[]',
    default: '[]',
    description: 'What waits for what.',
  },
  {
    name: 'linkFrom',
    type: 'GogOptionAccessor<L, unknown>',
    default: "'from'",
    description: 'The key of the task that goes first.',
  },
  {
    name: 'linkTo',
    type: 'GogOptionAccessor<L, unknown>',
    default: "'to'",
    description: 'The key of the other.',
  },
  {
    name: 'linkType',
    type: 'GogOptionAccessor<L, GogGanttLinkType | null | undefined>',
    default: "'type'",
    description: "'FS', 'SS', 'FF' or 'SF'. Anything else is 'FS'.",
  },
  {
    name: 'titleHeader',
    type: 'string | undefined',
    default: "'Task'",
    description: 'Unset, GOG_CONFIG.labels.ganttTask.',
  },
  {
    name: 'titleWidth',
    type: 'string',
    default: "'16rem'",
    description: 'The first column’s width.',
  },
  {
    name: 'zoom',
    type: "'day' | 'week' | 'month' | 'quarter' | 'fit' (model)",
    default: "'week'",
    description: "'fit' is the whole plan in the width there is.",
  },
  {
    name: 'zooms',
    type: 'readonly GogGanttZoom[]',
    default: 'all five',
    description: 'What the switch offers. One or none hides it.',
  },
  {
    name: 'expanded',
    type: 'readonly unknown[] | null (model)',
    default: 'null',
    description: 'The keys of the open tasks; null is all of them.',
  },
  {
    name: 'closedDays',
    type: 'readonly number[]',
    default: '[]',
    description: 'Weekdays to shade, 0 for Sunday. A bar still counts them.',
  },
  {
    name: 'readonly',
    type: 'boolean',
    default: 'true',
    description: 'A change needs it off, and a saveChange.',
  },
  {
    name: 'changes',
    type: 'readonly GogGanttChangeKind[]',
    default: 'all four',
    description: "What is offered, of 'move', 'resize', 'progress' and 'link'.",
  },
  {
    name: 'canPlace',
    type: '((place: GogGanttPlace<T>) => boolean) | null',
    default: 'null',
    description: 'false refuses a place as the bar moves over it.',
  },
  {
    name: 'saveChange',
    type: '((change: GogGanttChange<T, L>) => GogGanttSaveResult) | null',
    default: 'null',
    description: 'Asks the server. See “How a change is saved”.',
  },
  {
    name: 'loading',
    type: 'boolean',
    default: 'false',
    description: 'Dims the chart and takes no presses.',
  },
  {
    name: 'virtualize',
    type: 'boolean',
    default: 'false',
    description: 'Draws only the rows in sight.',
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
    name: 'firstDayOfWeek',
    type: 'number | undefined',
    default: 'the locale’s own',
    description: 'Unset, GOG_CONFIG.datepicker.firstDayOfWeek.',
  },
  {
    name: 'timeZone',
    type: 'string | undefined',
    default: 'the browser’s own',
    description: 'Unset, GOG_CONFIG.datepicker.timeZone.',
  },
  {
    name: 'ariaLabel',
    type: 'string',
    default: "''",
    description: 'Names the grid. Always give one.',
  },
];

const GANTTOUTPUTS: readonly ApiRow[] = [
  {
    name: 'gogTaskClick',
    type: 'T',
    description: 'The bar or the task’s line was pressed, or Enter on its row.',
  },
  {
    name: 'gogLinkClick',
    type: 'L',
    description: 'A link’s line was pressed.',
  },
  {
    name: 'gogSaveError',
    type: '{ change, error }',
    description: 'saveChange failed, and the bar is back.',
  },
];

const GANTTSLOTS: readonly ApiRow[] = [
  {
    name: 'gogGanttBar',
    type: 'GogGanttBarContext<T>',
    description: 'What stands in a bar. Bind gogGanttBarTypeOf to the tasks to type it.',
  },
  {
    name: 'gogGanttTooltip',
    type: 'GogGanttBarContext<T>',
    description: 'What a pointer or focus on a bar shows. Typed by gogGanttTooltipTypeOf.',
  },
];

const COLUMNINPUTS: readonly ApiRow[] = [
  {
    name: 'field',
    type: 'string',
    default: "''",
    description: 'A property path in the task.',
  },
  {
    name: 'header',
    type: 'string',
    default: "''",
    description: 'The heading.',
  },
  {
    name: 'width',
    type: 'string',
    default: "'8rem'",
    description: '',
  },
  {
    name: 'align',
    type: "'start' | 'center' | 'end'",
    default: "'start'",
    description: 'The heading and the cells.',
  },
];

const COLUMNSLOTS: readonly ApiRow[] = [
  {
    name: 'gogGanttCell',
    type: '$implicit: T, value',
    description: 'The cell. Bind gogGanttCellTypeOf to the tasks to type it.',
  },
];

const GANTTMETHODS: readonly ApiRow[] = [
  {
    name: 'expandAll() / collapseAll()',
    description: 'Opens or closes every task.',
  },
  {
    name: 'scrollToToday()',
    description: 'Puts today in the middle, if the plan reaches it.',
  },
];

@Component({
  selector: 'app-gantt-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './gantt-doc-page.html',
  styleUrl: './gantt-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GanttDocPage {
  protected readonly ganttInputs = GANTTINPUTS;
  protected readonly ganttOutputs = GANTTOUTPUTS;
  protected readonly ganttSlots = GANTTSLOTS;
  protected readonly columnInputs = COLUMNINPUTS;
  protected readonly columnSlots = COLUMNSLOTS;
  protected readonly ganttMethods = GANTTMETHODS;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'gantt')?.tokens ?? [];

  protected readonly sources = GANTT_EXAMPLES;
  protected readonly examples = {
    overview: GanttOverviewExample,
    columns: GanttColumnsExample,
    zoom: GanttZoomExample,
    links: GanttLinksExample,
    slots: GanttSlotsExample,
    editing: GanttEditingExample,
    virtualize: GanttVirtualizeExample,
    loading: GanttLoadingExample,
  };

  protected readonly importSnippet = [
    '```typescript',
    "import { GogGanttComponent } from '@guildofgleks/ui/gantt';",
    '',
    '@Component({',
    '  // ...',
    '  imports: [GogGanttComponent],',
    '})',
    '```',
  ].join('\n');
}
