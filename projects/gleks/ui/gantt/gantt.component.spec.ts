import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { provideGogConfig } from '@guildofgleks/ui/shared';

import { GogGanttComponent } from './gantt.component';
import { type GogGanttZoom } from './gantt-layout';
import {
  GogGanttBarDirective,
  GogGanttCellDirective,
  GogGanttColumnComponent,
  GogGanttTooltipDirective,
} from './gantt-slots';

interface Task {
  id: number;
  parent?: number;
  title: string;
  start?: string;
  end?: string;
  progress?: number;
  milestone?: boolean;
  variant?: string;
  lead?: { name: string };
}

const TASKS: readonly Task[] = [
  { id: 1, title: 'Design' },
  {
    id: 2,
    parent: 1,
    title: 'Screens',
    start: '2026-12-21',
    end: '2026-12-25',
    progress: 40,
    variant: 'success',
    lead: { name: 'Ana' },
  },
  { id: 3, parent: 1, title: 'Approved', start: '2026-12-28', milestone: true },
  { id: 4, title: 'Training' },
];

async function create(
  inputs: Record<string, unknown> = {},
): Promise<ComponentFixture<GogGanttComponent<Task>>> {
  const fixture = TestBed.createComponent(GogGanttComponent<Task>);
  fixture.componentRef.setInput('tasks', TASKS);
  fixture.componentRef.setInput('timeZone', 'UTC');
  fixture.componentRef.setInput('ariaLabel', 'Plan');
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  await fixture.whenStable();
  return fixture;
}

const all = (within: ComponentFixture<unknown> | HTMLElement, selector: string): HTMLElement[] => {
  const root = within instanceof HTMLElement ? within : (within.nativeElement as HTMLElement);
  return [...root.querySelectorAll<HTMLElement>(selector)];
};
const texts = (fixture: ComponentFixture<unknown>, selector: string): string[] =>
  all(fixture, selector).map((el) => (el.textContent ?? '').replace(/\s+/g, ' ').trim());
const rows = (fixture: ComponentFixture<unknown>): HTMLElement[] => all(fixture, '.gog-gantt__row');
const press = async (
  fixture: ComponentFixture<unknown>,
  element: Element,
  key: string,
): Promise<void> => {
  element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  await fixture.whenStable();
};

describe('GogGanttComponent', () => {
  afterEach(() => vi.restoreAllMocks());

  it('is a treegrid of the tasks, nested by parent', async () => {
    const fixture = await create();
    expect(all(fixture, '[role=treegrid]')[0].getAttribute('aria-label')).toBe('Plan');
    expect(texts(fixture, '.gog-gantt__title')).toEqual([
      'Design',
      'Screens',
      'Approved',
      'Training',
    ]);
    expect(rows(fixture).map((row) => row.getAttribute('aria-level'))).toEqual([
      '1',
      '2',
      '2',
      '1',
    ]);
    expect(rows(fixture).map((row) => row.getAttribute('aria-expanded'))).toEqual([
      'true',
      null,
      null,
      null,
    ]);
    expect(rows(fixture)[2].getAttribute('aria-posinset')).toBe('2');
  });

  it('draws the last day as part of the task', async () => {
    const fixture = await create();
    const bar = all(fixture, '.gog-gantt__bar')[1];
    expect(bar.style.width).toBe('calc(var(--gog-gantt-day) * 5)');
    expect(bar.getAttribute('aria-label')?.replace(/\s/g, ' ')).toBe(
      'Screens, Dec 21 – 25, 2026, 40% done',
    );
    expect(bar.classList).toContain('gog-gantt__bar--success');
    expect(texts(fixture, '.gog-gantt__percent')).toEqual(['40%']);
  });

  it('spans a parent, marks a milestone, and invents no dates', async () => {
    const fixture = await create();
    const [parent, , milestone] = all(fixture, '.gog-gantt__bar');
    expect(parent.classList).toContain('gog-gantt__bar--summary');
    expect(parent.style.width).toBe('calc(var(--gog-gantt-day) * 8)');
    expect(milestone.classList).toContain('gog-gantt__bar--milestone');
    expect(all(rows(fixture)[3], '.gog-gantt__bar')).toHaveLength(0);
    expect(texts(fixture, '.gog-gantt__no-dates')).toEqual(['No dates']);
  });

  it('takes a colour from the server over the variant', async () => {
    const fixture = await create({ taskColor: () => '#123456' });
    const bar = all(fixture, '.gog-gantt__bar')[1];
    expect(bar.style.getPropertyValue('--gog-gantt-variant-color')).toBe('#123456');
  });

  it('closes and opens a task, and tells which are open', async () => {
    const fixture = await create();
    const emitted: unknown[] = [];
    fixture.componentInstance.expanded.subscribe((value) => emitted.push(value));
    all(fixture, '.gog-gantt__toggle')[0].click();
    await fixture.whenStable();
    expect(texts(fixture, '.gog-gantt__title')).toEqual(['Design', 'Training']);
    all(fixture, '.gog-gantt__toggle')[0].click();
    await fixture.whenStable();
    expect(rows(fixture)).toHaveLength(4);
    expect(emitted).toEqual([[], [1]]);
  });

  it('keeps the days where they are when a task is closed', async () => {
    const fixture = await create();
    const before = all(fixture, '.gog-gantt__line').length;
    fixture.componentInstance.collapseAll();
    await fixture.whenStable();
    expect(all(fixture, '.gog-gantt__line')).toHaveLength(before);
  });

  it('offers one button that closes all, then opens all', async () => {
    const fixture = await create();
    const button = (): HTMLElement =>
      all(fixture, '.gog-gantt__toolbar button').find((el) => /all/.test(el.textContent ?? ''))!;
    expect(button().textContent).toContain('Collapse all');
    fixture.componentInstance.collapseAll();
    await fixture.whenStable();
    expect(button().textContent).toContain('Expand all');
  });

  it('tells of a press on the bar and on the list, once each, and not beside the bar', async () => {
    const fixture = await create();
    const clicked: Task[] = [];
    fixture.componentInstance.gogTaskClick.subscribe((task) => clicked.push(task));
    all(fixture, '.gog-gantt__bar')[1].click();
    all(fixture, '.gog-gantt__title')[3].click();
    all(rows(fixture)[1], '.gog-gantt__days')[0].click();
    all(fixture, '.gog-gantt__toggle')[0].click();
    expect(clicked).toEqual([TASKS[1], TASKS[3]]);
  });

  it('is one tab stop, moved by the arrow keys', async () => {
    const fixture = await create();
    const stops = (): string[] =>
      rows(fixture)
        .filter((row) => row.tabIndex === 0)
        .map((row) => row.querySelector('.gog-gantt__title')!.textContent!);
    expect(stops()).toEqual(['Design']);
    await press(fixture, rows(fixture)[0], 'ArrowDown');
    expect(stops()).toEqual(['Screens']);
    await press(fixture, rows(fixture)[1], 'End');
    expect(stops()).toEqual(['Training']);
    await press(fixture, rows(fixture)[3], 'Home');
    await press(fixture, rows(fixture)[0], 'ArrowLeft');
    expect(rows(fixture)).toHaveLength(2);
    await press(fixture, rows(fixture)[0], 'ArrowRight');
    expect(rows(fixture)).toHaveLength(4);
    await press(fixture, rows(fixture)[2], 'ArrowLeft');
    expect(stops()).toEqual(['Design']);
  });

  it('swaps the arrows that open and close under RTL', async () => {
    const fixture = await create();
    (fixture.nativeElement as HTMLElement).style.direction = 'rtl';
    await press(fixture, rows(fixture)[0], 'ArrowRight');
    expect(rows(fixture)).toHaveLength(2);
    await press(fixture, rows(fixture)[0], 'ArrowLeft');
    expect(rows(fixture)).toHaveLength(4);
  });

  it('leaves the keys of the browser and of the app alone', async () => {
    const fixture = await create();
    const row = rows(fixture)[0];
    for (const init of [
      { key: 'ArrowDown', altKey: true },
      { key: 'End', ctrlKey: true },
      { key: 'ArrowDown', metaKey: true },
      { key: 'x' },
    ]) {
      const event = new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true });
      row.dispatchEvent(event);
      await fixture.whenStable();
      expect(event.defaultPrevented).toBe(false);
      expect(row.tabIndex).toBe(0);
    }
  });

  describe('the edge of the list', () => {
    /** jsdom lays nothing out: the list is as wide as it was last set to, and its columns take 500px. */
    async function divided(): Promise<{
      divider: HTMLElement;
      width: () => number;
      send: (event: Event) => Promise<void>;
    }> {
      const fixture = await create();
      let width = 300;
      const list = all(fixture, '.gog-gantt__list')[0];
      vi.spyOn(list, 'getBoundingClientRect').mockImplementation(
        () => new DOMRect(0, 0, width, 40),
      );
      vi.spyOn(list, 'scrollWidth', 'get').mockReturnValue(500);
      const component = fixture.componentInstance as unknown as { listSize: () => number | null };
      return {
        divider: all(fixture, '[role=separator]')[0],
        width: () => width,
        send: async (event) => {
          all(fixture, '[role=separator]')[0].dispatchEvent(event);
          await fixture.whenStable();
          width = component.listSize() ?? width;
        },
      };
    }
    const key = (name: string, more: KeyboardEventInit = {}): KeyboardEvent =>
      new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...more });
    const pointer = (type: string, clientX: number, more: PointerEventInit = {}): PointerEvent =>
      new PointerEvent(type, { bubbles: true, pointerId: 1, button: 0, clientX, ...more });

    it('moves with the arrow keys, between its least and what the columns take', async () => {
      const { width, send } = await divided();
      await send(key('ArrowRight'));
      expect(width()).toBe(310);
      await send(key('ArrowLeft', { shiftKey: true }));
      expect(width()).toBe(260);
      await send(key('ArrowRight', { ctrlKey: true }));
      await send(key('ArrowUp'));
      expect(width()).toBe(260);
      for (let i = 0; i < 6; i++) await send(key('ArrowRight', { shiftKey: true }));
      expect(width()).toBe(500);
      for (let i = 0; i < 10; i++) await send(key('ArrowLeft', { shiftKey: true }));
      expect(width()).toBe(96);
    });

    it('follows the pointer that took it, and no other', async () => {
      const { width, send } = await divided();
      await send(pointer('pointerdown', 300, { button: 2 }));
      await send(pointer('pointermove', 340));
      expect(width()).toBe(300);
      await send(pointer('pointerdown', 300));
      await send(pointer('pointermove', 340, { pointerId: 2 }));
      expect(width()).toBe(300);
      await send(pointer('pointermove', 340));
      await send(pointer('pointerup', 340, { pointerId: 2 }));
      expect(width()).toBe(340);
      await send(pointer('pointerup', 340));
      await send(pointer('pointermove', 400));
      expect(width()).toBe(340);
    });

    it('goes the other way under RTL', async () => {
      const { divider, width, send } = await divided();
      divider.closest<HTMLElement>('gog-gantt, .gog-gantt')!.style.direction = 'rtl';
      await send(key('ArrowLeft'));
      expect(width()).toBe(310);
      await send(pointer('pointerdown', 300));
      await send(pointer('pointermove', 280));
      expect(width()).toBe(330);
    });
  });

  it('answers Enter on a row', async () => {
    const fixture = await create();
    const clicked: Task[] = [];
    fixture.componentInstance.gogTaskClick.subscribe((task) => clicked.push(task));
    await press(fixture, rows(fixture)[1], 'Enter');
    expect(clicked).toEqual([TASKS[1]]);
  });

  it('shades closed days only where a day can be seen', async () => {
    const fixture = await create({ closedDays: [0, 6] });
    expect(all(fixture, '.gog-gantt__closed').length).toBeGreaterThan(10);
    fixture.componentRef.setInput('zoom', 'quarter');
    await fixture.whenStable();
    expect(all(fixture, '.gog-gantt__closed')).toHaveLength(0);
    expect(texts(fixture, '.gog-gantt__units--minor .gog-gantt__unit')).toContain('Q1');
  });

  it('hides the scale switch when there is nothing to choose', async () => {
    const fixture = await create({ zooms: ['week'] });
    expect(all(fixture, '.gog-gantt__zooms')).toHaveLength(0);
  });

  it('is busy and inert while loading', async () => {
    const fixture = await create({ loading: true });
    expect(fixture.nativeElement.getAttribute('aria-busy')).toBe('true');
    expect(all(fixture, '.gog-gantt__scroller')[0].hasAttribute('inert')).toBe(true);
  });

  it('draws an empty chart with no tasks', async () => {
    const fixture = await create({ tasks: [] });
    expect(rows(fixture)).toHaveLength(0);
    expect(all(fixture, '.gog-gantt__line').length).toBeGreaterThan(0);
  });

  it('takes its words and its locale from the config', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideGogConfig({
          datepicker: { locale: 'de-DE' },
          labels: { ganttNoDates: 'Ohne Termin', weekView: 'Woche', ganttTask: 'Aufgabe' },
        }),
      ],
    });
    const fixture = await create();
    expect(texts(fixture, '.gog-gantt__no-dates')).toEqual(['Ohne Termin']);
    expect(texts(fixture, '[role=columnheader]')[0]).toBe('Aufgabe');
    expect(texts(fixture, '.gog-gantt__unit-label')).toContain('Dezember 2026');
  });

  describe('links', () => {
    const LINKED: readonly Task[] = [
      { id: 1, title: 'Design' },
      { id: 2, parent: 1, title: 'Screens', start: '2026-12-21', end: '2026-12-25', progress: 40 },
      { id: 3, parent: 1, title: 'Approved', start: '2026-12-28', milestone: true },
      { id: 4, title: 'Build', start: '2027-01-04', end: '2027-01-08', progress: 0 },
      { id: 5, title: 'Training' },
    ];
    const LINKS = [
      { from: 2, to: 3 },
      { from: 3, to: 4 },
      { from: 2, to: 4, type: 'SS' },
      { from: 4, to: 99 },
      { from: 4, to: 4 },
      { from: 4, to: 5 },
    ];
    const paths = (fixture: ComponentFixture<unknown>): Element[] => [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll('.gog-gantt__link'),
    ];
    const names = (fixture: ComponentFixture<unknown>): (string | undefined)[] =>
      all(fixture, '.gog-gantt__bar').map(
        (bar) => bar.getAttribute('aria-label')?.split('2026, ')[1],
      );

    /** There is no layout here: a day is 10px wide, and a row 40px high. */
    beforeEach(() => {
      const real = window.getComputedStyle.bind(window);
      vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
        const days = element.classList.contains('gog-gantt__days');
        const row = element.classList.contains('gog-gantt__row');
        if (!days && !row && !pseudo) return real(element);
        const drawn = Number(
          (element.closest('.gog-gantt') as HTMLElement).style.getPropertyValue('--gog-gantt-days'),
        );
        return { width: days ? `${drawn * 10}px` : '16px', height: '40px' } as CSSStyleDeclaration;
      });
    });
    afterEach(() => vi.restoreAllMocks());

    it('draws one between two tasks that are in sight and have a bar', async () => {
      const fixture = await create({ tasks: LINKED, links: LINKS });
      expect(paths(fixture)).toHaveLength(3);
      fixture.componentInstance.collapseAll();
      await fixture.whenStable();
      expect(paths(fixture)).toHaveLength(0);
    });

    it('says them in the names of the tasks they join, drawn or not', async () => {
      const fixture = await create({ tasks: LINKED, links: LINKS });
      expect(names(fixture).slice(1, 3)).toEqual([
        '40% done, followed by Approved and Build',
        'waits for Screens, followed by Build',
      ]);
      expect(all(fixture, '.gog-gantt__bar')[3].getAttribute('aria-label')).toMatch(
        /waits for Approved, starts with Screens, followed by Training$/,
      );
    });

    it('reads the server’s own words through the accessors', async () => {
      const fixture = await create({
        tasks: LINKED,
        links: [{ before: 2, after: 4, kind: 'finish' }],
        linkFrom: 'before',
        linkTo: 'after',
        linkType: ({ kind }: { kind: string }) => (kind === 'finish' ? 'FF' : null),
      });
      expect(paths(fixture)).toHaveLength(1);
      expect(all(fixture, '.gog-gantt__bar')[3].getAttribute('aria-label')).toContain(
        'finishes with Screens',
      );
    });

    it('moves the percent past a line at the bar’s end', async () => {
      const fixture = await create({ tasks: LINKED, links: [{ from: 2, to: 4 }] });
      const linked = all(fixture, '.gog-gantt__percent').map((el) =>
        el.classList.contains('gog-gantt__percent--linked'),
      );
      expect(linked).toEqual([true, false]);
    });

    it('tells of a press on a line, and not as a press on a task', async () => {
      const fixture = await create({ tasks: LINKED, links: LINKS });
      const clicked: unknown[] = [];
      fixture.componentInstance.gogLinkClick.subscribe((link) => clicked.push(link));
      fixture.componentInstance.gogTaskClick.subscribe((task) => clicked.push(task));
      paths(fixture)[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(clicked).toEqual([LINKS[1]]);
    });
  });

  it('draws columns by field and by template, and fills the bar', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    expect(texts(fixture, '[role=columnheader]').slice(1, 3)).toEqual(['Lead', 'Key']);
    const cells = all(rows(fixture)[1], '[role=gridcell]').map((el) => el.textContent?.trim());
    expect(cells.slice(1, 3)).toEqual(['Ana', '#2 of 2']);
    expect(texts(fixture, '.gog-gantt__content')).toEqual(['Screens!']);
    expect(all(fixture, '.gog-gantt__progress')[0].className).toContain('progress--strip');
  });
});

@Component({
  imports: [
    GogGanttBarDirective,
    GogGanttCellDirective,
    GogGanttColumnComponent,
    GogGanttComponent,
    GogGanttTooltipDirective,
  ],
  template: `
    <gog-gantt ariaLabel="Plan" timeZone="UTC" [tasks]="tasks" [(zoom)]="zoom">
      <gog-gantt-column field="lead.name" header="Lead" />
      <gog-gantt-column field="id" header="Key">
        <ng-template gogGanttCell let-task let-value="value" [gogGanttCellTypeOf]="tasks"
          >#{{ task.id }} of {{ value }}</ng-template
        >
      </gog-gantt-column>
      <ng-template gogGanttBar let-title="title" [gogGanttBarTypeOf]="tasks"
        >{{ title }}!</ng-template
      >
      <ng-template gogGanttTooltip let-dates="dates">{{ dates }}</ng-template>
    </gog-gantt>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class HostComponent {
  readonly tasks = TASKS;
  readonly zoom = signal<GogGanttZoom>('week');
}
