import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { GogColumn, GogRowDetailDirective } from './column';
import { GogTableComponent } from './table.component';

interface Order {
  id: string;
  lines: { name: string }[];
}

const ORDERS: Order[] = ['c', 'a', 'b'].map((id) => ({ id, lines: [{ name: `${id}-line` }] }));

@Component({
  imports: [GogTableComponent, GogColumn, GogRowDetailDirective],
  template: `
    <gog-table
      #outer
      class="outer"
      [value]="orders"
      [sort]="{ field: 'id', direction: 'asc' }"
      [pageSize]="2"
      [expandedRows]="[orders[0], orders[1]]"
    >
      <gog-column field="id" header="Order" />
      <ng-template gogRowDetail [gogRowDetailTypeOf]="orders" let-order>
        <p class="detail">detail</p>
        <gog-table #inner class="inner" [value]="order.lines">
          <gog-column field="name" header="Line" />
        </gog-table>
      </ng-template>
    </gog-table>
  `,
})
class Host {
  readonly orders = ORDERS;
}

describe('gog-table — rowOf', () => {
  it('finds the row from a cell, its detail and a table in it, on the page as sorted', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const table = fixture.debugElement.query((el) => el.classes['outer'])
      .componentInstance as GogTableComponent<Order>;
    const inner = fixture.debugElement.query((el) => el.classes['inner'])
      .componentInstance as GogTableComponent<{ name: string }>;
    // Detached on purpose: a template passes it on as a value.
    const { rowOf } = table;

    const cells = root.querySelectorAll('.outer tr.gog-table__row > td:last-child');
    expect(rowOf(cells[0])?.id).toBe('a');
    expect(rowOf(root.querySelector('.detail')!)?.id).toBe('a');

    const line = root.querySelector('.inner .gog-table__row td')!;
    expect(rowOf(line)?.id).toBe('a');
    expect(inner.rowOf(line)?.name).toBe('a-line');

    expect(rowOf(root.querySelector('th')!)).toBeNull();
    expect(rowOf(root.querySelector('gog-paginator')!)).toBeNull();
    expect(inner.rowOf(cells[0])).toBeNull();
    expect(rowOf(document.body)).toBeNull();
  });
});
