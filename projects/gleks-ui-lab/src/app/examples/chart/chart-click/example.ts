import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogChartComponent,
  GogChartSeriesComponent,
  type GogChartPoint,
} from '@guildofgleks/ui/chart';

interface TestResult {
  readonly test: string;
  readonly passed: number;
  readonly failed: number;
}

@Component({
  selector: 'app-example',
  imports: [GogChartComponent, GogChartSeriesComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChartClickExample {
  protected readonly results: readonly TestResult[] = [
    { test: 'Fire safety', passed: 148, failed: 12 },
    { test: 'First aid', passed: 121, failed: 34 },
    { test: 'Working at height', passed: 64, failed: 9 },
    { test: 'Data protection', passed: 210, failed: 41 },
  ];
  protected readonly pressed = signal('nothing yet');

  protected show({ item, series, value }: GogChartPoint<TestResult>): void {
    this.pressed.set(`${item.test}, ${series}: ${value}`);
  }
}
