import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  GogChartComponent,
  GogChartSeriesComponent,
  type GogChartColor,
} from '@guildofgleks/ui/chart';

interface Outcome {
  readonly name: string;
  readonly count: number;
  readonly color: GogChartColor;
}

@Component({
  selector: 'app-example',
  imports: [GogChartComponent, GogChartSeriesComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChartRoundExample {
  protected readonly outcomes: readonly Outcome[] = [
    { name: 'Excellent', count: 96, color: 'success' },
    { name: 'Passed', count: 214, color: 'info' },
    { name: 'Repeat', count: 71, color: 'warning' },
    { name: 'Failed', count: 38, color: 'danger' },
  ];
  protected readonly regions = [
    { name: 'North', count: 412 },
    { name: 'South', count: 365 },
    { name: 'East', count: 240 },
    { name: 'West', count: 198 },
    { name: 'The islands', count: 96 },
  ];
}
