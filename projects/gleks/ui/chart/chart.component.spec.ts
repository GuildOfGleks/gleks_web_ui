import { vi } from 'vitest';
import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GogChartSeriesComponent } from './chart-series.component';
import {
  type GogChartColor,
  type GogChartPoint,
  type GogChartSeriesType,
  type GogChartType,
} from './chart-types';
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
      [type]="type()"
      [smooth]="smooth()"
      [data]="data()"
      [stacked]="stacked()"
      [horizontal]="horizontal()"
      [loading]="loading()"
      [categoryColor]="byRow() ? 'color' : null"
      (gogPointClick)="points.push($event)"
    >
      <gog-chart-series value="passed" label="Passed" />
      @if (both()) {
        <gog-chart-series
          value="failed"
          label="Failed"
          color="danger"
          [type]="second()"
          [dashed]="dashed()"
        />
      }
    </gog-chart>
  `,
})
class Host {
  readonly type = signal<GogChartType>('bar');
  readonly second = signal<GogChartSeriesType | undefined>(undefined);
  readonly smooth = signal(false);
  readonly dashed = signal(false);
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
      ...{ left: 0, top: 0, width: 300, height: 300, bottom: 300, right: 300 },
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
    // The skeleton's height is an inline style, so a class cannot set it: '100%' of a host with no height was 0.
    const placeholder = all('gog-skeleton');
    expect(placeholder).toHaveLength(1);
    expect((placeholder[0] as HTMLElement).style.height).toBe('var(--gog-chart-height)');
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

  describe('lines and areas', () => {
    const paths = (kind: string): string[] =>
      all(`.gog-chart-lines__${kind}`).map((path) => path.getAttribute('d')!);

    beforeEach(async () => {
      fixture.componentInstance.type.set('line');
      await fixture.whenStable();
    });

    it('draws a line for each series, broken at a gap, with a dot for a value alone', () => {
      expect(all('.gog-chart-bars__bar')).toHaveLength(0);
      const [passed, failed] = paths('line');
      expect(passed.match(/[ML]/g)!.join('')).toBe('MLL');
      expect(failed).toBe('');
      expect(all('gog-chart-lines .gog-chart-dot.gog-chart-ink--danger')).toHaveLength(2);
      expect(paths('area')).toHaveLength(0);
    });

    it('fills down to zero as an area, and curves when asked', async () => {
      fixture.componentInstance.type.set('area');
      fixture.componentInstance.smooth.set(true);
      await fixture.whenStable();
      expect(paths('area')).toHaveLength(1);
      expect(paths('area')[0]).toMatch(/^M.*C.*Z$/);
      expect(texts('.gog-chart__value')[0]).toBe('0');
    });

    it('lets a series be a line over bars, dashed, with the key to match', async () => {
      fixture.componentInstance.type.set('bar');
      fixture.componentInstance.second.set('line');
      fixture.componentInstance.dashed.set(true);
      await fixture.whenStable();
      expect(all('.gog-chart-bars__bar')).toHaveLength(3);
      expect(all('.gog-chart-lines__line--dashed')).toHaveLength(1);
      expect(all('.gog-chart-lines__edge')).toHaveLength(1);
      expect(all('.gog-chart__legend .gog-chart__key--dashed')).toHaveLength(1);
    });

    it('never lies down', async () => {
      fixture.componentInstance.horizontal.set(true);
      await fixture.whenStable();
      expect(root().classList).not.toContain('gog-chart--horizontal');
    });

    it('marks the values of the row under the pointer, and a press takes the nearest line', async () => {
      await move(20);
      expect(all('.gog-chart__plot > .gog-chart-dot')).toHaveLength(2);
      fixture.componentInstance.data.set([
        { testName: 'a', passed: 100, failed: 0 },
        { testName: 'b', passed: 50, failed: 0 },
      ]);
      await fixture.whenStable();
      const click = (y: number): boolean =>
        plot().dispatchEvent(new MouseEvent('click', { clientX: 20, clientY: y, bubbles: true }));
      click(150);
      expect(fixture.componentInstance.points).toEqual([]);
      click(10);
      click(290);
      expect(fixture.componentInstance.points.map(({ series }) => series)).toEqual([
        'Passed',
        'Failed',
      ]);
    });
  });

  describe('round', () => {
    const slices = (): HTMLElement[] => all('.gog-chart-slices__slice');

    beforeEach(async () => {
      fixture.componentInstance.type.set('doughnut');
      fixture.componentInstance.both.set(false);
      fixture.componentInstance.data.set([
        { testName: 'Safety', passed: 30, failed: 3, color: 'warning' },
        { testName: 'First aid', passed: null, failed: 1 },
        { testName: 'Fire', passed: 10, failed: 5 },
      ]);
      await fixture.whenStable();
    });

    it('draws a slice for each value there is, with the total in the hole', () => {
      expect(slices().map((slice) => slice.dataset['row'])).toEqual(['0', '2']);
      expect(texts('.gog-chart__total')).toEqual(['40 Passed']);
      expect(all('.gog-chart__values, .gog-chart__categories, .gog-chart__line')).toHaveLength(0);
    });

    it('lists the parts with values and shares, and keeps every row in the table', async () => {
      expect(texts('.gog-chart__part')).toEqual(['Safety3075%', 'Fire1025%']);
      expect(all('tbody tr')).toHaveLength(3);
      fixture.componentInstance.byRow.set(true);
      await fixture.whenStable();
      expect(slices()[0].classList).toContain('gog-chart-ink--warning');
      expect(slices()[1].classList).toContain('gog-chart-ink--2');
    });

    it('has no hole as a pie, and no total', async () => {
      fixture.componentInstance.type.set('pie');
      await fixture.whenStable();
      expect(all('.gog-chart__total')).toHaveLength(0);
      expect(slices()[0].getAttribute('d')).toContain('L50 50Z');
    });

    it('shows and emits the slice that is pressed', async () => {
      const init = { clientX: 5, clientY: 5, bubbles: true };
      slices()[1].dispatchEvent(new MouseEvent('pointermove', init));
      await fixture.whenStable();
      expect(texts('.gog-chart__total')).toEqual(['10 Fire, 25%']);
      expect(all('.gog-chart__tooltip')).toHaveLength(0);
      fixture.componentInstance.type.set('pie');
      await fixture.whenStable();
      expect(texts('.gog-chart__tooltip')).toEqual(['Fire1025%']);
      slices()[1].dispatchEvent(new MouseEvent('click', init));
      plot().dispatchEvent(new MouseEvent('click', init));
      expect(fixture.componentInstance.points.map(({ index, value }) => [index, value])).toEqual([
        [2, 10],
      ]);
    });

    it('goes over the rows with every arrow, and says the share', async () => {
      plot().focus();
      await press('ArrowDown');
      expect(plot().getAttribute('aria-valuetext')).toBe('First aid: Not specified');
      await press('ArrowRight');
      expect(plot().getAttribute('aria-valuetext')).toBe('Fire: 10, 25%');
      expect(all('.gog-chart-slices__slice--active')).toHaveLength(1);
      await press('ArrowUp');
      expect(plot().getAttribute('aria-valuenow')).toBe('2');
    });

    it('is empty when there is nothing to have a part of', async () => {
      fixture.componentInstance.data.set([{ testName: 'Safety', passed: 0, failed: 0 }]);
      await fixture.whenStable();
      expect(texts('.gog-chart__empty')).toEqual(['No data']);
    });
  });

  describe('polar and radar', () => {
    beforeEach(async () => {
      fixture.componentInstance.data.set([
        { testName: 'North', passed: 100, failed: 50 },
        { testName: 'East', passed: 25, failed: 50 },
        { testName: 'South', passed: 50, failed: null },
        { testName: 'West', passed: null, failed: 100 },
      ]);
      fixture.componentInstance.type.set('polar');
      await fixture.whenStable();
    });

    it('keeps a place for every row of a polar chart, with no shares and no total', () => {
      expect(all('.gog-chart-slices__slice')).toHaveLength(4);
      expect(texts('.gog-chart__part')).toEqual([
        'North100',
        'East25',
        'South50',
        'WestNot specified',
      ]);
      expect(all('.gog-chart__total')).toHaveLength(0);
    });

    it('finds a slice by its turn, however small', async () => {
      await move(270, 160);
      expect(texts('.gog-chart__tooltip-title')).toEqual(['East']);
      await move(2, 2);
      expect(all('.gog-chart__tooltip')).toHaveLength(0);
    });

    it('draws a side for each row and a shape for each series of a radar', async () => {
      fixture.componentInstance.type.set('radar');
      await fixture.whenStable();
      expect(texts('.gog-chart__name')).toEqual(['North', 'East', 'South', 'West']);
      expect(texts('.gog-chart__ring')).toEqual(['20', '40', '60', '80', '100']);
      expect(all('.gog-chart-radar__line')).toHaveLength(2);
      expect(all('.gog-chart__values, .gog-chart__categories, .gog-chart__parts')).toHaveLength(0);
      // Both have a gap, so neither is filled.
      expect(all('.gog-chart-radar__area')).toHaveLength(0);
      expect(texts('.gog-chart__legend-item')).toEqual(['Passed', 'Failed']);
    });

    it('fills a whole shape, unless its series is a line', async () => {
      fixture.componentInstance.type.set('radar');
      fixture.componentInstance.data.set(TESTS.map((test) => ({ ...test, failed: 4 })));
      await fixture.whenStable();
      expect(all('.gog-chart-radar__area')).toHaveLength(2);
      fixture.componentInstance.second.set('line');
      await fixture.whenStable();
      expect(all('.gog-chart-radar__area')).toHaveLength(1);
    });

    it('takes the nearest side of a radar, and the nearest corner for a press', async () => {
      fixture.componentInstance.type.set('radar');
      await fixture.whenStable();
      await move(200, 140);
      expect(texts('.gog-chart__tooltip-title')).toEqual(['East']);
      expect(all('.gog-chart-radar__side')).toHaveLength(1);
      // The corner of `failed`, half of the way along the side to the right.
      const init = { clientX: 202, clientY: 150, bubbles: true };
      plot().dispatchEvent(new MouseEvent('click', init));
      expect(fixture.componentInstance.points.map(({ series, value }) => [series, value])).toEqual([
        ['Failed', 50],
      ]);
    });
  });
});
