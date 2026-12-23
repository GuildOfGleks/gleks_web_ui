import {
  GogTimelineComponent,
  GogTimelineEventDirective,
  GogTimelineMarkerDirective,
} from '@guildofgleks/ui';

import type { DocApi } from '../../doc/doc-api';

export const TIMELINE_API: readonly DocApi[] = [
  {
    type: GogTimelineComponent,
    inputs: [
      { name: 'events', type: 'readonly T[]', default: '[]' },
      {
        name: 'eventDate',
        type: 'GogOptionAccessor<T, Date | string | number | null | undefined>',
        default: "'date'",
      },
      {
        name: 'eventTitle',
        type: 'GogOptionAccessor<T, string | null | undefined>',
        default: "'title'",
      },
      {
        name: 'eventDescription',
        type: 'GogOptionAccessor<T, string | null | undefined>',
        default: "'description'",
      },
      {
        name: 'eventVariant',
        type: 'GogOptionAccessor<T, GogSeverity | null | undefined>',
        default: "'variant'",
      },
      {
        name: 'eventIcon',
        type: 'GogOptionAccessor<T, GogIconName | null | undefined>',
        default: "'icon'",
      },
      { name: 'groupByDay', type: 'boolean', default: 'false' },
      {
        name: 'timePosition',
        type: "GogTimelineTimePosition ('above' | 'beside')",
        default: "'above'",
      },
      { name: 'loading', type: 'boolean', default: 'false' },
      { name: 'size', type: 'GogSize', default: "'md'" },
      {
        name: 'locale',
        type: 'string | undefined',
        default: "undefined ('en-US', GOG_CONFIG.datepicker.locale)",
      },
      {
        name: 'timeZone',
        type: 'string | undefined',
        default: "undefined (the browser's, GOG_CONFIG.datepicker.timeZone)",
      },
      { name: 'ariaLabel', type: 'string', default: "''" },
    ],
    outputs: [],
  },
  {
    type: GogTimelineEventDirective,
    inputs: [
      { name: 'gogTimelineEventTypeOf', type: 'readonly T[] | undefined', default: 'undefined' },
    ],
    outputs: [],
  },
  {
    type: GogTimelineMarkerDirective,
    inputs: [
      { name: 'gogTimelineMarkerTypeOf', type: 'readonly T[] | undefined', default: 'undefined' },
    ],
    outputs: [],
  },
];
