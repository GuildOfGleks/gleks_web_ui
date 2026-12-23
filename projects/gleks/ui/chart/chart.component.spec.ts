import { vi } from 'vitest';
import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GogChartSeriesComponent } from './chart-series.component';
import { type GogChartColor, type GogChartPoint } from './chart-types';
import { GogChartComponent } from './chart.component';

interface Test {
  readonly testName: string;
  readonly passed: number | null;
  readonly failed: number | null;
  readonly color?: GogChartColor;
}

const TESTS: readonly Test[] = [
  { testName: 'Safety', passed: 12, failed: 3, color: 'warning' },
  { testName: 'First aid', passed: 7, failed: null, color: '#123456' },
  { testName: 'Fire', passed: 20000, failed: 5 },
];

@Component({
  imports: [GogChartComponent, GogChartSeriesComponent],
  template: `
    <gog-chart
      ariaLabel="Results by test"
      category="testName"
      locale="en-US"
      [data]="data()"
      [stacked]="stacked()"
      [horizontal]="horizontal()"
      [loading]="loading()"
      [categoryColor]="byRow() ? 'color' : null"
      (gogPointClick)="points.push($event)"
    >
      <gog-chart-series value="passed" label="Passed" />
      @if (both()) {
        <gog-chart-series value="failed" label="Failed" color="danger" />
      }
    </gog-chart>
  `,
})
class Host {
  readonly data = signal(TESTS);
  readonly stacked = signal(false);
  readonly horizontal = signal(false);
  readonly loading = signal(false);
  readonly byRow = signal(false);
  readonly both = signal(true);
  readonly points: GogChartPoint<Test>[] = [];
}

describe('GogChartComponent', () => {
  let fixture: ComponentFixture<Host>;
  const root = (): HTMLElement =>
    (fixture.nativeElement as HTMLElement).querySelector('gog-chart')!;
  const all = (selector: string): HTMLElement[] => [
    ...root().querySelectorAll<HTMLElement>(selector),
  ];
  const plot = (): HTMLElement => all('.gog-chart__plot')[0];
  const texts = (selector: string): string[] =>
    all(selector).map((one) => one.textContent!.replace(/\s+/g, ' ').trim());

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    fixture = TestBed.createComponent(Host);
    document.body.append(fixture.nativeElement as HTMLElement);
    await fixture.whenStable();
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      ...{ left: 0, top: 0, width: 300, height: 300 },
    } as DOMRect);
  });
  afterEach(() => vi.restoreAllMocks());

  async function press(key: string): Promise<void> {
    plot().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    await fixture.whenStable();
  }
  async function move(x: number, y = 10): Promise<void> {
    plot().dispatchEvent(
      Object.assign(new MouseEvent('pointermove', { clientX: x, clientY: y, bubbles: true })),
    );
    await fixture.whenStable();
  }

  it('draws a bar for each value there is, in its series’ colour', () => {
    expect(all('.gog-chart-bars__band')).toHaveLength(3);
    expect(all('.gog-chart-bars__bar')).toHaveLength(5);
    expect(all('.gog-chart-bars__bar.gog-chart-ink--1')).toHaveLength(3);
    expect(all('.gog-chart-bars__bar.gog-chart-ink--danger')).toHaveLength(2);
  });

  it('writes the scale short when it is long, and the values whole', () => {
    expect(texts('.gog-chart__value')).toEqual(['0', '5K', '10K', '15K', '20K']);
    expect(texts('tbody tr')[2]).toBe('Fire20,0005');
  });

  it('gives a screen reader a table, with the missing value said', () => {
    expect(texts('caption')).toEqual(['Results by test']);
    expect(texts('thead th')).toEqual(['Passed', 'Failed']);
    expect(texts('tbody th')).toEqual(['Safety', 'First aid', 'Fire']);
    expect(texts('tbody td')[3]).toBe('Not specified');
  });

  it('has a legend for two series and none for one', async () => {
    expect(texts('.gog-chart__legend-item')).toEqual(['Passed', 'Failed']);
    fixture.componentInstance.both.set(false);
    await fixture.whenStable();
    expect(all('.gog-chart__legend')).toHaveLength(0);
  });

  it('paints a row its own colour, with one series', async () => {
    fixture.componentInstance.byRow.set(true);
    await fixture.whenStable();
    expect(all('.gog-chart-ink--warning')).toHaveLength(0);
    fixture.componentInstance.both.set(false);
    await fixture.whenStable();
    const bars = all('.gog-chart-bars__bar');
    expect(bars[0].classList).toContain('gog-chart-ink--warning');
    expect(bars[1].style.getPropertyValue('--ink')).toBe('#123456');
    expect(bars[2].classList).toContain('gog-chart-ink--1');
    await move(10);
    expect(all('.gog-chart__tooltip .gog-chart-ink--warning')).toHaveLength(1);
  });

  it('shows every value of the row under the pointer', async () => {
    await move(150);
    expect(texts('.gog-chart__tooltip-title')).toEqual(['First aid']);
    expect(texts('.gog-chart__tooltip-row')).toEqual(['7Passed', 'Not specifiedFailed']);
    plot().dispatchEvent(new MouseEvent('pointerleave'));
    await fixture.whenStable();
    expect(all('.gog-chart__tooltip')).toHaveLength(0);
  });

  it('finds the row from the other side in RTL, and from the top when lying down', async () => {
    (fixture.nativeElement as HTMLElement).dir = 'rtl';
    root().style.direction = 'rtl';
    await move(10);
    expect(texts('.gog-chart__tooltip-title')).toEqual(['Fire']);
    fixture.componentInstance.horizontal.set(true);
    await fixture.whenStable();
    await move(10, 10);
    expect(texts('.gog-chart__tooltip-title')).toEqual(['Safety']);
  });

  it('goes over the rows and the series with the arrow keys, and says where it is', async () => {
    plot().focus();
    await fixture.whenStable();
    expect(plot().getAttribute('aria-valuetext')).toBe('Safety: Passed 12, Failed 3');
    await press('ArrowRight');
    expect(plot().getAttribute('aria-valuenow')).toBe('2');
    await press('End');
    await press('ArrowDown');
    await press('ArrowDown');
    expect(plot().getAttribute('aria-valuetext')).toBe('Fire: Failed 5');
    await press('Enter');
    expect(fixture.componentInstance.points).toEqual([
      { item: TESTS[2], series: 'Failed', value: 5, index: 2 },
    ]);
    await press('Escape');
    expect(all('.gog-chart__tooltip')).toHaveLength(0);
  });

  it('emits for a bar, and not for the ground beside it', async () => {
    const bar = all('.gog-chart-bars__bar')[1];
    bar.dispatchEvent(new MouseEvent('click', { clientX: 20, clientY: 10, bubbles: true }));
    plot().dispatchEvent(new MouseEvent('click', { clientX: 20, clientY: 10, bubbles: true }));
    expect(fixture.componentInstance.points).toEqual([
      { item: TESTS[0], series: 'Failed', value: 3, index: 0 },
    ]);
  });

  it('keeps what it shows while loading, and holds the place when there is nothing yet', async () => {
    fixture.componentInstance.loading.set(true);
    await fixture.whenStable();
    expect(root().getAttribute('aria-busy')).toBe('true');
    expect(all('.gog-chart-bars__bar')).toHaveLength(5);
    fixture.componentInstance.data.set([]);
    await fixture.whenStable();
    expect(all('gog-skeleton')).toHaveLength(1);
    fixture.componentInstance.loading.set(false);
    await fixture.whenStable();
    expect(texts('.gog-chart__empty')).toEqual(['No data']);
  });

  it('writes fewer names when there are many rows, and keeps all of them in the table', async () => {
    fixture.componentInstance.data.set(
      Array.from({ length: 365 }, (_, i) => ({ testName: `day ${i}`, passed: i, failed: 1 })),
    );
    await fixture.whenStable();
    expect(all('.gog-chart__category').length).toBeLessThan(20);
    expect(all('tbody tr')).toHaveLength(365);
  });
});
