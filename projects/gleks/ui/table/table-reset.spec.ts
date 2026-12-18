import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { GogColumn, GogTableComponent, type GogTableSortEvent } from './public-api';

@Component({
  imports: [GogTableComponent, GogColumn],
  template: `
    <input (input)="table.filter.set(text)" />
    <gog-table #table [value]="rows" [pageSize]="2" (gogSortChange)="sorts.push($event)">
      <gog-column field="name" header="Name" [sortable]="true" />
    </gog-table>
  `,
})
class Host {
  readonly rows = ['b', 'a', 'c', 'ab', 'ac'].map((name, id) => ({ id, name }));
  readonly sorts: GogTableSortEvent[] = [];
  text = 'a';
}

describe('GogTableComponent reset()', () => {
  it('takes back the search, the sort and the page', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const table = fixture.debugElement.query(By.directive(GogTableComponent))
      .componentInstance as GogTableComponent<{ id: number; name: string }>;
    const shown = () => table.visibleRows().map((row) => row.name);
    expect(shown()).toEqual(['b', 'a']);

    host.querySelector('input')!.dispatchEvent(new Event('input'));
    host.querySelector<HTMLElement>('.gog-table__sort-button')!.click();
    await fixture.whenStable();
    expect(shown()).toEqual(['a', 'ab']);
    table.currentPage.set(2);
    expect(shown()).toEqual(['ac']);

    table.reset();
    await fixture.whenStable();
    expect(shown()).toEqual(['b', 'a']);
    expect(table.filter()).toBe('');
    expect(fixture.componentInstance.sorts.length).toBe(2);
    table.reset();
    expect(fixture.componentInstance.sorts.length).toBe(2);
  });
});
