import { GogChartComponent, GogChartSeriesComponent } from '@guildofgleks/ui/chart';

import type { DocApi } from '../../doc/doc-api';

export const CHART_API: readonly DocApi[] = [
  {
    type: GogChartComponent,
    inputs: [
      { name: 'type', type: 'GogChartType', default: "'bar'" },
      { name: 'data', type: 'readonly T[]', default: '[]' },
      {
        name: 'category',
        type: 'GogOptionAccessor<T, string | number | null | undefined>',
        default: "'name'",
      },
      { name: 'horizontal', type: 'boolean', default: 'false' },
      { name: 'stacked', type: 'boolean', default: 'false' },
      { name: 'smooth', type: 'boolean', default: 'false' },
      {
        name: 'categoryColor',
        type: 'GogOptionAccessor<T, GogChartColor | null | undefined> | null',
        default: 'null',
      },
      {
        name: 'valueFormat',
        type: '((value: number) => string) | undefined',
        default: 'undefined (a number in the locale)',
      },
      { name: 'legend', type: 'boolean', default: 'true' },
      { name: 'loading', type: 'boolean', default: 'false' },
      { name: 'emptyText', type: 'string', default: "'' (labels.chartEmpty)" },
      {
        name: 'locale',
        type: 'string | undefined',
        default: 'undefined (GOG_CONFIG.number.locale, LOCALE_ID)',
      },
      { name: 'ariaLabel', type: 'string', default: "''" },
    ],
    outputs: [{ name: 'gogPointClick', payload: 'GogChartPoint<T>' }],
  },
  {
    type: GogChartSeriesComponent,
    inputs: [
      {
        name: 'value',
        type: 'GogOptionAccessor<T, number | null | undefined>',
        default: 'required',
      },
      { name: 'label', type: 'string', default: 'required' },
      { name: 'color', type: 'GogChartColor | undefined', default: 'undefined (by order)' },
      { name: 'type', type: 'GogChartSeriesType | undefined', default: "undefined (the chart's)" },
      { name: 'dashed', type: 'boolean', default: 'false' },
    ],
    outputs: [],
  },
];
