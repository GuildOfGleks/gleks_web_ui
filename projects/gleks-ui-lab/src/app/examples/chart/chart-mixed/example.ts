import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogChartComponent, GogChartSeriesComponent } from '@guildofgleks/ui/chart';

@Component({
  selector: 'app-example',
  imports: [GogChartComponent, GogChartSeriesComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChartMixedExample {
  protected readonly visits = [
    { month: 'Jan', site: 320, app: 120, desk: 95, plan: 300 },
    { month: 'Feb', site: 354, app: 148, desk: 88, plan: 330 },
    { month: 'Mar', site: 410, app: 190, desk: null, plan: 360 },
    { month: 'Apr', site: 382, app: 231, desk: 61, plan: 390 },
    { month: 'May', site: 455, app: 260, desk: 58, plan: 420 },
    { month: 'Jun', site: 498, app: 312, desk: 52, plan: 450 },
    { month: 'Jul', site: 441, app: 335, desk: 47, plan: 480 },
    { month: 'Aug', site: 520, app: 371, desk: 44, plan: 510 },
  ];
}
