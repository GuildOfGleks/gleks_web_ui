import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { GogTreeNodeDirective } from '@guildofgleks/ui/tree';

import { GogTreeSelectComponent } from './tree-select.component';

interface Dept {
  id: number;
  name: string;
  leaf?: boolean;
  disabled?: boolean;
  children?: Dept[];
}

const DEPTS: Dept[] = [
  {
    id: 1,
    name: 'Engineering',
    children: [
      { id: 11, name: 'Frontend' },
      { id: 12, name: 'Backend', children: [{ id: 121, name: 'Database' }] },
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
  imports: [GogTreeSelectComponent],
  template: `
    <gog-tree-select
      label="Departments"
      placeholder="Pick one"
      clearable
      [nodes]="nodes()"
      [selectionMode]="mode()"
      [leavesOnly]="leavesOnly()"
      [(value)]="value"
      [loadChildren]="load()"
      [missingLabel]="missing()"
      [appendToBody]="toBody()"
      [filter]="filter()"
      (gogLoadError)="failed.push($event.node.name)"
    />
  `,
})
class Host {
  readonly nodes = signal<readonly Dept[]>(DEPTS);
  readonly mode = signal<'single' | 'multiple' | 'checkbox'>('single');
  readonly leavesOnly = signal(false);
  readonly value = signal<unknown>(null);
  readonly load = signal<((node: Dept) => Promise<Dept[]>) | null>(null);
  readonly missing = signal<((key: unknown) => string) | null>(null);
  readonly toBody = signal(false);
  readonly filter = signal(false);
  readonly failed: string[] = [];
}

describe('GogTreeSelectComponent', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    document.body.appendChild(fixture.nativeElement);
    await settle();
  });
  afterEach(() => fixture.destroy());

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }
  const trigger = () => document.querySelector('[role="combobox"]') as HTMLElement;
  const shown = () => trigger().querySelector('.gog-ms__value')!.textContent!.trim();
  const tree = () => document.querySelector('[role="tree"]') as HTMLElement | null;
  const rows = () => [...document.querySelectorAll<HTMLElement>('[role="treeitem"]')];
  const nameOf = (row: Element) => row.querySelector('.gog-tree__label')!.textContent!;
  const row = (name: string) => rows().find((other) => nameOf(other) === name)!;

  async function open(): Promise<void> {
    trigger().click();
    await settle();
  }
  async function pick(name: string): Promise<void> {
    row(name).click();
    await settle();
  }
  async function toggle(name: string): Promise<void> {
    (row(name).querySelector('.gog-tree__toggle') as HTMLElement).click();
    await settle();
  }
  async function key(target: Element, init: KeyboardEventInit): Promise<KeyboardEvent> {
    const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    await settle();
    return event;
  }

  it('is a named combobox over a named tree', async () => {
    expect(trigger().getAttribute('aria-haspopup')).toBe('tree');
    expect(trigger().hasAttribute('aria-controls')).toBe(false);
    expect(shown()).toBe('Pick one');
    await open();
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(trigger().getAttribute('aria-controls')).toBe(tree()!.id);
    expect(tree()!.getAttribute('aria-label')).toBe('Departments');
    const label = document.getElementById(trigger().getAttribute('aria-labelledby')!);
    expect(label!.textContent).toBe('Departments');
  });

  it('takes one key, closes, and gives the focus back', async () => {
    await open();
    await toggle('Sales');
    expect(tree()).not.toBeNull();
    await pick('North');
    expect(host.value()).toBe(21);
    expect(shown()).toBe('North');
    expect(tree()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('opens on the way to what is chosen', async () => {
    host.value.set(121);
    await settle();
    await open();
    expect(rows().map(nameOf)).toEqual([
      'Engineering',
      'Frontend',
      'Backend',
      'Database',
      'Sales',
      'Support',
    ]);
    expect(row('Database').getAttribute('aria-selected')).toBe('true');
  });

  it('adds and removes by a plain click in multiple mode, and stays open', async () => {
    host.mode.set('multiple');
    await open();
    await pick('Sales');
    await pick('Support');
    expect(host.value()).toEqual([2, 3]);
    await pick('Sales');
    expect(host.value()).toEqual([3]);
    expect(tree()).not.toBeNull();
  });

  it('names a node checked whole instead of all under it', async () => {
    host.mode.set('checkbox');
    await open();
    await pick('Sales');
    expect(host.value()).toEqual([2, 21, 22]);
    expect(shown()).toBe('Sales');
    await toggle('Sales');
    await pick('South');
    expect(host.value()).toEqual([21]);
    expect(shown()).toBe('North');
  });

  it('clears to null, or to an empty array', async () => {
    const clear = () =>
      (document.querySelector('[aria-label="Clear selection"]') as HTMLElement).click();
    host.value.set(3);
    await settle();
    clear();
    expect(host.value()).toBeNull();
    host.mode.set('checkbox');
    host.value.set([3]);
    await settle();
    clear();
    expect(host.value()).toEqual([]);
  });

  describe('leavesOnly', () => {
    beforeEach(() => host.leavesOnly.set(true));

    it('opens a parent on a click, and takes only a leaf', async () => {
      await open();
      await pick('Sales');
      expect(host.value()).toBeNull();
      expect(row('Sales').hasAttribute('aria-selected')).toBe(false);
      await pick('South');
      expect(host.value()).toBe(22);
    });

    it('checks a parent whole, and holds the leaves', async () => {
      host.mode.set('checkbox');
      await open();
      await pick('Engineering');
      expect(host.value()).toEqual([11, 121]);
      expect(shown()).toBe('Engineering');
    });
  });

  describe('a key without a node', () => {
    it('is shown as it is, or as the app names it', async () => {
      host.value.set(77);
      await settle();
      expect(shown()).toBe('77');
      host.missing.set((key) => `Department ${key}`);
      await settle();
      expect(shown()).toBe('Department 77');
    });
  });

  describe('loadChildren', () => {
    it('keeps what was loaded while the panel is closed', async () => {
      const load = vi.fn().mockResolvedValue([{ id: 9, name: 'Photos', leaf: true }]);
      host.nodes.set([{ id: 1, name: 'Disk' }]);
      host.load.set(load);
      await open();
      await toggle('Disk');
      await settle();
      await pick('Photos');
      expect(shown()).toBe('Photos');
      await open();
      expect(rows().map(nameOf)).toEqual(['Disk', 'Photos']);
      expect(load).toHaveBeenCalledTimes(1);
    });

    it('reports a failure, open or closed, and leaves the node closed', async () => {
      let fail!: (error: unknown) => void;
      host.nodes.set([{ id: 1, name: 'Disk' }]);
      host.load.set(() => new Promise((_, reject) => (fail = reject)));
      await open();
      await toggle('Disk');
      await open();
      expect(tree()).toBeNull();
      fail(new Error('offline'));
      await settle();
      expect(host.failed).toEqual(['Disk']);
      await open();
      expect(row('Disk').getAttribute('aria-expanded')).toBe('false');
      await toggle('Disk');
      fail(new Error('offline'));
      await settle();
      expect(host.failed).toEqual(['Disk', 'Disk']);
    });
  });

  describe('the keyboard', () => {
    it('goes in with an arrow, through the search box, and out with Escape', async () => {
      host.filter.set(true);
      await open();
      await key(trigger(), { key: 'ArrowDown' });
      const box = document.querySelector('.gog-ms__dropdown input') as HTMLElement;
      expect(document.activeElement).toBe(box);
      await key(box, { key: 'ArrowDown' });
      expect(document.activeElement).toBe(tree());
      await key(tree()!, { key: 'End' });
      const escape = await key(tree()!, { key: 'Escape' });
      expect(escape.defaultPrevented).toBe(true);
      expect(tree()).toBeNull();
      expect(document.activeElement).toBe(trigger());
    });

    it('leaves through the trigger with Tab, and lands on it with Shift+Tab', async () => {
      await open();
      await key(trigger(), { key: 'ArrowDown' });
      expect((await key(tree()!, { key: 'Tab' })).defaultPrevented).toBe(false);
      expect(tree()).toBeNull();
      expect(document.activeElement).toBe(trigger());
      await open();
      await key(trigger(), { key: 'ArrowDown' });
      expect((await key(tree()!, { key: 'Tab', shiftKey: true })).defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(trigger());
    });
  });

  it('works from <body>, and closes on a click elsewhere', async () => {
    host.toBody.set(true);
    await settle();
    await open();
    expect(fixture.nativeElement.contains(tree())).toBe(false);
    await toggle('Sales');
    expect(tree()).not.toBeNull();
    document.body.click();
    await settle();
    expect(tree()).toBeNull();
  });

  it('is a form control', async () => {
    @Component({
      imports: [GogTreeSelectComponent, ReactiveFormsModule],
      template: `<gog-tree-select
        ariaLabel="Form"
        [nodes]="nodes"
        selectionMode="checkbox"
        [formControl]="control"
      />`,
    })
    class FormHost {
      readonly nodes = DEPTS;
      readonly control = new FormControl<number[] | null>([3]);
    }
    fixture.destroy();
    const form = TestBed.createComponent(FormHost);
    form.detectChanges();
    const { control } = form.componentInstance;
    expect(shown()).toBe('Support');
    trigger().click();
    form.detectChanges();
    row('Support').click();
    form.detectChanges();
    expect(control.value).toEqual([]);
    control.setValue([2]);
    form.detectChanges();
    expect(shown()).toBe('Sales');
    control.reset();
    control.disable();
    form.detectChanges();
    expect(tree()).toBeNull();
    expect(trigger().getAttribute('aria-disabled')).toBe('true');
    expect(shown()).toBe('Select...');
    form.destroy();
  });

  it('hands a custom row to its tree', async () => {
    @Component({
      imports: [GogTreeSelectComponent, GogTreeNodeDirective],
      template: `<gog-tree-select ariaLabel="Custom" [nodes]="nodes">
        <ng-template gogTreeNode [gogTreeNodeTypeOf]="nodes" let-node
          ><b>#{{ node.id }}</b></ng-template
        >
      </gog-tree-select>`,
    })
    class CustomHost {
      readonly nodes = DEPTS;
    }
    fixture.destroy();
    const custom = TestBed.createComponent(CustomHost);
    document.body.appendChild(custom.nativeElement);
    custom.detectChanges();
    trigger().click();
    custom.detectChanges();
    expect(rows().map((other) => other.querySelector('b')?.textContent)).toEqual([
      '#1',
      '#2',
      '#3',
    ]);
    custom.destroy();
  });
});
