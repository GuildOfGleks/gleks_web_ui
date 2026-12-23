import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogToggleComponent } from '@guildofgleks/ui';
import { GogChartComponent, GogChartSeriesComponent } from '@guildofgleks/ui/chart';

const ORDERS = [
  { name: 'North', count: 412 },
  { name: 'South', count: 365 },
  { name: 'East', count: 240 },
];

@Component({
  selector: 'app-example',
  imports: [GogChartComponent, GogChartSeriesComponent, GogToggleComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChartLoadingExample {
  protected readonly loading = signal(true);
  protected readonly orders = ORDERS;
}
