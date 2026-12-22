import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { GogTreeChildren } from '@guildofgleks/ui/shared/tree';

import {
  GogTreeComponent,
  GogTreeNodeDirective,
  type GogTreeSelectionMode,
} from './tree.component';

interface Dept {
  id: number;
  name: string;
  disabled?: boolean;
  leaf?: boolean;
  children?: Dept[];
}

const DEPTS: Dept[] = [
  {
    id: 1,
    name: 'Engineering',
    children: [
      { id: 11, name: 'Frontend' },
      { id: 12, name: 'Backend', children: [{ id: 121, name: 'Database' }] },
      { id: 13, name: 'Archive', disabled: true },
    ],
  },
  {
    id: 2,
    name: 'Sales',
    children: [
      { id: 21, name: 'North' },
      { id: 22, name: 'South' },
    ],
  },
  { id: 3, name: 'Support' },
];

@Component({
  imports: [GogTreeComponent],
  template: `
    <gog-tree
      ariaLabel="Departments"
      [nodes]="nodes()"
      [selectionMode]="mode()"
      [leavesOnly]="leavesOnly()"
      [guides]="guides()"
      [(selection)]="selection"
      [(expanded)]="expanded"
      [loadChildren]="load()"
      filter
      (gogNodeClick)="clicked.push($event.name)"
      (gogLoadError)="failed.push($event.node.name)"
    />
  `,
})
class Host {
  readonly nodes = signal<readonly Dept[]>(DEPTS);
  readonly mode = signal<GogTreeSelectionMode>('none');
  readonly leavesOnly = signal(false);
  readonly guides = signal(false);
  readonly selection = signal<readonly number[]>([]);
  readonly expanded = signal<readonly number[]>([]);
  readonly load = signal<((node: Dept) => GogTreeChildren<Dept>) | null>(null);
  readonly clicked: string[] = [];
  readonly failed: string[] = [];
}

describe('GogTreeComponent', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    await settle();
  });

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }
  const root = () => fixture.nativeElement as HTMLElement;
  const tree = () => root().querySelector('[role="tree"]') as HTMLElement;
  const rows = () => [...root().querySelectorAll<HTMLElement>('[role="treeitem"]')];
  // The label alone: a row that is loading holds a spinner too.
  const nameOf = (element: Element) => element.querySelector('.gog-tree__label')!.textContent!;
  const names = () => rows().map(nameOf);
  const row = (name: string) => rows().find((other) => nameOf(other) === name)!;
  const active = () =>
    document.getElementById(tree().getAttribute('aria-activedescendant')!)?.textContent?.trim();

  async function click(name: string, init: MouseEventInit = {}): Promise<void> {
    row(name).dispatchEvent(new MouseEvent('click', { bubbles: true, ...init }));
    await settle();
  }
  async function toggle(name: string): Promise<void> {
    (row(name).querySelector('.gog-tree__toggle') as HTMLElement).click();
    await settle();
  }
  async function keys(...names: string[]): Promise<void> {
    tree().focus();
    for (const key of names) {
      tree().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      await settle();
    }
  }
  async function search(query: string): Promise<void> {
    const field = root().querySelector('input') as HTMLInputElement;
    field.value = query;
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
  }

  it('is a named tree whose rows say where they are', async () => {
    host.expanded.set([1]);
    await settle();
    expect(tree().getAttribute('aria-label')).toBe('Departments');
    expect(names()).toEqual(['Engineering', 'Frontend', 'Backend', 'Archive', 'Sales', 'Support']);
    const backend = row('Backend');
    expect(backend.getAttribute('aria-level')).toBe('2');
    expect(backend.getAttribute('aria-posinset')).toBe('2');
    expect(backend.getAttribute('aria-setsize')).toBe('3');
    expect(backend.getAttribute('aria-expanded')).toBe('false');
    expect(row('Frontend').hasAttribute('aria-expanded')).toBe(false);
    expect(row('Frontend').hasAttribute('aria-selected')).toBe(false);
  });

  it('opens and closes from the arrow, and from the row where nothing is chosen', async () => {
    await toggle('Sales');
    expect(host.expanded()).toEqual([2]);
    await click('Sales');
    expect(host.expanded()).toEqual([]);
    host.mode.set('single');
    await settle();
    await click('Sales');
    expect(host.expanded()).toEqual([]);
  });

  describe('the keyboard', () => {
    it('moves, opens, goes in, comes out and closes', async () => {
      await keys('ArrowRight');
      expect(host.expanded()).toEqual([1]);
      await keys('ArrowRight');
      expect(active()).toBe('Frontend');
      await keys('ArrowDown', 'ArrowDown');
      expect(active()).toBe('Archive');
      await keys('ArrowLeft');
      expect(active()).toBe('Engineering');
      await keys('ArrowLeft');
      expect(host.expanded()).toEqual([]);
      await keys('End');
      expect(active()).toBe('Support');
      await keys('*');
      expect(host.expanded()).toEqual([1, 2]);
    });

    it('finds a row by its first letters', async () => {
      await keys('s');
      expect(active()).toBe('Sales');
      await keys('u');
      expect(active()).toBe('Support');
    });

    it('leaves the active row on the parent when its branch closes', async () => {
      host.expanded.set([1]);
      await settle();
      await keys('ArrowDown');
      expect(active()).toBe('Frontend');
      await toggle('Engineering');
      expect(active()).toBe('Engineering');
    });

    it('does not act on keys typed into a control inside a node', async () => {
      row('Sales').dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
      await settle();
      expect(active()).toBeUndefined();
    });
  });

  describe('single and multiple', () => {
    beforeEach(async () => {
      host.expanded.set([1, 2]);
    });

    it('selects one, tells the app, and refuses a disabled node', async () => {
      host.mode.set('single');
      await settle();
      await click('North');
      await click('South', { ctrlKey: true });
      expect(host.selection()).toEqual([22]);
      expect(row('South').getAttribute('aria-selected')).toBe('true');
      await click('Archive');
      expect(host.selection()).toEqual([22]);
      expect(host.clicked).toEqual(['North', 'South']);
    });

    it('adds and takes away by a click, a range with Shift, and all with Ctrl+A', async () => {
      host.mode.set('multiple');
      await settle();
      await click('South');
      await click('Support');
      await click('Support');
      expect(host.selection()).toEqual([22]);
      await click('Frontend');
      await click('Sales', { shiftKey: true });
      expect(host.selection()).toEqual([22, 11, 12, 2]);
      tree().dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyA', key: 'a', ctrlKey: true }));
      await settle();
      expect(host.selection()).toEqual([22, 11, 12, 2, 1, 21, 3]);
    });
  });

  describe('checkboxes', () => {
    const checked = (name: string) => row(name).getAttribute('aria-checked');

    beforeEach(async () => {
      host.mode.set('checkbox');
      host.expanded.set([1, 12, 2]);
      await settle();
    });

    it('checks what is under a node, and the parent once all of it is', async () => {
      await click('Sales');
      expect(host.selection()).toEqual([2, 21, 22]);
      await click('North');
      expect(host.selection()).toEqual([22]);
      expect(checked('Sales')).toBe('mixed');
      await click('North');
      expect(host.selection()).toEqual([2, 21, 22]);
      expect(checked('Sales')).toBe('true');
    });

    it('leaves a disabled node as it was, and its parent partial', async () => {
      await click('Engineering');
      expect(host.selection()).toEqual([11, 12, 121]);
      expect(checked('Engineering')).toBe('mixed');
      expect(checked('Archive')).toBe('false');
      await click('Engineering');
      expect(host.selection()).toEqual([]);
    });

    it('reads a parent alone as everything under it, and leaves alone as the parent', async () => {
      host.selection.set([2]);
      await settle();
      expect(checked('South')).toBe('true');
      host.selection.set([21, 22]);
      await settle();
      expect(checked('Sales')).toBe('true');
    });

    it('keeps a key that has no node', async () => {
      host.selection.set([99]);
      await settle();
      await click('Support');
      expect(host.selection()).toEqual([3, 99]);
    });

    it('flips only what a search shows', async () => {
      await search('north');
      await click('Sales');
      expect(host.selection()).toEqual([21]);
      await search('');
      expect(checked('Sales')).toBe('mixed');
    });
  });

  it('draws guides when asked: past a row to its later siblings, and to the row itself', async () => {
    host.expanded.set([1, 12, 2]);
    await settle();
    const guides = (name: string) =>
      [...row(name).querySelectorAll('.gog-tree__guide')].map((guide) =>
        ['branch', 'last', 'leaf'].filter((kind) =>
          guide.classList.contains(`gog-tree__guide--${kind}`),
        ),
      );
    expect(guides('Database')).toEqual([]);
    host.guides.set(true);
    await settle();
    expect(guides('Engineering')).toEqual([]);
    expect(guides('Backend')).toEqual([['branch']]);
    // Archive comes after Backend, so the line runs on past what is under it.
    expect(guides('Database')).toEqual([[], ['branch', 'last', 'leaf']]);
    expect(guides('South')).toEqual([['branch', 'last', 'leaf']]);
  });

  it('keeps parents out of the selection with leavesOnly', async () => {
    host.leavesOnly.set(true);
    host.mode.set('multiple');
    await settle();
    await click('Sales');
    expect(host.expanded()).toEqual([2]);
    await click('North');
    await click('Support', { shiftKey: true });
    expect(host.selection()).toEqual([21, 22, 3]);
    host.mode.set('checkbox');
    host.selection.set([]);
    await settle();
    await click('Sales');
    expect(host.selection()).toEqual([21, 22]);
    expect(row('Sales').getAttribute('aria-checked')).toBe('true');
  });

  describe('searching', () => {
    it('shows the matches and the way to them, open, and leaves `expanded` alone', async () => {
      await search('data');
      expect(names()).toEqual(['Engineering', 'Backend', 'Database']);
      expect(row('Backend').getAttribute('aria-setsize')).toBe('1');
      await toggle('Backend');
      expect(names()).toEqual(['Engineering', 'Backend']);
      expect(host.expanded()).toEqual([]);
      await search('');
      expect(names()).toEqual(['Engineering', 'Sales', 'Support']);
    });

    it('keeps what is under a match, closed, and says when there is nothing', async () => {
      await search('sales');
      expect(names()).toEqual(['Sales']);
      await toggle('Sales');
      expect(names()).toEqual(['Sales', 'North', 'South']);
      await search('zzz');
      expect(root().textContent).toContain('No matches');
    });
  });

  describe('loadChildren', () => {
    let answer: { resolve: (nodes: Dept[]) => void; reject: (error: unknown) => void };
    let asked: string[];

    beforeEach(async () => {
      asked = [];
      host.nodes.set([
        { id: 1, name: 'Disk' },
        { id: 2, name: 'Readme', leaf: true },
      ]);
      host.load.set((node) => {
        asked.push(node.name);
        return new Promise((resolve, reject) => (answer = { resolve, reject }));
      });
      await settle();
    });

    it('asks once, on the first opening, and shows that it is waiting', async () => {
      expect(row('Readme').hasAttribute('aria-expanded')).toBe(false);
      expect(asked).toEqual([]);
      await toggle('Disk');
      expect(row('Disk').getAttribute('aria-busy')).toBe('true');
      answer.resolve([{ id: 5, name: 'Photos', leaf: true }]);
      await settle();
      expect(names()).toEqual(['Disk', 'Photos', 'Readme']);
      expect(row('Disk').hasAttribute('aria-busy')).toBe(false);
      await toggle('Disk');
      await toggle('Disk');
      expect(asked).toEqual(['Disk']);
      // New objects for the same keys: what was fetched and what was open stay.
      host.nodes.set([{ id: 1, name: 'Disk C' }]);
      await settle();
      expect(names()).toEqual(['Disk C', 'Photos']);
    });

    it('closes the node when it fails, and asks again', async () => {
      await toggle('Disk');
      answer.reject(new Error('offline'));
      await settle();
      expect(host.failed).toEqual(['Disk']);
      expect(row('Disk').getAttribute('aria-expanded')).toBe('false');
      await toggle('Disk');
      expect(asked).toEqual(['Disk', 'Disk']);
    });

    it('takes the arrow away from a node that turned out to be empty', async () => {
      await toggle('Disk');
      answer.resolve([]);
      await settle();
      expect(row('Disk').hasAttribute('aria-expanded')).toBe(false);
    });

    it('takes an observable, and checks what arrives under a checked node', async () => {
      host.mode.set('checkbox');
      host.selection.set([1]);
      let left = 0;
      host.load.set(() => ({
        subscribe: (observer) => {
          observer.next([{ id: 5, name: 'Photos', leaf: true }]);
          return { unsubscribe: () => left++ };
        },
      }));
      await settle();
      await toggle('Disk');
      expect(row('Photos').getAttribute('aria-checked')).toBe('true');
      expect(left).toBe(1);
    });

    it('fetches again after reload()', async () => {
      await toggle('Disk');
      answer.resolve([{ id: 5, name: 'Photos', leaf: true }]);
      await settle();
      const component = fixture.debugElement.children[0].componentInstance as GogTreeComponent;
      component.reload(1);
      await settle();
      expect(asked).toEqual(['Disk', 'Disk']);
      expect(names()).toEqual(['Disk', 'Readme']);
    });
  });

  it('opens and closes everything, and finds the node of an element', async () => {
    const component = fixture.debugElement.children[0].componentInstance as GogTreeComponent<Dept>;
    component.expandAll();
    await settle();
    expect(host.expanded()).toEqual([1, 12, 2]);
    expect(component.nodeOf(row('Database').querySelector('.gog-tree__label')!)?.id).toBe(121);
    expect(component.nodeOf(tree())).toBeNull();
    component.collapseAll();
    await settle();
    expect(names()).toEqual(['Engineering', 'Sales', 'Support']);
  });

  it('draws a custom node, and leaves its controls to themselves', async () => {
    @Component({
      imports: [GogTreeComponent, GogTreeNodeDirective],
      template: `
        <gog-tree ariaLabel="Custom" [nodes]="nodes" selectionMode="single" [(selection)]="chosen">
          <ng-template
            gogTreeNode
            [gogTreeNodeTypeOf]="nodes"
            let-node
            let-label="label"
            let-selected="selected"
          >
            <b>{{ label }} #{{ node.id }} {{ selected }}</b>
            <button type="button">Rename</button>
          </ng-template>
        </gog-tree>
      `,
    })
    class CustomHost {
      readonly nodes = DEPTS;
      chosen: readonly (string | number)[] = [];
    }
    const custom = TestBed.createComponent(CustomHost);
    custom.detectChanges();
    const element = custom.nativeElement as HTMLElement;
    element.querySelector('button')!.click();
    expect(custom.componentInstance.chosen).toEqual([]);
    element.querySelector('b')!.click();
    custom.detectChanges();
    expect(custom.componentInstance.chosen).toEqual([1]);
    expect(element.querySelector('b')!.textContent).toBe('Engineering #1 true');
  });
});
