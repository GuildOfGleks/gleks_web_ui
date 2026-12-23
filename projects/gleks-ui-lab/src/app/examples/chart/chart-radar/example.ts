import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogChartComponent, GogChartSeriesComponent } from '@guildofgleks/ui/chart';

@Component({
  selector: 'app-example',
  imports: [GogChartComponent, GogChartSeriesComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChartRadarExample {
  protected readonly skills = [
    { skill: 'Diagnostics', now: 72, goal: 85 },
    { skill: 'Documentation', now: 48, goal: 80 },
    { skill: 'Speed', now: 90, goal: 85 },
    { skill: 'Working with customers', now: 81, goal: 90 },
    { skill: 'Security', now: 55, goal: 75 },
    { skill: 'Automation', now: 38, goal: 70 },
  ];
}
