import {
  GogGanttBarDirective,
  GogGanttCellDirective,
  GogGanttColumnComponent,
  GogGanttComponent,
  GogGanttTooltipDirective,
} from '@guildofgleks/ui/gantt';

import type { DocApi } from '../../doc/doc-api';

const DATE = 'GogOptionAccessor<T, Date | string | number | null | undefined>';

export const GANTT_API: readonly DocApi[] = [
  {
    type: GogGanttComponent,
    inputs: [
      { name: 'tasks', type: 'readonly T[]', default: '[]' },
      { name: 'taskKey', type: 'GogOptionAccessor<T, unknown>', default: "'id'" },
      { name: 'taskParent', type: 'GogOptionAccessor<T, unknown>', default: "'parent'" },
      {
        name: 'taskTitle',
        type: 'GogOptionAccessor<T, string | null | undefined>',
        default: "'title'",
      },
      { name: 'taskStart', type: DATE, default: "'start'" },
      { name: 'taskEnd', type: DATE, default: "'end'" },
      {
        name: 'taskProgress',
        type: 'GogOptionAccessor<T, number | null | undefined>',
        default: "'progress'",
      },
      {
        name: 'taskMilestone',
        type: 'GogOptionAccessor<T, boolean | null | undefined>',
        default: "'milestone'",
      },
      {
        name: 'taskVariant',
        type: 'GogOptionAccessor<T, GogSeverity | null | undefined>',
        default: "'variant'",
      },
      {
        name: 'taskColor',
        type: 'GogOptionAccessor<T, string | null | undefined> | null',
        default: 'null',
      },
      {
        name: 'taskReadonly',
        type: 'GogOptionAccessor<T, boolean | null | undefined>',
        default: "'readonly'",
      },
      { name: 'links', type: 'readonly L[]', default: '[]' },
      { name: 'linkFrom', type: 'GogOptionAccessor<L, unknown>', default: "'from'" },
      { name: 'linkTo', type: 'GogOptionAccessor<L, unknown>', default: "'to'" },
      {
        name: 'linkType',
        type: "GogOptionAccessor<L, GogGanttLinkType ('FS' | 'SS' | 'FF' | 'SF') | null | undefined>",
        default: "'type'",
      },
      {
        name: 'titleHeader',
        type: 'string | undefined',
        default: "undefined ('Task', GOG_CONFIG.labels.ganttTask)",
      },
      { name: 'titleWidth', type: 'string', default: "'16rem'" },
      {
        name: 'zoom',
        type: "GogGanttZoom ('day' | 'week' | 'month' | 'quarter' | 'fit')",
        default: "'week'",
      },
      { name: 'zooms', type: 'readonly GogGanttZoom[]', default: 'all five' },
      { name: 'expanded', type: 'readonly unknown[] | null', default: 'null' },
      { name: 'closedDays', type: 'readonly number[]', default: '[]' },
      { name: 'readonly', type: 'boolean', default: 'true' },
      {
        name: 'changes',
        type: "readonly GogGanttChangeKind[] ('move' | 'resize' | 'progress' | 'link')",
        default: 'all four',
      },
      { name: 'canPlace', type: '((place: GogGanttPlace<T>) => boolean) | null', default: 'null' },
      {
        name: 'saveChange',
        type: '((change: GogGanttChange<T, L>) => GogGanttSaveResult) | null',
        default: 'null',
      },
      { name: 'loading', type: 'boolean', default: 'false' },
      { name: 'virtualize', type: 'boolean', default: 'false' },
      { name: 'size', type: 'GogSize', default: "'md'" },
      {
        name: 'locale',
        type: 'string | undefined',
        default: "undefined ('en-US', GOG_CONFIG.datepicker.locale)",
      },
      {
        name: 'firstDayOfWeek',
        type: 'number | undefined',
        default: "undefined (the locale's, GOG_CONFIG.datepicker.firstDayOfWeek)",
      },
      {
        name: 'timeZone',
        type: 'string | undefined',
        default: "undefined (the browser's, GOG_CONFIG.datepicker.timeZone)",
      },
      { name: 'ariaLabel', type: 'string', default: "''" },
    ],
    outputs: [
      { name: 'zoomChange', payload: 'GogGanttZoom' },
      { name: 'expandedChange', payload: 'readonly unknown[] | null' },
      { name: 'gogTaskClick', payload: 'T' },
      { name: 'gogLinkClick', payload: 'L' },
      { name: 'gogSaveError', payload: '{ change: GogGanttChange<T, L>; error: unknown }' },
    ],
  },
  {
    type: GogGanttColumnComponent,
    inputs: [
      { name: 'field', type: 'string', default: "''" },
      { name: 'header', type: 'string', default: "''" },
      { name: 'width', type: 'string', default: "'8rem'" },
      { name: 'align', type: "'start' | 'center' | 'end'", default: "'start'" },
    ],
    outputs: [],
  },
  {
    type: GogGanttCellDirective,
    inputs: [
      { name: 'gogGanttCellTypeOf', type: 'readonly T[] | undefined', default: 'undefined' },
    ],
    outputs: [],
  },
  {
    type: GogGanttBarDirective,
    inputs: [{ name: 'gogGanttBarTypeOf', type: 'readonly T[] | undefined', default: 'undefined' }],
    outputs: [],
  },
  {
    type: GogGanttTooltipDirective,
    inputs: [
      { name: 'gogGanttTooltipTypeOf', type: 'readonly T[] | undefined', default: 'undefined' },
    ],
    outputs: [],
  },
];
