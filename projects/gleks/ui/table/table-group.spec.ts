import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { GogColumn, GogRowDetailDirective, GogRowGroupDirective } from './column';
import { groupRows, runsOf } from './row-groups';
import { GogTableComponent, type GogTableGroupDisplay } from './table.component';

interface Person {
  name: string;
  team: string | null;
}

const PEOPLE: Person[] = [
  { name: 'Mila', team: 'web' },
  { name: 'Ines', team: 'data' },
  { name: 'Ada', team: 'web' },
  { name: 'Teo', team: null },
  { name: 'Oskar', team: 'web' },
];

describe('row groups', () => {
  it('puts a group together where the data first mentions it, dates by their time', () => {
    const rows = [1, 2, 1].map((day, id) => ({ id, on: new Date(2026, 0, day) }));
    expect([...groupRows(rows, 'on', rows).values()].flat().map((row) => row.id)).toEqual([
      0, 2, 1,
    ]);
  });

  it('finds runs of neighbours and says which one ends the page', () => {
    const runs = runsOf([{ t: 'a' }, { t: 'a' }, { t: 'b' }, { t: 'a' }], 't', null);
    expect([...runs].map(([start, run]) => [start, run.value, run.size, run.last])).toEqual([
      [0, 'a', 2, false],
      [2, 'b', 1, false],
      [3, 'a', 1, true],
    ]);
    expect(runsOf([], 't', null).size).toBe(0);
  });
});

@Component({
  imports: [GogTableComponent, GogColumn, GogRowDetailDirective, GogRowGroupDirective],
  template: `
    <gog-table
      #table
      [value]="people"
      [groupBy]="groupBy()"
      [groupDisplay]="display()"
      [pageSize]="pageSize()"
      [lazy]="lazy()"
      [virtualize]="virtualize()"
      maxHeight="200px"
      selectionMode="multiple"
      [showSelectionColumn]="false"
      [selection]="[people[2]]"
      [showRowNumbers]="false"
      (gogRowClick)="clicked.push($event.row.name)"
    >
      <gog-column field="team" header="Team" [sortable]="true" />
      <gog-column field="name" header="Name" [sortable]="true" />
      @if (template()) {
        <ng-template gogRowGroup [gogRowGroupTypeOf]="people" let-team let-rows="rows">
          {{ team }} has {{ rows.length }}, from {{ rows[0].name }}
        </ng-template>
      }
      @if (detail()) {
        <ng-template gogRowDetail>detail</ng-template>
      }
    </gog-table>
  `,
})
class Host {
  readonly people = PEOPLE;
  readonly groupBy = signal('team');
  readonly display = signal<GogTableGroupDisplay>('heading');
  readonly pageSize = signal(0);
  readonly lazy = signal(false);
  readonly virtualize = signal(false);
  readonly template = signal(false);
  readonly detail = signal(false);
  readonly clicked: string[] = [];
}

describe('gog-table — groupBy', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  let root: HTMLElement;
  const text = (el: Element) => el.textContent?.replace(/\s+/g, ' ').trim();
  const body = () =>
    Array.from(root.querySelectorAll('tbody tr')).map((tr) =>
      tr.matches('.gog-table__group-row')
        ? `# ${text(tr)}`
        : Array.from(tr.children)
            .map((td) => text(td))
            .join(' '),
    );
  const settle = () => fixture.whenStable();
  const sortBy = async (index: number) => {
    root.querySelectorAll<HTMLElement>('.gog-table__sort-button')[index].click();
    await settle();
  };

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    root = fixture.nativeElement;
    await settle();
  });

  it('heads each group, in the order the data mentions them', () => {
    expect(body()).toEqual([
      '# web',
      'web Mila',
      'Selected, web Ada',
      'web Oskar',
      '# data',
      'data Ines',
      '# -',
      '- Teo',
    ]);
    const heading = root.querySelector('.gog-table__group')!;
    expect(heading.getAttribute('scope')).toBe('colgroup');
    expect(heading.getAttribute('colspan')).toBe('2');
  });

  it('sorts inside the groups, and the groups by their own column', async () => {
    await sortBy(1);
    expect(body().slice(0, 4)).toEqual(['# web', 'Selected, web Ada', 'web Mila', 'web Oskar']);
    await sortBy(0);
    expect(body().filter((row) => row.startsWith('#'))).toEqual(['# data', '# web', '# -']);
  });

  it('counts rows for a page, heads a group again on the next, and gives the template all of it', async () => {
    host.pageSize.set(2);
    host.template.set(true);
    await settle();
    expect(body()).toEqual(['# web has 3, from Mila', 'web Mila', 'Selected, web Ada']);
    Array.from(root.querySelectorAll<HTMLElement>('gog-paginator button'))
      .find((b) => text(b) === '2')!
      .click();
    await settle();
    expect(body()).toEqual([
      '# web has 3, from Mila',
      'web Oskar',
      '# data has 1, from Ines',
      'data Ines',
    ]);
  });

  it('leaves a lazy page in its order and joins neighbours only', async () => {
    host.lazy.set(true);
    await settle();
    expect(body().filter((row) => row.startsWith('#')).length).toBe(5);
  });

  it('spans one cell over the group, which is no one row’s to press', async () => {
    host.display.set('span');
    await settle();
    expect(body()).toEqual(['web Mila', 'Selected, Ada', 'Oskar', 'data Ines', '- Teo']);
    const cells = Array.from(root.querySelectorAll<HTMLElement>('.gog-table__td--group'));
    expect(cells.map((cell) => cell.getAttribute('rowspan'))).toEqual(['3', '1', '1']);
    expect(cells.map((cell) => cell.matches('.gog-table__td--group-last'))).toEqual([
      false,
      false,
      true,
    ]);

    const table = fixture.debugElement.children[0].componentInstance as GogTableComponent<Person>;
    const name = root.querySelector<HTMLElement>('.gog-table__row td:last-child')!;
    cells[0].click();
    expect(host.clicked).toEqual([]);
    expect(table.rowOf(cells[0])).toBeNull();
    name.click();
    expect(host.clicked).toEqual(['Mila']);
    expect(table.rowOf(name)?.name).toBe('Mila');
  });

  it('falls back to headings where a cell cannot span, and says why', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    host.display.set('span');
    host.detail.set(true);
    await settle();
    expect(root.querySelectorAll('.gog-table__group-row').length).toBe(3);
    expect(warn.mock.calls.flat().join()).toContain('gogRowDetail');

    host.detail.set(false);
    host.groupBy.set('name.length');
    await settle();
    expect(root.querySelectorAll('.gog-table__td--group').length).toBe(0);
    expect(warn.mock.calls.flat().join()).toContain('needs a column for "name.length"');
    warn.mockRestore();
  });

  it('turns windowing off and says why', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    host.virtualize.set(true);
    await settle();
    expect(warn.mock.calls.flat().join()).toContain('`virtualize` does not work with `groupBy`');
    expect(body().length).toBe(8);
    warn.mockRestore();
  });
});
