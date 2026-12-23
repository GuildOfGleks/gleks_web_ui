import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogChartComponent, GogChartSeriesComponent } from '@guildofgleks/ui/chart';

@Component({
  selector: 'app-example',
  imports: [GogChartComponent, GogChartSeriesComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChartHorizontalExample {
  protected readonly results = [
    { test: 'Fire safety', passed: 148, failed: 12, score: 86.5 },
    { test: 'First aid', passed: 121, failed: 34, score: 74.2 },
    { test: 'Working at height', passed: 64, failed: 9, score: 81 },
    { test: 'Handling chemicals', passed: 37, failed: null, score: 92.8 },
    { test: 'Data protection', passed: 210, failed: 41, score: 78.3 },
  ];
  protected readonly percent = (value: number): string => `${value}%`;
}
