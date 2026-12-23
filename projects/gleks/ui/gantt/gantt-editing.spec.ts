import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { type GogGanttChange } from './gantt-edit';
import { GogGanttComponent } from './gantt.component';

interface Task {
  id: number;
  parent?: number;
  title: string;
  start?: string;
  end?: string;
  progress?: number;
  milestone?: boolean;
  readonly?: boolean;
}
interface Link {
  from: number;
  to: number;
}
type Change = GogGanttChange<Task, Link>;

const TASKS: readonly Task[] = [
  { id: 1, title: 'Design' },
  { id: 2, parent: 1, title: 'Screens', start: '2026-12-21', end: '2026-12-25', progress: 40 },
  { id: 3, title: 'Approved', start: '2026-12-28', milestone: true },
  { id: 4, title: 'Build', start: '2027-01-04', end: '2027-01-15' },
  { id: 5, title: 'Fixed', start: '2027-01-04', end: '2027-01-15', readonly: true },
];
const LINKS: readonly Link[] = [{ from: 2, to: 3 }];

/** A day is 10px here, and a row 40: jsdom lays nothing out. */
const DAY = 10;
const ROW = 40;

describe('GogGanttComponent, editing', () => {
  let fixture: ComponentFixture<GogGanttComponent<Task, Link>>;
  let changes: Change[];
  let answers: { yes: () => void; no: (error: unknown) => void }[];

  beforeEach(() => {
    changes = [];
    answers = [];
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const days = Number(host()?.style.getPropertyValue('--gog-gantt-days'));
      return this.classList.contains('gog-gantt__days')
        ? new DOMRect(0, 0, days * DAY, ROW)
        : new DOMRect(0, 0, 0, 0);
    });
  });
  afterEach(() => vi.restoreAllMocks());

  const host = (): HTMLElement => fixture?.nativeElement as HTMLElement;
  const all = (selector: string): HTMLElement[] => [
    ...host().querySelectorAll<HTMLElement>(selector),
  ];
  const row = (title: string): HTMLElement =>
    all('.gog-gantt__row').find(
      (el) => el.querySelector('.gog-gantt__title')?.textContent === title,
    )!;
  const bar = (title: string): HTMLElement => row(title).querySelector('.gog-gantt__bar')!;
  const nameOf = (title: string): string =>
    bar(title).getAttribute('aria-label')!.replace(/\s/g, ' ');
  const noteOf = (title: string): string =>
    (row(title).querySelector('.gog-gantt__percent')?.textContent ?? '').replace(/\s/g, ' ').trim();
  const status = (): string => all('.gog-gantt__status')[0].textContent!.replace(/\s/g, ' ').trim();

  async function create(inputs: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(GogGanttComponent<Task, Link>);
    const save = (change: Change): Promise<void> => {
      changes.push(change);
      return new Promise((yes, no) => answers.push({ yes, no }));
    };
    const given = { tasks: TASKS, links: LINKS, timeZone: 'UTC', ariaLabel: 'Plan' };
    const all = { ...given, readonly: false, saveChange: save, ...inputs };
    for (const [name, value] of Object.entries(all)) fixture.componentRef.setInput(name, value);
    await fixture.whenStable();
  }

  const pointer = (type: string, x: number, more: PointerEventInit = {}): PointerEvent =>
    new PointerEvent(type, { bubbles: true, pointerId: 1, clientX: x, button: 0, ...more });

  /** Drags from one part of a bar by a number of days, and does not let go. */
  async function drag(from: Element, days: number, at = 500): Promise<void> {
    from.dispatchEvent(pointer('pointerdown', at));
    document.dispatchEvent(pointer('pointermove', at + days * DAY));
    await fixture.whenStable();
  }
  async function drop(): Promise<void> {
    document.dispatchEvent(pointer('pointerup', 0));
    await fixture.whenStable();
  }
  async function handle(title: string, part: string): Promise<Element> {
    bar(title).dispatchEvent(new PointerEvent('pointerenter'));
    await fixture.whenStable();
    return row(title).querySelector(`[data-edit=${part}]`)!;
  }
  async function key(element: Element, name: string, shiftKey = false): Promise<void> {
    element.dispatchEvent(
      new KeyboardEvent('keydown', { key: name, shiftKey, bubbles: true, cancelable: true }),
    );
    await fixture.whenStable();
  }
  const items = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('[role=menuitem]')];
  async function choose(title: string, item: string): Promise<void> {
    await key(row(title), 'ContextMenu');
    items()
      .find((el) => el.textContent?.trim() === item)!
      .click();
    await fixture.whenStable();
  }

  it('offers nothing while read-only, or with nobody to ask', async () => {
    await create({ readonly: true });
    await drag(bar('Screens'), 3);
    await drop();
    await key(row('Screens'), 'ContextMenu');
    expect([changes, items().length]).toEqual([[], 0]);

    await create({ saveChange: null });
    expect(await handle('Screens', 'end')).toBeNull();
  });

  it('moves a bar, keeps it there as waiting, and draws what the server made of it', async () => {
    await create();
    await drag(bar('Screens'), 3);
    expect(noteOf('Screens')).toBe('Dec 24 – 28, 2026');
    expect(changes).toEqual([]);
    await drop();
    expect(changes).toEqual([
      {
        change: 'move',
        task: TASKS[1],
        start: new Date('2026-12-24T00:00Z'),
        end: new Date('2026-12-28T00:00Z'),
        previousStart: new Date('2026-12-21T00:00Z'),
        previousEnd: new Date('2026-12-25T00:00Z'),
      },
    ]);
    expect(nameOf('Screens')).toContain('Dec 24 – 28, 2026, 40% done, Saving');
    // Its parent has no dates of its own, and goes with it.
    expect(nameOf('Design')).toContain('Dec 24 – 28, 2026');

    // It takes no other change meanwhile.
    await drag(bar('Screens'), 3);
    await drop();
    expect(changes).toHaveLength(1);

    fixture.componentRef.setInput(
      'tasks',
      TASKS.map((task) =>
        task.id === 2 ? { ...task, start: '2026-12-29', end: '2027-01-02' } : task,
      ),
    );
    answers[0].yes();
    await fixture.whenStable();
    expect(nameOf('Screens')).toContain('Dec 29, 2026 – Jan 2, 2027, 40% done');
    expect(nameOf('Screens')).not.toContain('Saving');
    expect(status()).toBe('Screens: saved');
  });

  it('puts the bar back when the server says no, and hands the error over', async () => {
    await create();
    const errors: unknown[] = [];
    fixture.componentInstance.gogSaveError.subscribe((error) => errors.push(error));
    await drag(bar('Screens'), 3);
    await drop();
    answers[0].no('409');
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
    expect(nameOf('Screens')).toContain('Dec 21 – 25, 2026');
    expect(errors).toEqual([{ change: changes[0], error: '409' }]);
    expect(status()).toBe('Screens: not saved, and put back');
  });

  it('is a click until it has gone some way, and no click after that', async () => {
    await create();
    const clicked = vi.fn();
    fixture.componentInstance.gogTaskClick.subscribe(clicked);
    await drag(bar('Screens'), 0.2);
    await drop();
    bar('Screens').click();
    expect(clicked).toHaveBeenCalledTimes(1);
    await drag(bar('Screens'), 2);
    document.dispatchEvent(pointer('pointerup', 0));
    bar('Screens').click();
    expect(clicked).toHaveBeenCalledTimes(1);
  });

  it('drops a drag on Escape, and asks for nothing', async () => {
    await create();
    await drag(bar('Screens'), 3);
    await key(row('Screens'), 'Escape');
    expect(nameOf('Screens')).toContain('Dec 21 – 25, 2026');
    await drop();
    expect(changes).toEqual([]);
  });

  it('stretches by either end and sets the progress', async () => {
    await create();
    await drag(await handle('Screens', 'end'), 2);
    await drop();
    expect(changes[0]).toMatchObject({
      change: 'resize',
      start: new Date('2026-12-21T00:00Z'),
      end: new Date('2026-12-27T00:00Z'),
    });
    answers[0].no('');
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();

    // From the first day of the bar, 4 of its 5 days are 80%.
    const from = Number(/\* (\d+)/.exec(bar('Screens').style.insetInlineStart)![1]);
    const knob = await handle('Screens', 'progress');
    knob.dispatchEvent(pointer('pointerdown', (from + 2) * DAY));
    document.dispatchEvent(pointer('pointermove', (from + 4) * DAY));
    await fixture.whenStable();
    expect(noteOf('Screens')).toBe('80%');
    await drop();
    expect(changes[1]).toEqual({
      change: 'progress',
      task: TASKS[1],
      progress: 80,
      previousProgress: 40,
    });
  });

  it('asks canPlace as the bar moves, and refuses the drop', async () => {
    const canPlace = vi.fn(({ start }: { start: Date }) => start.getUTCDay() !== 0);
    await create({ canPlace });
    await drag(bar('Screens'), 6);
    expect(host().classList).toContain('gog-gantt--refused');
    expect(canPlace).toHaveBeenLastCalledWith({
      change: 'move',
      task: TASKS[1],
      start: new Date('2026-12-27T00:00Z'),
      end: new Date('2026-12-31T00:00Z'),
    });
    await drop();
    expect(changes).toEqual([]);
    expect(nameOf('Screens')).toContain('Dec 21 – 25, 2026');
  });

  it('keeps the days where they are when the first bar of the plan moves on', async () => {
    await create();
    const start = (): string => bar('Build').style.insetInlineStart;
    const before = start();
    await drag(bar('Screens'), 12);
    expect(start()).toBe(before);
    await drop();
    expect(start()).toBe(before);
  });

  it('offers a task what it can take', async () => {
    await create();
    const offered = async (title: string): Promise<string[]> => {
      await key(row(title), 'ContextMenu');
      const names = items().map((el) => el.textContent!.trim());
      if (names.length) await key(items()[0], 'Escape');
      return names;
    };
    expect(await offered('Screens')).toEqual([
      'Move',
      'Change start',
      'Change end',
      'Change progress',
      'Link to…',
      'Remove the link to "Approved"',
    ]);
    // A bracket, a milestone, and one with no progress to change.
    expect(await offered('Design')).toEqual(['Link to…']);
    expect(await offered('Approved')).toEqual(['Move', 'Link to…', 'Remove the link to "Screens"']);
    expect(await offered('Build')).not.toContain('Change progress');
    expect(await offered('Fixed')).toEqual([]);

    fixture.componentRef.setInput('changes', ['move']);
    await fixture.whenStable();
    expect(await offered('Screens')).toEqual(['Move']);
  });

  it('moves with the arrow keys from the menu', async () => {
    await create();
    await choose('Screens', 'Move');
    expect(status()).toBe('Moving "Screens": Dec 21 – 25, 2026');
    await key(row('Screens'), 'ArrowRight');
    await key(row('Screens'), 'ArrowRight', true);
    expect(status()).toBe('Moving "Screens": Dec 29, 2026 – Jan 2, 2027');
    await key(row('Screens'), 'Enter');
    expect(changes[0]).toMatchObject({ change: 'move', start: new Date('2026-12-29T00:00Z') });
    expect(all('.gog-gantt__edit--open')).toHaveLength(0);
  });

  it('changes nothing from the menu on Escape, and a refused place stays open', async () => {
    await create({ canPlace: () => false });
    await choose('Screens', 'Change end');
    await key(row('Screens'), 'ArrowRight');
    expect(status()).toContain('Not available here');
    await key(row('Screens'), 'Enter');
    expect(all('.gog-gantt__edit--open')).toHaveLength(1);
    await key(row('Screens'), 'Escape');
    expect([changes, all('.gog-gantt__edit--open').length]).toEqual([[], 0]);
  });

  it('links two tasks from the menu, but not twice', async () => {
    await create();
    await choose('Screens', 'Link to…');
    row('Approved').click();
    await fixture.whenStable();
    expect(changes).toEqual([]);
    expect(status()).toContain('Not available here');
    row('Build').click();
    await fixture.whenStable();
    expect(changes).toEqual([{ change: 'link', from: TASKS[1], to: TASKS[3], type: 'FS' }]);
  });

  it('links by dragging from a dot to the other bar', async () => {
    await create();
    const dot = await handle('Screens', 'link-end');
    const under = vi.fn(() => [bar('Build')]);
    Object.assign(document, { elementsFromPoint: under });
    await drag(dot, 1, 0);
    expect(bar('Build').classList).toContain('gog-gantt__bar--target');
    await drop();
    expect(changes).toEqual([{ change: 'link', from: TASKS[1], to: TASKS[3], type: 'FS' }]);
    under.mockReturnValue([]);
    await drag(await handle('Build', 'link-start'), 1, 0);
    await drop();
    expect(changes).toHaveLength(1);
    Reflect.deleteProperty(document, 'elementsFromPoint');
  });

  it('removes a link from the menu', async () => {
    await create();
    await choose('Approved', 'Remove the link to "Screens"');
    expect(changes).toEqual([{ change: 'unlink', link: LINKS[0] }]);
  });

  it('drops an edit when the tasks are fetched again', async () => {
    await create();
    await choose('Screens', 'Move');
    fixture.componentRef.setInput('loading', true);
    await fixture.whenStable();
    expect(all('.gog-gantt__edit--open')).toHaveLength(0);
  });

  it('follows the pointer and the arrow keys the other way under RTL', async () => {
    await create();
    host().style.direction = 'rtl';
    // To the left is later here.
    await drag(bar('Screens'), -3);
    expect(noteOf('Screens')).toBe('Dec 24 – 28, 2026');
    await key(row('Screens'), 'Escape');

    await choose('Screens', 'Move');
    await key(row('Screens'), 'ArrowLeft');
    expect(status()).toBe('Moving "Screens": Dec 22 – 26, 2026');
    await key(row('Screens'), 'ArrowRight');
    expect(status()).toBe('Moving "Screens": Dec 21 – 25, 2026');
  });

  it('sets the progress with the arrow keys, between 0 and 100, and saves only a new one', async () => {
    await create();
    await choose('Screens', 'Change progress');
    await key(row('Screens'), 'Enter');
    expect(changes).toEqual([]);

    await choose('Screens', 'Change progress');
    await key(row('Screens'), 'ArrowRight');
    expect(noteOf('Screens')).toBe('45%');
    for (let i = 0; i < 4; i++) await key(row('Screens'), 'ArrowLeft', true);
    expect(noteOf('Screens')).toBe('0%');
    for (let i = 0; i < 6; i++) await key(row('Screens'), 'ArrowRight', true);
    expect(noteOf('Screens')).toBe('100%');
    await key(row('Screens'), 'Enter');
    expect(changes).toEqual([
      { change: 'progress', task: TASKS[1], progress: 100, previousProgress: 40 },
    ]);
  });

  it('goes between tasks with the arrows while a link’s other end is chosen, and takes the kind', async () => {
    await create();
    await choose('Screens', 'Link to…');
    const kinds = all('.gog-gantt__edit--open gog-button-toggle-group button');
    expect(kinds).toHaveLength(4);
    kinds[1].click();
    await fixture.whenStable();
    await key(row('Screens'), 'ArrowDown');
    expect(row('Approved').tabIndex).toBe(0);
    await key(row('Approved'), 'ArrowDown');
    await key(row('Build'), 'Enter');
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({ change: 'link', from: TASKS[1], to: TASKS[3] });
    expect((changes[0] as { type: string }).type).not.toBe('FS');
  });

  it('keeps a key it has no use for from ending the edit', async () => {
    await create();
    await choose('Screens', 'Move');
    await key(row('Screens'), 'ArrowDown');
    await key(row('Screens'), 'x');
    expect(all('.gog-gantt__edit--open')).toHaveLength(1);
    expect(row('Screens').tabIndex).toBe(0);
  });

  it('names a link by the ends it joins', async () => {
    await create();
    // The last days of "Build": in its last third, where a link enters its end.
    const from = Number(/\* (\d+)/.exec(bar('Build').style.insetInlineStart)![1]);
    const dot = await handle('Screens', 'link-start');
    Object.assign(document, { elementsFromPoint: () => [bar('Build')] });
    try {
      dot.dispatchEvent(pointer('pointerdown', 0));
      document.dispatchEvent(pointer('pointermove', (from + 11) * DAY));
      await fixture.whenStable();
      await drop();
    } finally {
      Reflect.deleteProperty(document, 'elementsFromPoint');
    }
    expect(changes).toEqual([{ change: 'link', from: TASKS[1], to: TASKS[3], type: 'SF' }]);
  });

  it('puts the bar back when the browser takes the pointer away', async () => {
    await create();
    await drag(bar('Screens'), 3);
    document.dispatchEvent(pointer('pointercancel', 0, { pointerId: 2 }));
    await fixture.whenStable();
    expect(noteOf('Screens')).toBe('Dec 24 – 28, 2026');
    document.dispatchEvent(pointer('pointercancel', 0));
    await fixture.whenStable();
    expect(nameOf('Screens')).toContain('Dec 21 – 25, 2026');
    await drop();
    expect(changes).toEqual([]);
  });

  it('is not dragged by a finger, another button or a second pointer', async () => {
    await create();
    for (const more of [{ pointerType: 'touch' }, { button: 2 }]) {
      bar('Screens').dispatchEvent(pointer('pointerdown', 500, more));
      document.dispatchEvent(pointer('pointermove', 530, more));
      await drop();
    }
    bar('Screens').dispatchEvent(pointer('pointerdown', 500));
    document.dispatchEvent(pointer('pointermove', 530, { pointerId: 2 }));
    await drop();
    expect(changes).toEqual([]);
  });

  it('asks for nothing when the task is gone by the time the bar is let go', async () => {
    await create();
    await drag(bar('Screens'), 3);
    fixture.componentRef.setInput(
      'tasks',
      TASKS.filter(({ id }) => id !== 2),
    );
    await fixture.whenStable();
    await drop();
    expect(changes).toEqual([]);
    expect(host().classList).not.toContain('gog-gantt--refused');
  });
});
