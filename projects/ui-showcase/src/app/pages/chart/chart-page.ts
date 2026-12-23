import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  GogChartComponent,
  GogChartSeriesComponent,
  type GogChartColor,
  type GogChartPoint,
} from '@guildofgleks/ui/chart';

import { DocAttrs } from '../../doc/doc-attrs';
import { DocPage } from '../../doc/doc-page';
import { DocSection } from '../../doc/doc-section';

interface TestResult {
  readonly test: string;
  readonly passed: number;
  readonly failed: number | null;
  readonly score: number;
}

interface Outcome {
  readonly name: string;
  readonly count: number;
  readonly color: GogChartColor;
}

@Component({
  selector: 'app-chart-page',
  imports: [DocAttrs, DocPage, DocSection, GogChartComponent, GogChartSeriesComponent],
  templateUrl: './chart-page.html',
  styleUrl: './chart-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChartPage {
  protected readonly results: readonly TestResult[] = [
    { test: 'Fire safety', passed: 148, failed: 12, score: 86.5 },
    { test: 'First aid', passed: 121, failed: 34, score: 74.2 },
    { test: 'Working at height', passed: 64, failed: 9, score: 81 },
    { test: 'Handling chemicals', passed: 37, failed: null, score: 92.8 },
    { test: 'Data protection', passed: 210, failed: 41, score: 78.3 },
  ];
  protected readonly outcomes: readonly Outcome[] = [
    { name: 'Excellent', count: 96, color: 'success' },
    { name: 'Passed', count: 214, color: 'info' },
    { name: 'Repeat', count: 71, color: 'warning' },
    { name: 'Failed', count: 38, color: 'danger' },
  ];
  protected readonly eight = ['North', 'South', 'East'].map((region, row) => ({
    region,
    values: Array.from({ length: 8 }, (_, i) => 20 + ((i * 37 + row * 23) % 60)),
  }));
  protected readonly slots = Array.from({ length: 8 }, (_, i) => i);
  protected readonly nth =
    (index: number) =>
    (row: { readonly values: readonly number[] }): number =>
      row.values[index];

  protected readonly regions = [
    { name: 'North', count: 412 },
    { name: 'South', count: 365 },
    { name: 'East', count: 240 },
    { name: 'West', count: 198 },
    { name: 'The islands', count: 96 },
    { name: 'Abroad', count: 61 },
    { name: 'Not stated', count: 7 },
  ];
  protected readonly skills = [
    { skill: 'Diagnostics', now: 72, goal: 85, other: 54 },
    { skill: 'Documentation', now: 48, goal: 80, other: 81 },
    { skill: 'Speed', now: 90, goal: 85, other: 62 },
    { skill: 'Working with customers', now: 81, goal: 90, other: null },
    { skill: 'Security', now: 55, goal: 75, other: 77 },
    { skill: 'Automation', now: 38, goal: 70, other: 88 },
  ];
  protected readonly visits = [
    { month: 'Jan', site: 320, app: 120, desk: 95, plan: 300 },
    { month: 'Feb', site: 354, app: 148, desk: 88, plan: 330 },
    { month: 'Mar', site: 410, app: 190, desk: null, plan: 360 },
    { month: 'Apr', site: 382, app: 231, desk: 61, plan: 390 },
    { month: 'May', site: 455, app: 260, desk: null, plan: 420 },
    { month: 'Jun', site: 498, app: 312, desk: 52, plan: 450 },
    { month: 'Jul', site: 441, app: 335, desk: 47, plan: 480 },
    { month: 'Aug', site: 520, app: 371, desk: 44, plan: 510 },
  ];
  protected readonly uptime = [
    { month: 'Jan', share: 99.2 },
    { month: 'Feb', share: 99.7 },
    { month: 'Mar', share: 98.6 },
    { month: 'Apr', share: 99.9 },
    { month: 'May', share: 99.5 },
  ];
  protected readonly balance = [
    { month: 'Jul', income: 42, expense: -31 },
    { month: 'Aug', income: 38, expense: -44 },
    { month: 'Sep', income: 57, expense: -29 },
    { month: 'Oct', income: 49, expense: -52 },
    { month: 'Nov', income: 61, expense: -36 },
    { month: 'Dec', income: 0, expense: -18 },
  ];
  protected readonly days = Array.from({ length: 90 }, (_, i) => ({
    day: new Date(Date.UTC(2026, 8, 24 + i)).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    }),
    visits: Math.round(12000 + 7000 * Math.sin(i / 9) + ((i * 7919) % 4000)),
  }));

  protected readonly percent = (value: number): string => `${value}%`;
  protected readonly loading = signal(false);
  protected readonly late = computed(() => (this.loading() ? [] : this.outcomes));
  protected readonly pressed = signal('nothing yet');
  protected show({ item, series, value }: GogChartPoint<TestResult>): void {
    this.pressed.set(`${item.test}, ${series}: ${value}`);
  }
}
