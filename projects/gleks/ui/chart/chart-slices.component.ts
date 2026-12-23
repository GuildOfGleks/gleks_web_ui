import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { SIDE } from './chart-round';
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

  protected readonly square = `0 0 ${SIDE} ${SIDE}`;
}
