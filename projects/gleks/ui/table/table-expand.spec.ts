import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import {
  GogColumn,
  GogColumnFilterDirective,
  GogRowDetailDirective,
  GogTableEmptyDirective,
} from './column';
import { GogTableComponent, type GogTableExpandMode } from './table.component';

interface Order {
  id: number;
  lines: { name: string }[];
}

const orders = (): Order[] => [
  { id: 1, lines: [{ name: 'pen' }] },
  { id: 2, lines: [] },
  { id: 3, lines: [{ name: 'ink' }] },
];

@Component({
  imports: [
    GogTableComponent,
    GogColumn,
    GogColumnFilterDirective,
    GogRowDetailDirective,
    GogTableEmptyDirective,
  ],
  template: `
    <gog-table
      id="outer"
      [value]="rows()"
      dataKey="id"
      [pageSize]="pageSize()"
      [expandMode]="mode()"
      [rowExpandable]="expandable()"
      [virtualize]="virtualize()"
      maxHeight="300px"
      [striped]="true"
      [(expandedRows)]="open"
      (gogRowClick)="clicks = clicks + 1"
    >
      <gog-column field="id" header="Order" />
      @if (detail()) {
        <ng-template gogRowDetail [gogRowDetailTypeOf]="rows()" let-order let-index="index">
          <p class="probe">{{ index }}: {{ order.lines.length }}</p>
          <gog-table class="inner" [value]="order.lines" showColumnFilters>
            <gog-column field="name" header="Line">
              <ng-template gogColumnFilter>filter</ng-template>
            </gog-column>
            <ng-template gogTableEmpty>inner empty</ng-template>
          </gog-table>
        </ng-template>
      }
    </gog-table>
  `,
})
class Host {
  readonly rows = signal(orders());
  readonly pageSize = signal(0);
  readonly mode = signal<GogTableExpandMode>('multiple');
  readonly expandable = signal<((row: Order) => boolean) | undefined>(undefined);
  readonly virtualize = signal(false);
  readonly detail = signal(true);
  readonly open = signal<Order[]>([]);
  clicks = 0;
}

describe('gog-table — row detail', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  const all = (selector: string) =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(selector));
  const buttons = () => all('.gog-table__expand-button');
  const details = () => all('.probe').map((el) => el.textContent);
  const press = async (index: number) => {
    buttons()[index].click();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('opens and closes a row under itself, and that is not a press on the row', async () => {
    expect(buttons().map((b) => b.getAttribute('aria-expanded'))).toEqual([
      'false',
      'false',
      'false',
    ]);
    await press(2);
    await press(0);
    expect(details()).toEqual(['0: 1', '2: 1']);
    expect(host.open().map((row) => row.id)).toEqual([3, 1]);
    expect(all('#outer .gog-table__detail')[0].getAttribute('colspan')).toBe('3');
    expect(buttons()[0].getAttribute('aria-label')).toBe('Row details');

    await press(0);
    expect(details()).toEqual(['2: 1']);
    expect(host.clicks).toBe(0);
  });

  it('keeps one row open in single mode', async () => {
    host.mode.set('single');
    await fixture.whenStable();
    await press(0);
    await press(2);
    expect(host.open().map((row) => row.id)).toEqual([3]);
    await press(2);
    expect(host.open()).toEqual([]);
  });

  it('gives no button to a row with nothing to open, and does not open it', async () => {
    host.expandable.set((row) => row.lines.length > 0);
    host.open.set([host.rows()[1]]);
    await fixture.whenStable();
    expect(buttons().length).toBe(2);
    expect(details()).toEqual([]);
  });

  it('keeps rows open through a refetch and on another page', async () => {
    host.open.set([host.rows()[0]]);
    host.rows.set(orders());
    await fixture.whenStable();
    expect(details()).toEqual(['0: 1']);

    host.pageSize.set(1);
    await fixture.whenStable();
    all('.gog-paginator button, gog-paginator button')
      .find((b) => b.textContent?.trim() === '2')!
      .click();
    await fixture.whenStable();
    expect(details()).toEqual([]);
    await press(0);
    expect(host.open().map((row) => row.id)).toEqual([1, 2]);
  });

  it('adds nothing without the template', async () => {
    host.detail.set(false);
    host.open.set([host.rows()[0]]);
    await fixture.whenStable();
    expect(buttons().length).toBe(0);
    expect(all('.gog-table__th--expand, .gog-table__detail').length).toBe(0);
  });

  it('does not take the templates of a table inside the detail', async () => {
    await press(0);
    expect(all('.gog-table__filter-row').length).toBe(1);
    host.rows.set([]);
    await fixture.whenStable();
    expect(all('#outer .gog-table__empty')[0].textContent?.trim()).toBe('No data');
  });

  it('turns windowing off and says why', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    host.virtualize.set(true);
    await fixture.whenStable();
    expect(warn.mock.calls.flat().join()).toContain('gogRowDetail');
    expect(all('#outer > div table')[0].getAttribute('aria-rowcount')).toBeNull();
    warn.mockRestore();
  });
});
