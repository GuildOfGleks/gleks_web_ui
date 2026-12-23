import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogChartComponent, GogChartSeriesComponent } from '@guildofgleks/ui/chart';

@Component({
  selector: 'app-example',
  imports: [GogChartComponent, GogChartSeriesComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChartPolarExample {
  protected readonly regions = [
    { name: 'North', count: 412 },
    { name: 'South', count: 365 },
    { name: 'East', count: 240 },
    { name: 'West', count: 198 },
    { name: 'The islands', count: 96 },
  ];
}
