import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import type { RadarShape } from './chart-radar';
import { SIDE } from './chart-round';
import type { ChartInk } from './chart-types';

export interface ChartRadarSeries extends RadarShape {
  readonly ink: ChartInk;
  readonly dashed: boolean;
  readonly filled: boolean;
}

export interface ChartRadarDot {
  readonly series: number;
  readonly ink: ChartInk;
  /** A line of no length, which its round ends make a dot. */
  readonly path: string;
}

/** The lines of the scale, the sides, and a shape for each series. The numbers of the scale go between: under the shapes. */
@Component({
  selector: 'gog-chart-radar',
  template: `
    <svg class="gog-chart-radar__drawing" [attr.viewBox]="square">
      <path class="gog-chart-radar__grid" [attr.d]="grid()" />
    </svg>
    <ng-content />
    <svg class="gog-chart-radar__drawing" [attr.viewBox]="square">
      @if (side()) {
        <path class="gog-chart-radar__side" [attr.d]="side()" />
      }
      @for (one of series(); track $index) {
        @if (one.filled && one.area) {
          <path
            class="gog-chart-radar__area"
            [class]="one.ink.name && 'gog-chart-ink--' + one.ink.name"
            [style.--ink]="one.ink.css"
            [attr.d]="one.area"
          />
        }
      }
      @for (one of series(); track $index) {
        <path
          class="gog-chart-radar__line"
          [class]="one.ink.name && 'gog-chart-ink--' + one.ink.name"
          [class.gog-chart-radar__line--dashed]="one.dashed"
          [style.--ink]="one.ink.css"
          [attr.d]="one.line"
        />
        @if (one.alone) {
          <path
            class="gog-chart-radar__dot"
            [class]="one.ink.name && 'gog-chart-ink--' + one.ink.name"
            [style.--ink]="one.ink.css"
            [attr.d]="one.alone"
          />
        }
      }
      @for (dot of dots(); track dot.series) {
        <path class="gog-chart-radar__dot gog-chart-radar__dot--edge" [attr.d]="dot.path" />
        <path
          class="gog-chart-radar__dot"
          [class]="dot.ink.name && 'gog-chart-ink--' + dot.ink.name"
          [style.--ink]="dot.ink.css"
          [attr.d]="dot.path"
        />
      }
    </svg>
  `,
  styleUrl: './chart-radar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'gog-chart-radar', 'aria-hidden': 'true' },
})
export class GogChartRadarComponent {
  readonly grid = input.required<string>();
  readonly series = input.required<readonly ChartRadarSeries[]>();
  /** The side of the row that is pointed at, and the values on it. */
  readonly side = input('');
  readonly dots = input<readonly ChartRadarDot[]>([]);

  protected readonly square = `0 0 ${SIDE} ${SIDE}`;
}
