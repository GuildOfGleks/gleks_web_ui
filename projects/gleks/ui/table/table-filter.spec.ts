import { Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { GogColumn, GogColumnFilterDirective, type GogColumnFilterMatch } from './column';
import { columnMatcher, rowMatcher } from './row-filter';
import { GogTableComponent } from './table.component';

describe('rowMatcher', () => {
  const filterRows = <T>(list: readonly T[], text: string, fields: readonly string[]): T[] =>
    list.filter(rowMatcher(text, fields));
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

describe('columnMatcher', () => {
  const day = new Date(2026, 11, 22);
  const row = {
    name: ' Ada Byron',
    age: 36,
    tags: ['new', 'vip'],
    born: day,
    client: {},
    off: null,
  };
  const meets = (field: string, value: unknown, match: GogColumnFilterMatch = 'contains') =>
    columnMatcher<typeof row>([{ field, value, match }])(row);

  it('reads text the way the column says', () => {
    expect([meets('name', 'BYR'), meets('name', 'byr', 'startsWith')]).toEqual([true, false]);
    expect([meets('name', 'ada', 'startsWith'), meets('name', 'ada', 'equals')]).toEqual([
      true,
      false,
    ]);
    expect([meets('age', '3'), meets('age', '3', 'equals')]).toEqual([true, false]);
  });

  it('looks for a value as itself, and for any one of several', () => {
    expect([meets('age', 36), meets('age', 3)]).toEqual([true, false]);
    expect([meets('born', new Date(+day)), meets('born', new Date(0))]).toEqual([true, false]);
    expect([meets('age', [1, 36], 'equals'), meets('age', [1, 2], 'equals')]).toEqual([
      true,
      false,
    ]);
    expect([meets('tags', 'vip', 'equals'), meets('tags', 'old')]).toEqual([true, false]);
  });

  it('finds nothing in a missing value or an object, and leaves the rest to a function', () => {
    expect([meets('off', 'null'), meets('client', 'object'), meets('gone', 'x')]).toEqual([
      false,
      false,
      false,
    ]);
    expect(meets('age', 40, (age, max) => (age as number) < (max as number))).toBe(true);
  });
});

interface Person {
  id: number;
  name: string;
  team: string;
  city: string;
  children?: Person[];
}

@Component({
  imports: [GogTableComponent, GogColumn, GogColumnFilterDirective],
  template: `
    <gog-table
      #table
      dataKey="id"
      [value]="rows"
      [rowChildren]="nested() ? 'children' : null"
      [filter]="text()"
      [showColumnFilters]="shown()"
      [(columnFilters)]="filters"
      [lazy]="lazy()"
      [totalRecords]="4"
      [pageSize]="2"
      [showRowNumbers]="false"
      (gogPageChange)="pages.push($event)"
    >
      <gog-column field="name" header="Name" />
      <gog-column field="team" header="Team" filterMatch="equals">
        <ng-template gogColumnFilter let-value="value" let-set="set" let-size="size" let-header>
          <button class="red" [title]="size" (click)="set('red')">
            {{ header }}: {{ value ?? 'any' }}
          </button>
        </ng-template>
      </gog-column>
      <gog-column field="id" header="Id" [filterable]="false" />
      <gog-column field="note" header="Note" [filterMatch]="null" />
    </gog-table>
  `,
})
class ColumnHost {
  readonly table = viewChild.required<GogTableComponent<Person>>('table');
  readonly rows: Person[] = [
    { id: 1, name: 'Ada', team: 'red', city: 'Kyiv' },
    { id: 2, name: 'Bea', team: 'red', city: 'Lviv' },
    { id: 3, name: 'Dan', team: 'infrared', city: 'Kyiv' },
    {
      id: 4,
      name: 'Zed',
      team: 'red',
      city: 'Lviv',
      children: [{ id: 5, name: 'Ann', team: 'red', city: 'Kyiv' }],
    },
  ];
  readonly text = signal('');
  readonly shown = signal(true);
  readonly nested = signal(false);
  readonly lazy = signal(false);
  readonly filters = signal<Readonly<Record<string, unknown>>>({});
  readonly pages: number[] = [];
}

describe('gog-table — column filters', () => {
  let fixture: ComponentFixture<ColumnHost>;
  let host: ColumnHost;
  let root: HTMLElement;
  const names = () =>
    Array.from(root.querySelectorAll('tbody tr td:first-child')).map((td) =>
      td.textContent?.trim().replace(/^Level \d+,\s*/, ''),
    );
  const field = () => root.querySelector<HTMLInputElement>('.gog-table__filter-cell input')!;
  const type = async (text: string) => {
    field().value = text;
    field().dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };

  beforeEach(async () => {
    fixture = TestBed.createComponent(ColumnHost);
    host = fixture.componentInstance;
    root = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('shows a named field for each column that has one, and none when off', async () => {
    const cells = Array.from(root.querySelectorAll('.gog-table__filter-cell'));
    expect(cells.map((cell) => cell.querySelectorAll('input, .red').length)).toEqual([1, 1, 0, 0]);
    expect(field().getAttribute('aria-label')).toBe('Filter by Name');
    expect(root.querySelector<HTMLElement>('.red')!.title).toBe('sm');

    host.shown.set(false);
    await fixture.whenStable();
    expect(root.querySelector('.gog-table__filter-cell')).toBeNull();
  });

  it('filters by the column alone, together with the others and with the text', async () => {
    await type('d');
    expect(host.filters()).toEqual({ name: 'd' });
    expect(names()).toEqual(['Ada', 'Dan']);

    root.querySelector<HTMLElement>('.red')!.click();
    await fixture.whenStable();
    expect(names()).toEqual(['Ada', 'Zed']);
    expect(root.querySelector('.red')!.textContent?.trim()).toBe('Team: red');

    host.text.set('ze');
    await fixture.whenStable();
    expect(names()).toEqual(['Zed']);

    await type('');
    expect(host.filters()).toEqual({ team: 'red' });
  });

  it('filters nothing while its fields are hidden, and remembers what they held', async () => {
    await type('zed');
    host.shown.set(false);
    await fixture.whenStable();
    expect(names()).toEqual(['Ada', 'Bea']);
    host.shown.set(true);
    await fixture.whenStable();
    expect(names()).toEqual(['Zed']);
    expect(field().value).toBe('zed');
  });

  it('goes to the first page without a page event, and stays there for a blank', async () => {
    host.table().currentPage.set(2);
    await fixture.whenStable();
    expect(host.pages).toEqual([2]);
    await type(' ');
    expect(names()).toEqual(['Dan', 'Zed']);
    await type('a');
    expect(names()).toEqual(['Ada', 'Bea']);
    expect(host.pages).toEqual([2]);
  });

  it('is set and reset from code, by a field with no column too', async () => {
    host.table().setColumnFilter('city', 'lviv');
    await fixture.whenStable();
    expect(names()).toEqual(['Bea', 'Zed']);
    host.table().reset();
    await fixture.whenStable();
    expect(host.filters()).toEqual({});
    expect(names()).toEqual(['Ada', 'Bea']);
  });

  it('keeps the parents of what it finds in nested rows', async () => {
    host.nested.set(true);
    await type('ann');
    expect(names()).toEqual(['Zed', 'Ann']);
  });

  it('leaves a lazy table its rows, and only says what was asked', async () => {
    host.lazy.set(true);
    await type('zed');
    expect(names().length).toBe(4);
    expect(host.filters()).toEqual({ name: 'zed' });
  });

  it('says so when a template waits for a row that is off', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    host.shown.set(false);
    await fixture.whenStable();
    expect(warn.mock.calls.flat().join()).toContain('shows only with `showColumnFilters` on');
    warn.mockRestore();
  });
});
