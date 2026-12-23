import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { SIDE } from './chart-path';
import type { ChartInk } from './chart-types';

export interface ChartLine {
  readonly ink: ChartInk;
  readonly dashed: boolean;
  /** SVG paths, broken where values are missing. */
  readonly line: string;
  readonly area: string;
  /** A value with a gap on both sides has nothing to be joined to. */
  readonly alone: readonly { readonly row: number; readonly at: string }[];
}

/**
 * The lines and areas, apart from the chart for the reason the bars are. One path for a series, however many rows.
 *
 * The drawing is a square stretched over the plot, and `non-scaling-stroke` keeps the lines as thick as they were.
 */
@Component({
  selector: 'gog-chart-lines',
  template: `
    <svg class="gog-chart-lines__drawing" preserveAspectRatio="none" [attr.viewBox]="square">
      @for (one of lines(); track $index) {
        @if (one.area) {
          <path
            class="gog-chart-lines__area"
            [class]="one.ink.name && 'gog-chart-ink--' + one.ink.name"
            [style.--ink]="one.ink.css"
            [attr.d]="one.area"
          />
        }
      }
      @for (one of lines(); track $index) {
        @if (overBars()) {
          <path class="gog-chart-lines__edge" [attr.d]="one.line" />
        }
        <path
          class="gog-chart-lines__line"
          [class]="one.ink.name && 'gog-chart-ink--' + one.ink.name"
          [class.gog-chart-lines__line--dashed]="one.dashed"
          [style.--ink]="one.ink.css"
          [attr.d]="one.line"
        />
      }
    </svg>
    @for (one of lines(); track $index) {
      @for (dot of one.alone; track dot.row) {
        <span
          class="gog-chart-dot"
          [class]="one.ink.name && 'gog-chart-ink--' + one.ink.name"
          [style.--ink]="one.ink.css"
          [style.--row]="dot.row"
          [style.--at]="dot.at"
        ></span>
      }
    }
  `,
  styleUrl: './chart-lines.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': '"gog-chart-lines" + (stacked() ? " gog-chart-lines--stacked" : "")',
    '[style.--rows]': 'rows()',
    'aria-hidden': 'true',
  },
})
export class GogChartLinesComponent {
  readonly lines = input.required<readonly ChartLine[]>();
  readonly rows = input.required<number>();
  readonly stacked = input(false);
  /** Then a line has an edge of the ground, or it is lost on a bar of a colour like its own. */
  readonly overBars = input(false);

  protected readonly square = `0 0 ${SIDE} ${SIDE}`;
}
