import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import type { ChartBar } from './chart-scale';
import type { ChartInk } from './chart-types';

/** A row's place along the chart, and its bars. */
export interface ChartBand {
  readonly bars: readonly (ChartBar & { readonly ink: ChartInk })[];
}

/**
 * The bars, apart from the chart so that a pointer moving over it does not go through them all again.
 *
 * Boxes, not SVG: their places are percentages, so they are right on a server, at any width and in RTL, with nothing
 * measured.
 */
@Component({
  selector: 'gog-chart-bars',
  template: `
    @for (band of bands(); track $index) {
      <div class="gog-chart-bars__band">
        @for (bar of band.bars; track bar.series) {
          <div
            class="gog-chart-bars__bar"
            [class]="bar.ink.name && 'gog-chart-ink--' + bar.ink.name"
            [class.gog-chart-bars__bar--end-high]="bar.end === 'high'"
            [class.gog-chart-bars__bar--end-low]="bar.end === 'low'"
            [class.gog-chart-bars__bar--gap-high]="bar.gap === 'high'"
            [class.gog-chart-bars__bar--gap-low]="bar.gap === 'low'"
            [style.--ink]="bar.ink.css"
            [style.--start]="percent(bar.start)"
            [style.--size]="percent(bar.size)"
            [style.--slot]="bar.series"
            [attr.data-series]="bar.series"
          ></div>
        }
      </div>
    }
  `,
  styleUrl: './chart-bars.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]':
      '"gog-chart-bars" + (horizontal() ? " gog-chart-bars--horizontal" : "") + (stacked() ? " gog-chart-bars--stacked" : "")',
    '[style.--slots]': 'slots()',
    'aria-hidden': 'true',
  },
})
export class GogChartBarsComponent {
  readonly bands = input.required<readonly ChartBand[]>();
  /** Bars side by side in a band. */
  readonly slots = input.required<number>();
  readonly horizontal = input(false);
  readonly stacked = input(false);

  protected percent(fraction: number): string {
    return `${+(fraction * 100).toFixed(3)}%`;
  }
}
