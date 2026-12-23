import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { RADIUS, SIDE } from './chart-round';
import type { ChartInk } from './chart-types';

export interface ChartSlicePath {
  readonly row: number;
  readonly ink: ChartInk;
  readonly path: string;
}

/** The slices of a round chart. */
@Component({
  selector: 'gog-chart-slices',
  template: `
    <svg class="gog-chart-slices__drawing" [attr.viewBox]="square">
      @if (edge()) {
        <circle
          class="gog-chart-slices__edge"
          [attr.cx]="middle"
          [attr.cy]="middle"
          [attr.r]="radius"
        />
      }
      @for (slice of slices(); track slice.row) {
        <path
          class="gog-chart-slices__slice"
          [class]="slice.ink.name && 'gog-chart-ink--' + slice.ink.name"
          [class.gog-chart-slices__slice--active]="slice.row === active()"
          [style.--ink]="slice.ink.css"
          [attr.data-row]="slice.row"
          [attr.d]="slice.path"
        />
      }
    </svg>
  `,
  styleUrl: './chart-slices.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'gog-chart-slices', 'aria-hidden': 'true' },
})
export class GogChartSlicesComponent {
  readonly slices = input.required<readonly ChartSlicePath[]>();
  readonly active = input<number | null>(null);
  /** A line around it all, where the slices do not reach it. */
  readonly edge = input(false);

  protected readonly middle = SIDE / 2;
  protected readonly radius = RADIUS;
  protected readonly square = `0 0 ${SIDE} ${SIDE}`;
}
