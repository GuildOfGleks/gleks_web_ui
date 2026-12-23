import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import type { GogOptionAccessor } from '@guildofgleks/ui/shared';

import type { GogChartColor } from './chart-types';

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
}
