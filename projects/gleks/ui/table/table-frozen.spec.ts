import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { GogColumn } from './column';
import type { GogColumnFrozen } from './frozen-columns';
import { GogTableComponent } from './table.component';

@Component({
  imports: [GogTableComponent, GogColumn],
  template: `
    <gog-table
      [value]="rows"
      [columnOrder]="order()"
      [showHeader]="titles()"
      showColumnFilters
      selectionMode="multiple"
    >
      <gog-column field="name" header="Name" />
      <gog-column field="act" header="Act" [frozen]="act()" cellClass="own" />
      <gog-column field="team" header="Team" />
      <gog-column field="no" header="No" [frozen]="no()" />
    </gog-table>
  `,
})
class Host {
  readonly rows = [
    { name: 'a', act: 'b', team: 'c', no: 'd' },
    { name: 'e', act: 'f', team: 'g', no: 'h' },
  ];
  readonly order = signal<readonly string[]>([]);
  readonly titles = signal(true);
  readonly act = signal<GogColumnFrozen>('end');
  readonly no = signal<GogColumnFrozen>('start');
}

describe('gog-table — frozen columns', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  let room = 1000;
  const all = (selector: string) =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(selector));
  const texts = (selector: string) => all(selector).map((cell) => cell.textContent?.trim());
  const held = (row: string) =>
    Array.from(all(row)[0].children).map((cell) => {
      const { insetInlineStart, insetInlineEnd } = (cell as HTMLElement).style;
      if (!cell.classList.contains('gog-table__cell--frozen')) return null;
      return insetInlineStart ? `start ${insetInlineStart}` : `end ${insetInlineEnd}`;
    });
  const viewport = () => all('.gog-scroll__viewport')[0];

  beforeEach(async () => {
    room = 1000;
    // jsdom lays nothing out: every cell is 100 wide.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 100, 40),
    );
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(() => room);
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(1600);
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    await fixture.whenStable();
  });
  afterEach(() => vi.restoreAllMocks());

  // The checkbox and the row number, then the columns.
  const HELD = ['start 0px', 'start 100px', 'start 200px', null, null, 'end 0px'];

  it('draws a frozen column at its edge, and the order asked for within the parts', async () => {
    expect(texts('.gog-table__title-row th').slice(2)).toEqual(['No', 'Name', 'Team', 'Act']);
    host.order.set(['team', 'act', 'name', 'no']);
    await fixture.whenStable();
    expect(texts('.gog-table__title-row th').slice(2)).toEqual(['No', 'Team', 'Name', 'Act']);
  });

  it('holds the titles, the filters and the cells, and the table’s own columns with the first', () => {
    expect(held('.gog-table__title-row')).toEqual(HELD);
    expect(held('.gog-table__filter-row')).toEqual(HELD);
    expect(held('.gog-table__row')).toEqual(HELD);
  });

  it('keeps the class of a cell', () => {
    expect(all('.gog-table__cell--frozen.own')).toHaveLength(2);
  });

  it('leaves the table’s own columns alone with nothing held at the start', async () => {
    host.no.set(false);
    await fixture.whenStable();
    expect(held('.gog-table__row')).toEqual([null, null, null, null, null, 'end 0px']);
  });

  it('measures the first row where there are no titles', async () => {
    host.titles.set(false);
    await fixture.whenStable();
    expect(held('.gog-table__row')).toEqual(HELD);
  });

  it('keeps what takes the focus from under the held columns', async () => {
    expect(viewport().style.scrollPaddingInline).toBe('300px 100px');
    host.no.set(false);
    host.act.set(false);
    await fixture.whenStable();
    expect(viewport().style.scrollPaddingInline).toBe('');
    expect(all('.gog-table__cell--frozen')).toHaveLength(0);
  });

  it('holds nothing in a narrow table', async () => {
    room = 700;
    host.act.set(false);
    await fixture.whenStable();
    expect(held('.gog-table__row')).toEqual([
      'start 0px',
      'start 100px',
      'start 200px',
      null,
      null,
      null,
    ]);
    host.act.set('end');
    await fixture.whenStable();
    expect(all('.gog-table__cell--frozen')).toHaveLength(0);
  });

  it('marks the side something has gone under', async () => {
    const table = all('.gog-table')[0].classList;
    const under = () => [
      table.contains('gog-table--under-start'),
      table.contains('gog-table--under-end'),
    ];
    expect(under()).toEqual([false, true]);
    for (const [scrollLeft, expected] of [
      [300, [true, true]],
      [600, [true, false]],
      [-300, [true, true]],
    ] as const) {
      viewport().scrollLeft = scrollLeft;
      viewport().dispatchEvent(new Event('scroll'));
      await new Promise((resolve) => requestAnimationFrame(resolve));
      await fixture.whenStable();
      expect(under()).toEqual(expected);
    }
  });
});
