import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { CHART_EXAMPLES } from '../../../examples/chart/sources.generated';
import { ChartOverviewExample } from '../../../examples/chart/chart-overview/example';
import { ChartBarsExample } from '../../../examples/chart/chart-bars/example';
import { ChartHorizontalExample } from '../../../examples/chart/chart-horizontal/example';
import { ChartLineExample } from '../../../examples/chart/chart-line/example';
import { ChartAreaExample } from '../../../examples/chart/chart-area/example';
import { ChartMixedExample } from '../../../examples/chart/chart-mixed/example';
import { ChartRoundExample } from '../../../examples/chart/chart-round/example';
import { ChartPolarExample } from '../../../examples/chart/chart-polar/example';
import { ChartRadarExample } from '../../../examples/chart/chart-radar/example';
import { ChartCategoryColorExample } from '../../../examples/chart/chart-category-color/example';
import { ChartClickExample } from '../../../examples/chart/chart-click/example';
import { ChartLoadingExample } from '../../../examples/chart/chart-loading/example';

const CHARTINPUTS: readonly ApiRow[] = [
  {
    name: 'type',
    type: "'bar' | 'line' | 'area' | 'doughnut' | 'pie' | 'polar' | 'radar'",
    default: "'bar'",
    description: 'For every series with no type of its own.',
  },
  {
    name: 'data',
    type: 'readonly T[]',
    default: '[]',
    description: 'Drawn in the order given; never sorted or grouped.',
  },
  {
    name: 'category',
    type: 'GogOptionAccessor<T, string | number | null | undefined>',
    default: "'name'",
    description: 'What a row is: a name, or a day written as you want it.',
  },
  {
    name: 'horizontal',
    type: 'boolean',
    default: 'false',
    description: 'Bars lying down. Ignored with a line or an area.',
  },
  {
    name: 'stacked',
    type: 'boolean',
    default: 'false',
    description: 'A row’s bars, or areas, on top of each other. Never lines.',
  },
  {
    name: 'smooth',
    type: 'boolean',
    default: 'false',
    description: 'Lines and areas as curves.',
  },
  {
    name: 'categoryColor',
    type: 'GogOptionAccessor<T, GogChartColor | null | undefined> | null',
    default: 'null',
    description: 'A colour per row: a slice, or a bar where there is one series.',
  },
  {
    name: 'valueFormat',
    type: '((value: number) => string) | undefined',
    default: 'a number',
    description: 'On the scale, in the tooltip and in the table.',
  },
  {
    name: 'legend',
    type: 'boolean',
    default: 'true',
    description: 'Never drawn for a single series. Beside a round chart it lists the rows.',
  },
  {
    name: 'loading',
    type: 'boolean',
    default: 'false',
    description:
      'Dims what is drawn while new values come, and sets aria-busy. With no values yet, a placeholder of the height of the plot.',
  },
  {
    name: 'emptyText',
    type: 'string',
    default: "''",
    description: 'Shown when there are no values. Unset, GOG_CONFIG.labels.chartEmpty.',
  },
  {
    name: 'locale',
    type: 'string | undefined',
    default: 'LOCALE_ID',
    description: 'Unset, GOG_CONFIG.number.locale.',
  },
  {
    name: 'ariaLabel',
    type: 'string',
    default: "''",
    description: 'Names the chart.',
  },
];

const CHARTOUTPUTS: readonly ApiRow[] = [
  {
    name: 'gogPointClick',
    type: 'GogChartPoint<T>',
    description:
      '{ item, series, value, index }: a press on a value, or Enter. series is the label. With one series a press anywhere over the row counts.',
  },
];

const SERIESINPUTS: readonly ApiRow[] = [
  {
    name: 'value',
    type: 'GogOptionAccessor<T, number | null | undefined>',
    default: 'required',
    description: 'The value it draws. Missing or not a number, it is a gap.',
  },
  {
    name: 'label',
    type: 'string',
    default: 'required',
    description: 'Its name in the legend, the tooltip and the table.',
  },
  {
    name: 'color',
    type: 'GogChartColor',
    default: 'the theme’s next',
    description: '1 to 8, a severity, or a CSS colour.',
  },
  {
    name: 'type',
    type: "'bar' | 'line' | 'area'",
    default: 'the chart’s',
    description: 'For a line over bars.',
  },
  {
    name: 'dashed',
    type: 'boolean',
    default: 'false',
    description: 'A broken line.',
  },
];

@Component({
  selector: 'app-chart-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './chart-doc-page.html',
  styleUrl: './chart-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChartDocPage {
  protected readonly chartInputs = CHARTINPUTS;
  protected readonly chartOutputs = CHARTOUTPUTS;
  protected readonly seriesInputs = SERIESINPUTS;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'chart')?.tokens ?? [];

  protected readonly sources = CHART_EXAMPLES;
  protected readonly examples = {
    overview: ChartOverviewExample,
    bars: ChartBarsExample,
    horizontal: ChartHorizontalExample,
    line: ChartLineExample,
    area: ChartAreaExample,
    mixed: ChartMixedExample,
    round: ChartRoundExample,
    polar: ChartPolarExample,
    radar: ChartRadarExample,
    categoryColor: ChartCategoryColorExample,
    click: ChartClickExample,
    loading: ChartLoadingExample,
  };

  protected readonly importSnippet = [
    '```typescript',
    "import { GogChartComponent, GogChartSeriesComponent } from '@guildofgleks/ui/chart';",
    '',
    '@Component({',
    '  // ...',
    '  imports: [GogChartComponent, GogChartSeriesComponent],',
    '})',
    '```',
  ].join('\n');
}
