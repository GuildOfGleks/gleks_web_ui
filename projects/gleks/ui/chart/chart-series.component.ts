import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';

import type { GogOptionAccessor } from '@guildofgleks/ui/shared';

import type { GogChartColor, GogChartSeriesType } from './chart-types';

/**
 * One series of a `gog-chart`: which value of a row it draws, and what it is called.
 *
 * ```html
 * <gog-chart-series value="passedCount" label="Passed" color="success" />
 * ```
 */
@Component({
  selector: 'gog-chart-series',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GogChartSeriesComponent<T = unknown> {
  /** Missing, or not a number, is a gap and never a zero. */
  readonly value = input.required<GogOptionAccessor<T, number | null | undefined>>();
  /** In the legend, the tooltip and the table for a screen reader. */
  readonly label = input.required<string>();
  /** Unset, the theme's next colour, in the order the series are written. */
  readonly color = input<GogChartColor | undefined>(undefined);
  /** Unset, the chart's. A line over bars is a series with `type="line"`. Not in a round chart. */
  readonly type = input<GogChartSeriesType | undefined>(undefined);
  /** A broken line, for what is planned or expected. Not for bars. */
  readonly dashed = input(false, { transform: booleanAttribute });
}
