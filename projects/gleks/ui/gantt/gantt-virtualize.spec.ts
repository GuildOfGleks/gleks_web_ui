import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { GogGanttComponent } from './gantt.component';

interface Task {
  id: number;
  title: string;
  start: string;
  end: string;
}

const TASKS: readonly Task[] = Array.from({ length: 500 }, (_, id) => ({
  id,
  title: `Task ${id}`,
  start: '2026-12-21',
  end: '2026-12-25',
}));
const LINKS = [
  { from: 0, to: 499 },
  { from: 1, to: 2 },
];

const ROW = 40;
const HEAD = 60;
const HEIGHT = 460;

describe('GogGanttComponent, virtualize', () => {
  let fixture: ComponentFixture<GogGanttComponent<Task>>;
  const host = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const rows = (): HTMLElement[] => [...host().querySelectorAll<HTMLElement>('.gog-gantt__row')];
  const titles = (): string[] =>
    rows().map((row) => row.querySelector('.gog-gantt__title')!.textContent!.trim());
  const grid = (): HTMLElement => host().querySelector<HTMLElement>('.gog-gantt__grid')!;
  const viewport = (): HTMLElement => host().querySelector<HTMLElement>('.gog-scroll__viewport')!;

  /** jsdom lays nothing out, so what the chart measures is said here. */
  function layOut(): void {
    const read = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
      const style = read(element, pseudo);
      if (element.classList.contains('gog-gantt__days')) return { ...style, width: '1260px' };
      if (element.classList.contains('gog-gantt__row')) return { ...style, height: `${ROW}px` };
      return style;
    });
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(HEIGHT);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(HEAD);
  }
  afterEach(() => vi.restoreAllMocks());

  async function create(virtualize = true): Promise<void> {
    fixture = TestBed.createComponent(GogGanttComponent<Task>);
    const inputs = { tasks: TASKS, links: LINKS, timeZone: 'UTC', ariaLabel: 'Plan', virtualize };
    for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
    document.body.append(host());
    await fixture.whenStable();
  }
  async function scroll(top: number): Promise<void> {
    viewport().scrollTop = top;
    viewport().dispatchEvent(new Event('scroll'));
    await fixture.whenStable();
  }
  async function press(key: string): Promise<void> {
    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
    );
    await fixture.whenStable();
  }

  it('draws every row without it, and counts none of them', async () => {
    layOut();
    await create(false);
    expect(rows()).toHaveLength(500);
    expect(grid().hasAttribute('aria-rowcount')).toBe(false);
    expect(grid().hasAttribute('tabindex')).toBe(false);
  });

  it('draws a few rows where nothing can be measured, as on a server', async () => {
    await create();
    expect(rows()).toHaveLength(30);
  });

  it('draws the rows in sight, and keeps the room and the count of the rest', async () => {
    layOut();
    await create();
    await scroll(100 * ROW);
    expect(titles()[0]).toBe('Task 92');
    expect(rows().length).toBeLessThan(40);
    expect(grid().getAttribute('aria-rowcount')).toBe('501');
    expect(rows()[0].getAttribute('aria-rowindex')).toBe('94');
    const [before, after] = [
      ...grid().querySelectorAll<HTMLElement>(':scope > [role=presentation]'),
    ];
    expect(parseInt(before.style.height)).toBe(92 * ROW);
    expect(parseInt(after.style.height)).toBe((500 - 92 - rows().length) * ROW);
  });

  it('draws a link that passes, though neither of its tasks is in sight', async () => {
    layOut();
    await create();
    expect(host().querySelectorAll('.gog-gantt__link')).toHaveLength(2);
    await scroll(200 * ROW);
    expect(host().querySelectorAll('.gog-gantt__link')).toHaveLength(1);
  });

  it('goes to a row that is not drawn', async () => {
    layOut();
    await create();
    rows()[0].focus();
    await press('End');
    expect(document.activeElement?.textContent).toContain('Task 499');
    await press('Home');
    expect(document.activeElement?.textContent).toContain('Task 0');
  });

  it('keeps the focus when its row is scrolled away, and goes back to it', async () => {
    layOut();
    await create();
    rows()[3].focus();
    await scroll(200 * ROW);
    expect(document.activeElement).toBe(grid());
    expect(grid().tabIndex).toBe(0);
    await press('ArrowDown');
    expect(document.activeElement?.textContent).toContain('Task 3');
    expect(grid().tabIndex).toBe(-1);
  });
});
