import { Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { provideGogConfig } from '@guildofgleks/ui/shared';

import { GogColumn, GogColumnBodyDirective } from './column';
import { GogTableComponent, type GogTableSelectionMode } from './table.component';

interface Unit {
  id: number;
  name: string;
  people: number;
  leaf?: boolean;
  children?: Unit[];
}

const units = (): Unit[] => [
  {
    id: 1,
    name: 'Sales',
    people: 30,
    children: [
      { id: 11, name: 'Retail', people: 20, children: [{ id: 111, name: 'North', people: 5 }] },
      { id: 12, name: 'Export', people: 10 },
    ],
  },
  { id: 2, name: 'Legal', people: 4 },
  { id: 3, name: 'Design', people: 12, children: [{ id: 31, name: 'Web', people: 12 }] },
];

@Component({
  imports: [GogTableComponent, GogColumn, GogColumnBodyDirective],
  template: `
    <gog-table
      [value]="rows()"
      [dataKey]="dataKey()"
      [rowChildren]="rowChildren()"
      [treeColumn]="treeColumn()"
      [(expandedKeys)]="open"
      [loadChildren]="loadChildren()"
      [filter]="filter()"
      [groupBy]="groupBy()"
      [virtualize]="virtualize()"
      [pageSize]="pageSize()"
      [showTotal]="true"
      [lazy]="lazy()"
      [totalRecords]="3"
      [selectionMode]="mode()"
      [selectionCascade]="cascade()"
      [(selection)]="selected"
      (gogRowClick)="clicks = clicks + 1"
      (gogLoadError)="errors.push($event.row.id)"
    >
      <gog-column field="people" header="People" [sortable]="true" />
      <gog-column field="name" header="Name">
        <ng-template gogColumnBody let-value="value"
          ><b>{{ value }}</b></ng-template
        >
      </gog-column>
    </gog-table>
  `,
})
class Host {
  readonly rows = signal(units());
  readonly dataKey = signal('id');
  readonly rowChildren = signal<string | null>('children');
  readonly treeColumn = signal('name');
  readonly open = signal<number[]>([]);
  readonly loadChildren = signal<((row: Unit) => Promise<Unit[]>) | null>(null);
  readonly filter = signal('');
  readonly groupBy = signal('');
  readonly virtualize = signal(false);
  readonly pageSize = signal(0);
  readonly lazy = signal(false);
  readonly mode = signal<GogTableSelectionMode>('none');
  readonly cascade = signal(false);
  readonly selected = signal<Unit[]>([]);
  readonly errors: number[] = [];
  readonly table = viewChild.required<GogTableComponent<Unit, number>>(GogTableComponent);
  clicks = 0;
}

describe('gog-table — nested rows', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  const all = (selector: string) =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(selector));
  const names = () => all('tbody b').map((el) => el.textContent);
  const rowNamed = (name: string) =>
    all('tbody .gog-table__row').find((row) => row.querySelector('b')?.textContent === name)!;
  const arrow = (name: string) =>
    rowNamed(name).querySelector<HTMLButtonElement>('.gog-table__branch-button');
  const press = async (element: HTMLElement) => {
    element.click();
    await fixture.whenStable();
  };
  const set = async (change: () => void) => {
    change();
    await fixture.whenStable();
  };
  const box = (name: string) => rowNamed(name).querySelector<HTMLInputElement>('input')!;
  const selectedIds = () =>
    host
      .selected()
      .map((row) => row.id)
      .sort((a, b) => a - b);

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('shows the top level, and a branch under its row, without pressing the row', async () => {
    expect(names()).toEqual(['Sales', 'Legal', 'Design']);
    expect(arrow('Legal')).toBeNull();
    expect(arrow('Sales')!.getAttribute('aria-expanded')).toBe('false');
    expect(arrow('Sales')!.getAttribute('aria-label')).toBe('Nested rows');

    await press(arrow('Sales')!);
    await press(arrow('Retail')!);
    expect(names()).toEqual(['Sales', 'Retail', 'North', 'Export', 'Legal', 'Design']);
    expect(host.open()).toEqual([1, 11]);
    expect(arrow('Sales')!.getAttribute('aria-expanded')).toBe('true');

    await press(arrow('Sales')!);
    expect(names()).toEqual(['Sales', 'Legal', 'Design']);
    expect(host.open()).toEqual([11]);
    expect(host.clicks).toBe(0);
  });

  it('puts the arrow and the indent in treeColumn, the first column without one', async () => {
    await press(arrow('Sales')!);
    const cells = () => Array.from(rowNamed('Retail').querySelectorAll<HTMLElement>('td'));
    const depth = (cell: HTMLElement) => cell.style.getPropertyValue('--gog-table-tree-depth');
    expect(cells().map(depth)).toEqual(['', '', '1']);
    expect(cells()[2].textContent).toContain('Level 2');
    expect(rowNamed('Sales').textContent).not.toContain('Level');

    await set(() => host.treeColumn.set(''));
    expect(cells().map(depth)).toEqual(['', '1', '']);
    expect(cells()[1].querySelector('.gog-table__branch-button')).not.toBeNull();
  });

  it('numbers and pages the top level, and a page never cuts a branch', async () => {
    await set(() => {
      host.pageSize.set(2);
      host.open.set([1, 3]);
    });
    const numbers = () => all('.gog-table__td--num').map((el) => el.textContent?.trim());
    expect(names()).toEqual(['Sales', 'Retail', 'Export', 'Legal']);
    expect(numbers()).toEqual(['1', '', '', '2']);
    expect(all('.gog-table__total')[0].textContent).toContain('3');

    await press(all('gog-paginator button').find((b) => b.textContent?.trim() === '2')!);
    expect(names()).toEqual(['Design', 'Web']);
    expect(numbers()).toEqual(['3', '']);
  });

  it('sorts within each level, and leaves the data alone', async () => {
    host.open.set([1]);
    await press(all('.gog-table__sort-button')[0]);
    expect(names()).toEqual(['Legal', 'Design', 'Sales', 'Export', 'Retail']);
    expect(host.rows()[0].children!.map((row) => row.name)).toEqual(['Retail', 'Export']);
  });

  it('finds a nested row with its parents, and forgets what was opened meanwhile', async () => {
    await set(() => host.filter.set('north'));
    expect(names()).toEqual(['Sales', 'Retail', 'North']);
    await press(arrow('Retail')!);
    expect(names()).toEqual(['Sales', 'Retail']);
    expect(host.open()).toEqual([]);

    await set(() => host.filter.set('sales'));
    expect(names()).toEqual(['Sales']);
    await press(arrow('Sales')!);
    expect(names()).toEqual(['Sales', 'Retail', 'Export']);

    await set(() => host.filter.set(''));
    expect(names()).toEqual(['Sales', 'Legal', 'Design']);
    await set(() => host.filter.set('nothing like it'));
    expect(all('.gog-table__empty').length).toBe(1);
  });

  it('opens and closes everything, and rowOf finds a nested row', async () => {
    await set(() => host.table().expandAll());
    expect(names().length).toBe(7);
    expect(host.table().rowOf(rowNamed('North').querySelector('b')!)?.id).toBe(111);
    await set(() => host.table().collapseAll());
    expect(names().length).toBe(3);
  });

  it('selects each row by itself without selectionCascade', async () => {
    await set(() => {
      host.mode.set('multiple');
      host.open.set([1]);
    });
    await press(box('Sales'));
    expect(selectedIds()).toEqual([1]);
    expect(box('Retail').checked).toBe(false);
  });

  it('ties a parent to its children with selectionCascade', async () => {
    await set(() => {
      host.mode.set('multiple');
      host.cascade.set(true);
      host.open.set([1]);
    });
    await press(box('Sales'));
    expect(selectedIds()).toEqual([1, 11, 12, 111]);
    expect(box('Export').checked).toBe(true);

    await press(box('Export'));
    expect(selectedIds()).toEqual([11, 111]);
    expect(box('Sales').checked).toBe(false);
    expect(box('Sales').indeterminate).toBe(true);
    expect(all('thead input')[0]).toHaveProperty('indeterminate', true);

    await press(all('thead input')[0]);
    expect(selectedIds()).toEqual([1, 2, 3, 11, 12, 31, 111]);
    await press(all('thead input')[0]);
    expect(selectedIds()).toEqual([]);
  });

  it('flips only what a filter leaves, and keeps selected rows it does not hold', async () => {
    await set(() => {
      host.mode.set('multiple');
      host.cascade.set(true);
      host.selected.set([{ id: 99, name: 'Elsewhere', people: 1 }]);
      host.filter.set('north');
    });
    await press(box('Sales'));
    expect(selectedIds()).toEqual([11, 99, 111]);
  });

  it('fetches a branch once, when it is opened', async () => {
    const load = vi.fn((row: Unit) =>
      Promise.resolve([{ id: row.id * 10, name: `Under ${row.name}`, people: 1, leaf: true }]),
    );
    await set(() => {
      host.rowChildren.set(null);
      host.rows.set([
        { id: 1, name: 'A', people: 1 },
        { id: 2, name: 'B', people: 1, leaf: true },
      ]);
      host.loadChildren.set(load);
    });
    expect(arrow('B')).toBeNull();
    expect(load).not.toHaveBeenCalled();

    await press(arrow('A')!);
    await press(arrow('A')!);
    await press(arrow('A')!);
    expect(names()).toEqual(['A', 'Under A', 'B']);
    expect(arrow('Under A')).toBeNull();
    expect(load).toHaveBeenCalledTimes(1);

    await set(() => host.table().reloadChildren(1));
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('says it is fetching, and closes a row whose fetch failed', async () => {
    let fail = (): void => undefined;
    await set(() => {
      host.rows.set([{ id: 1, name: 'A', people: 1 }]);
      host.loadChildren.set(() => new Promise((_, reject) => (fail = () => reject(new Error()))));
    });
    await press(arrow('A')!);
    expect(arrow('A')!.getAttribute('aria-busy')).toBe('true');
    fail();
    // The rejection is a microtask away, and the render comes after it.
    await Promise.resolve();
    await fixture.whenStable();
    expect(host.open()).toEqual([]);
    expect(host.errors).toEqual([1]);
    expect(arrow('A')!.getAttribute('aria-busy')).toBeNull();
  });

  it('leaves the order of nested rows to the server under lazy', async () => {
    await set(() => {
      host.lazy.set(true);
      host.open.set([1]);
    });
    await press(all('.gog-table__sort-button')[0]);
    expect(names()).toEqual(['Sales', 'Retail', 'Export', 'Legal', 'Design']);
  });

  it('warns about what it does not work with, and keeps the tree', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await set(() => {
      host.groupBy.set('people');
      host.virtualize.set(true);
    });
    const said = warn.mock.calls.flat().join();
    expect(said).toContain('`groupBy` does nothing');
    expect(said).toContain('nested rows yet');
    expect(all('.gog-table__group').length).toBe(0);
    expect(arrow('Sales')).not.toBeNull();

    await set(() => host.dataKey.set(''));
    expect(warn.mock.calls.flat().join()).toContain('need `dataKey`');
    expect(all('.gog-table__branch-button').length).toBe(0);
    warn.mockRestore();
  });

  it('takes its words from GOG_CONFIG', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideGogConfig({
          labels: { tableRowChildren: 'Unterzeilen', tableRowLevel: (level) => `Ebene ${level}` },
        }),
      ],
    });
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    host.open.set([1]);
    await fixture.whenStable();
    expect(arrow('Sales')!.getAttribute('aria-label')).toBe('Unterzeilen');
    expect(rowNamed('Retail').textContent).toContain('Ebene 2');
  });
});
