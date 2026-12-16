import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { GogColumn } from './column';
import { filterRows } from './row-filter';
import { GogTableComponent } from './table.component';

describe('filterRows', () => {
  const rows = [
    { name: 'Ada', age: 36, client: { phone: '+380 44' }, tags: ['new', 'vip'] },
    { name: null, age: 41, client: { phone: '+48 22' }, tags: [] },
  ];

  it('matches part of any field, ignoring case and outer spaces', () => {
    expect(filterRows(rows, '  aD ', ['name'])).toEqual([rows[0]]);
    expect(filterRows(rows, '41', ['name', 'age'])).toEqual([rows[1]]);
    expect(filterRows(rows, '+48', ['client.phone'])).toEqual([rows[1]]);
    expect(filterRows(rows, 'vip', ['tags'])).toEqual([rows[0]]);
    expect(filterRows(rows, ' ', ['name'])).toEqual(rows);
  });

  it('finds neither an object nor a missing value by what they would print', () => {
    expect(filterRows(rows, 'object', ['client'])).toEqual([]);
    expect(filterRows(rows, 'null', ['name'])).toEqual([]);
  });
});

@Component({
  imports: [GogTableComponent, GogColumn],
  template: `
    <gog-table
      [value]="rows"
      [filter]="filter()"
      [filterFields]="['note']"
      [lazy]="lazy()"
      [totalRecords]="5"
      [pageSize]="2"
      [showTotal]="true"
      [showRowNumbers]="false"
      (gogPageChange)="pages.push($event)"
    >
      <gog-column field="name" header="Name" />
      <gog-column field="team" header="Team" [filterable]="false" />
    </gog-table>
  `,
})
class Host {
  readonly rows = [
    { name: 'a1', team: 'red', note: 'x' },
    { name: 'a2', team: 'red', note: 'y' },
    { name: 'b1', team: 'red', note: 'x' },
    { name: 'b2', team: 'red', note: 'y' },
    { name: 'a3', team: 'red', note: 'x' },
  ];
  readonly filter = signal('');
  readonly lazy = signal(false);
  readonly pages: number[] = [];
}

describe('gog-table — filter', () => {
  let fixture: ComponentFixture<Host>;
  let root: HTMLElement;
  const names = () =>
    Array.from(root.querySelectorAll('tbody tr td:first-child')).map((td) =>
      td.textContent?.trim(),
    );
  const search = async (text: string) => {
    fixture.componentInstance.filter.set(text);
    await fixture.whenStable();
  };

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    root = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('filters, counts what it found and returns to the first page', async () => {
    Array.from(root.querySelectorAll<HTMLElement>('gog-paginator button'))
      .find((b) => b.textContent?.trim() === '2')!
      .click();
    await fixture.whenStable();
    expect(names()).toEqual(['b1', 'b2']);

    await search('A');
    expect(names()).toEqual(['a1', 'a2']);
    expect(root.querySelector('.gog-table__total')?.textContent).toContain('3');
    expect(fixture.componentInstance.pages).toEqual([2]);
  });

  it('skips a column that opts out and looks in a field with no column', async () => {
    await search('red');
    expect(names()).toEqual(['No data']);
    await search('y');
    expect(names()).toEqual(['a2', 'b2']);
  });

  it('leaves a lazy table alone, and says so', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    fixture.componentInstance.lazy.set(true);
    await search('b2');
    expect(names().length).toBe(5);
    expect(warn.mock.calls.flat().join()).toContain('`filter` does nothing with `lazy`');
    warn.mockRestore();
  });
});
